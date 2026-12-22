import { and, desc, eq, gte, ilike, inArray, lte, or, sql, type SQL } from 'drizzle-orm'
import { getAppDb, type AppDatabase } from '../db'
import { recordAuditEvent } from '../db/audit'
import {
  OUTBOX_STATUSES,
  notificationLogs,
  notificationOutbox,
  workerHeartbeats,
  type OutboxStatus,
} from '../db/schema'
import {
  readSmtpEnvConfig,
  readSmtpTransportRuntimeOptions,
} from '../notifications/mailer'
import { processNotificationOutboxBatch } from '../notifications/outbox-worker'

export type DeliveryVerificationState =
  | 'verified_delivered'
  | 'simulated_only'
  | 'pending'
  | 'processing'
  | 'failed'
  | 'dead_letter'

export interface NotificationListFilters {
  status?: string
  verificationState?: DeliveryVerificationState | 'all'
  search?: string
  from?: string
  to?: string
  page?: number
  pageSize?: number
}

export interface NotificationLogSummary {
  id: string
  channel: string
  provider: string
  subject: string
  attemptNumber: number
  deliveryStatus: string
  providerMessageId: string | null
  errorMessage: string | null
  createdAt: string
}

export interface NotificationAdminItem {
  id: string
  eventType: string
  aggregateType: string
  aggregateId: string
  recipientEmail: string
  templateKey: string
  status: OutboxStatus
  deliveryVerificationState: DeliveryVerificationState
  verifiedDelivered: boolean
  attemptCount: number
  maxAttempts: number
  nextAttemptAt: string
  processedAt: string | null
  lastAttemptAt: string | null
  lastError: string | null
  correlationId: string | null
  createdAt: string
  updatedAt: string
  isRetryEligible: boolean
  payloadSummary: Record<string, unknown>
  logs: NotificationLogSummary[]
}

export interface TransportRuntimeStatus {
  providerMode: string
  smtpConfigured: boolean
  smtpHost: string | null
  smtpPort: number | null
  smtpSecure: boolean | null
  webhookConfigured: boolean
  isLiveTransportConfigured: boolean
  inlineDispatchEnabled: boolean
  executionArchitecture: string
}

export interface WorkerHeartbeatSummary {
  workerId: string
  hostname: string
  pid: number
  status: string
  providerMode: string
  pollIntervalMs: number
  batchSize: number
  lastPollAt: string | null
  lastSuccessAt: string | null
  batchesProcessed: number
  claimedTotal: number
  sentTotal: number
  retriedTotal: number
  deadLetteredTotal: number
  consecutiveErrors: number
  lastError: string | null
  updatedAt: string
  isStale: boolean
}

const SENSITIVE_PAYLOAD_KEYS = new Set([
  'confirmurl',
  'unsubscribeurl',
  'token',
  'apikey',
  'secret',
  'password',
  'message',
  'phone',
])

function redactOutboxPayload(payload: Record<string, unknown> | null | undefined): Record<string, unknown> {
  if (!payload || typeof payload !== 'object') return {}
  const result: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(payload)) {
    const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, '')
    if (SENSITIVE_PAYLOAD_KEYS.has(normalized)) {
      result[key] = '[REDACTED_TOKEN_URL]'
      continue
    }
    if (typeof value === 'string' && value.length > 180) {
      result[key] = `${value.slice(0, 177)}...`
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      result[key] = redactOutboxPayload(value as Record<string, unknown>)
    } else {
      result[key] = value
    }
  }
  return result
}

function parseDateBound(raw: string | undefined, endOfDay: boolean): Date | null {
  if (!raw || !raw.trim()) return null
  const trimmed = raw.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const parsed = new Date(`${trimmed}${endOfDay ? 'T23:59:59.999Z' : 'T00:00:00.000Z'}`)
    return Number.isNaN(parsed.getTime()) ? null : parsed
  }
  const parsed = new Date(trimmed)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export function getTransportRuntimeStatus(): TransportRuntimeStatus {
  const smtp = readSmtpEnvConfig()
  const smtpRuntime = smtp
    ? readSmtpTransportRuntimeOptions(process.env, smtp.port, smtp.secure)
    : null
  const smtpConfigured = Boolean(smtp)
  const webhookConfigured = Boolean(
    process.env.MAIL_HTTP_RELAY_URL?.trim() || process.env.MAIL_WEBHOOK_URL?.trim(),
  )
  const explicitProvider = process.env.MAIL_PROVIDER?.trim().toLowerCase()

  let providerMode = 'logging-stub'
  if (explicitProvider === 'logging-stub') {
    providerMode = 'logging-stub'
  } else if (smtpConfigured && (!explicitProvider || explicitProvider === 'zoho-smtp')) {
    providerMode = 'zoho-smtp'
  } else if (explicitProvider === 'zoho-smtp' && !smtpConfigured) {
    providerMode = 'zoho-smtp (missing credentials)'
  } else if (webhookConfigured && (!explicitProvider || explicitProvider === 'http-relay')) {
    providerMode = 'http-relay'
  } else if (explicitProvider === 'http-relay' && !webhookConfigured) {
    providerMode = 'http-relay (missing url)'
  }

  return {
    providerMode,
    smtpConfigured,
    smtpHost: smtp?.host ?? null,
    smtpPort: smtp?.port ?? null,
    smtpSecure: smtpRuntime ? smtp!.secure : null,
    webhookConfigured,
    isLiveTransportConfigured:
      (providerMode === 'zoho-smtp' && smtpConfigured) ||
      (providerMode === 'http-relay' && webhookConfigured),
    inlineDispatchEnabled: process.env.OUTBOX_INLINE_DISPATCH !== 'false',
    executionArchitecture:
      'Transactional PostgreSQL notification_outbox claimed via SELECT ... FOR UPDATE SKIP LOCKED with exponential backoff retries, stale-lock crash recovery, and periodic worker heartbeats.',
  }
}

function computeDeliveryVerificationState(
  outboxStatus: OutboxStatus,
  logs: Array<typeof notificationLogs.$inferSelect>,
): { state: DeliveryVerificationState; verifiedDelivered: boolean } {
  const hasVerifiedLog = logs.some(
    (log) => log.deliveryStatus === 'sent' && log.provider !== 'logging-stub',
  )

  if (outboxStatus === 'sent') {
    if (hasVerifiedLog) {
      return { state: 'verified_delivered', verifiedDelivered: true }
    }
    return { state: 'simulated_only', verifiedDelivered: false }
  }

  if (outboxStatus === 'pending') return { state: 'pending', verifiedDelivered: false }
  if (outboxStatus === 'processing') return { state: 'processing', verifiedDelivered: false }
  if (outboxStatus === 'dead_letter') return { state: 'dead_letter', verifiedDelivered: false }
  return { state: 'failed', verifiedDelivered: false }
}

export async function listNotificationsAdmin(
  filters: NotificationListFilters = {},
  db: AppDatabase = getAppDb(),
): Promise<{
  items: NotificationAdminItem[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  summary: {
    total: number
    pending: number
    processing: number
    sentOutbox: number
    failed: number
    deadLetter: number
    verifiedDeliveredLogs: number
    simulatedLogs: number
    failedLogs: number
  }
  transport: TransportRuntimeStatus
  workers: WorkerHeartbeatSummary[]
}> {
  const page = Math.max(1, Math.floor(filters.page ?? 1))
  const pageSize = Math.min(Math.max(1, Math.floor(filters.pageSize ?? 20)), 100)
  const conditions: SQL[] = []

  if (filters.status && filters.status !== 'all') {
    if ((OUTBOX_STATUSES as readonly string[]).includes(filters.status)) {
      conditions.push(eq(notificationOutbox.status, filters.status))
    }
  }

  if (filters.verificationState && filters.verificationState !== 'all') {
    if (filters.verificationState === 'verified_delivered') {
      conditions.push(eq(notificationOutbox.status, 'sent'))
      conditions.push(
        sql`EXISTS (SELECT 1 FROM notification_logs nl WHERE nl.outbox_id = ${notificationOutbox.id} AND nl.delivery_status = 'sent' AND nl.provider <> 'logging-stub')`,
      )
    } else if (filters.verificationState === 'simulated_only') {
      conditions.push(eq(notificationOutbox.status, 'sent'))
      conditions.push(
        sql`NOT EXISTS (SELECT 1 FROM notification_logs nl WHERE nl.outbox_id = ${notificationOutbox.id} AND nl.delivery_status = 'sent' AND nl.provider <> 'logging-stub')`,
      )
    } else {
      conditions.push(eq(notificationOutbox.status, filters.verificationState))
    }
  }

  const fromDate = parseDateBound(filters.from, false)
  const toDate = parseDateBound(filters.to, true)
  if (fromDate) conditions.push(gte(notificationOutbox.createdAt, fromDate))
  if (toDate) conditions.push(lte(notificationOutbox.createdAt, toDate))

  if (filters.search && filters.search.trim()) {
    const pattern = `%${filters.search.trim()}%`
    const searchCond = or(
      ilike(notificationOutbox.recipientEmail, pattern),
      ilike(notificationOutbox.eventType, pattern),
      ilike(notificationOutbox.templateKey, pattern),
      ilike(notificationOutbox.lastError, pattern),
      ilike(notificationOutbox.correlationId, pattern),
    )
    if (searchCond) conditions.push(searchCond)
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined

  const [countRows, rows, outboxCountsRows, logCountsRows, workerRows] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(notificationOutbox)
      .where(whereClause),
    db
      .select()
      .from(notificationOutbox)
      .where(whereClause)
      .orderBy(desc(notificationOutbox.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({
        status: notificationOutbox.status,
        count: sql<number>`count(*)::int`,
      })
      .from(notificationOutbox)
      .groupBy(notificationOutbox.status),
    db
      .select({
        deliveryStatus: notificationLogs.deliveryStatus,
        provider: notificationLogs.provider,
        count: sql<number>`count(*)::int`,
      })
      .from(notificationLogs)
      .groupBy(notificationLogs.deliveryStatus, notificationLogs.provider),
    db
      .select()
      .from(workerHeartbeats)
      .orderBy(desc(workerHeartbeats.updatedAt))
      .limit(10)
      .catch(() => [] as Array<typeof workerHeartbeats.$inferSelect>),
  ])

  const outboxIds = rows.map((row) => row.id)
  const logsByOutboxId = new Map<string, Array<typeof notificationLogs.$inferSelect>>()
  if (outboxIds.length > 0) {
    const logRows = await db
      .select()
      .from(notificationLogs)
      .where(inArray(notificationLogs.outboxId, outboxIds))
      .orderBy(desc(notificationLogs.createdAt))
    for (const log of logRows) {
      if (!log.outboxId) continue
      const existing = logsByOutboxId.get(log.outboxId) ?? []
      existing.push(log)
      logsByOutboxId.set(log.outboxId, existing)
    }
  }

  const summary = {
    total: 0,
    pending: 0,
    processing: 0,
    sentOutbox: 0,
    failed: 0,
    deadLetter: 0,
    verifiedDeliveredLogs: 0,
    simulatedLogs: 0,
    failedLogs: 0,
  }

  for (const row of outboxCountsRows) {
    summary.total += row.count
    if (row.status === 'pending') summary.pending = row.count
    else if (row.status === 'processing') summary.processing = row.count
    else if (row.status === 'sent') summary.sentOutbox = row.count
    else if (row.status === 'failed') summary.failed = row.count
    else if (row.status === 'dead_letter') summary.deadLetter = row.count
  }

  for (const row of logCountsRows) {
    if (row.deliveryStatus === 'sent' && row.provider !== 'logging-stub') {
      summary.verifiedDeliveredLogs += row.count
    } else if (row.deliveryStatus === 'simulated' || (row.deliveryStatus === 'sent' && row.provider === 'logging-stub')) {
      summary.simulatedLogs += row.count
    } else if (row.deliveryStatus === 'failed') {
      summary.failedLogs += row.count
    }
  }

  const total = countRows[0]?.count ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  return {
    items: rows.map((row) => {
      const logs = logsByOutboxId.get(row.id) ?? []
      const status = row.status as OutboxStatus
      const verification = computeDeliveryVerificationState(status, logs)
      const latestLog = logs[0]
      const lastAttemptDate = latestLog?.createdAt ?? row.processedAt ?? null
      const hasAnyVerifiedSent = logs.some(
        (l) => l.deliveryStatus === 'sent' && l.provider !== 'logging-stub',
      )

      return {
        id: row.id,
        eventType: row.eventType,
        aggregateType: row.aggregateType,
        aggregateId: row.aggregateId,
        recipientEmail: row.recipientEmail,
        templateKey: row.templateKey,
        status,
        deliveryVerificationState: verification.state,
        verifiedDelivered: verification.verifiedDelivered,
        attemptCount: row.attemptCount,
        maxAttempts: row.maxAttempts,
        nextAttemptAt: row.nextAttemptAt.toISOString(),
        processedAt: row.processedAt ? row.processedAt.toISOString() : null,
        lastAttemptAt: lastAttemptDate ? lastAttemptDate.toISOString() : null,
        lastError: row.lastError,
        correlationId: row.correlationId,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
        isRetryEligible:
          (status === 'failed' || status === 'dead_letter') && !hasAnyVerifiedSent,
        payloadSummary: redactOutboxPayload(row.payload),
        logs: logs.map((l) => ({
          id: l.id,
          channel: l.channel,
          provider: l.provider,
          subject: l.subject,
          attemptNumber: l.attemptNumber,
          deliveryStatus: l.deliveryStatus,
          providerMessageId: l.providerMessageId,
          errorMessage: l.errorMessage,
          createdAt: l.createdAt.toISOString(),
        })),
      }
    }),
    total,
    page,
    pageSize,
    totalPages,
    summary,
    transport: getTransportRuntimeStatus(),
    workers: workerRows.map((w) => {
      const staleThresholdMs = Math.max(60_000, w.pollIntervalMs * 3)
      const isStale = Date.now() - w.updatedAt.getTime() > staleThresholdMs
      return {
        workerId: w.workerId,
        hostname: w.hostname,
        pid: w.pid,
        status: w.status,
        providerMode: w.providerMode,
        pollIntervalMs: w.pollIntervalMs,
        batchSize: w.batchSize,
        lastPollAt: w.lastPollAt ? w.lastPollAt.toISOString() : null,
        lastSuccessAt: w.lastSuccessAt ? w.lastSuccessAt.toISOString() : null,
        batchesProcessed: w.batchesProcessed,
        claimedTotal: w.claimedTotal,
        sentTotal: w.sentTotal,
        retriedTotal: w.retriedTotal,
        deadLetteredTotal: w.deadLetteredTotal,
        consecutiveErrors: w.consecutiveErrors,
        lastError: w.lastError,
        updatedAt: w.updatedAt.toISOString(),
        isStale,
      }
    }),
  }
}

export async function retryOutboxJobAdmin(
  outboxId: string,
  actor: { adminUserId: string; rawIp?: string | null; correlationId?: string },
  db: AppDatabase = getAppDb(),
): Promise<
  | { status: 'not_found' }
  | { status: 'duplicate_prevented'; reason: string }
  | { status: 'not_eligible'; reason: string }
  | {
      status: 'retried'
      verifiedDelivered: boolean
      outcome: DeliveryVerificationState
      attemptCount: number
      lastError: string | null
      message: string
    }
> {
  if (!/^[0-9a-f-]{36}$/i.test(outboxId)) {
    return { status: 'not_found' }
  }

  const queueResult = await db.transaction(async (tx) => {
    const lockRes = await tx.execute(
      sql`SELECT id, status, attempt_count, max_attempts FROM notification_outbox WHERE id = ${outboxId} FOR UPDATE`,
    )
    const job = lockRes.rows[0] as
      | {
          id: string
          status: OutboxStatus
          attempt_count: number
          max_attempts: number
        }
      | undefined

    if (!job) {
      return { status: 'not_found' as const }
    }

    const priorLogs = await tx
      .select({
        id: notificationLogs.id,
        deliveryStatus: notificationLogs.deliveryStatus,
        provider: notificationLogs.provider,
      })
      .from(notificationLogs)
      .where(eq(notificationLogs.outboxId, outboxId))

    const alreadyVerified = priorLogs.some(
      (log) => log.deliveryStatus === 'sent' && log.provider !== 'logging-stub',
    )

    if (alreadyVerified || job.status === 'sent' || job.status === 'processing') {
      return {
        status: 'duplicate_prevented' as const,
        reason:
          job.status === 'processing'
            ? 'Notification job is currently processing; duplicate retry blocked.'
            : 'Notification already recorded delivery; duplicate email retry prevented.',
      }
    }

    if (job.status !== 'failed' && job.status !== 'dead_letter') {
      return {
        status: 'not_eligible' as const,
        reason: `Only failed or dead_letter notifications can be manually retried (current status: ${job.status}).`,
      }
    }

    const now = new Date()
    const nextMaxAttempts = Math.max(job.max_attempts, job.attempt_count + 1)

    await tx
      .update(notificationOutbox)
      .set({
        status: 'pending',
        nextAttemptAt: new Date(0),
        maxAttempts: nextMaxAttempts,
        updatedAt: now,
      })
      .where(eq(notificationOutbox.id, outboxId))

    await recordAuditEvent(
      {
        actorType: 'admin_user',
        actorId: actor.adminUserId,
        action: 'notification.retry_queued',
        resourceType: 'notification_outbox',
        resourceId: outboxId,
        correlationId: actor.correlationId ?? null,
        rawIp: actor.rawIp ?? null,
        metadata: {
          previousStatus: job.status,
          previousAttemptCount: job.attempt_count,
          nextMaxAttempts,
        },
      },
      tx,
    )

    return { status: 'queued' as const }
  })

  if (queueResult.status !== 'queued') {
    return queueResult
  }

  await processNotificationOutboxBatch({ db, limit: 10 })

  const [updatedRows, updatedLogs] = await Promise.all([
    db
      .select()
      .from(notificationOutbox)
      .where(eq(notificationOutbox.id, outboxId))
      .limit(1),
    db
      .select()
      .from(notificationLogs)
      .where(eq(notificationLogs.outboxId, outboxId))
      .orderBy(desc(notificationLogs.createdAt)),
  ])

  const updated = updatedRows[0]
  if (!updated) {
    return { status: 'not_found' }
  }

  const verification = computeDeliveryVerificationState(updated.status as OutboxStatus, updatedLogs)
  let message = 'Retry executed.'
  if (verification.state === 'verified_delivered') {
    message = 'Provider confirmed email delivery.'
  } else if (verification.state === 'simulated_only') {
    message =
      'Processed by logging-stub transport; external email delivery is NOT verified until live SMTP or webhook relay is configured.'
  } else if (verification.state === 'failed' || verification.state === 'dead_letter') {
    message = updated.lastError
      ? `Retry failed: ${updated.lastError}`
      : 'Retry attempt failed at mail provider.'
  }

  return {
    status: 'retried',
    verifiedDelivered: verification.verifiedDelivered,
    outcome: verification.state,
    attemptCount: updated.attemptCount,
    lastError: updated.lastError,
    message,
  }
}
