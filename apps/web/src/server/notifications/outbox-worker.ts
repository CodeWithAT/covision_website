import { and, eq, ne, sql } from 'drizzle-orm'
import { getAppDb, type AppDatabase } from '../db/client'
import { ensureAppSchemaReady } from '../db/migrate'
import {
  notificationLogs,
  notificationOutbox,
  type NotificationOutboxRecord,
} from '../db/schema'
import {
  buildLeadConfirmationAutoReplyEmail,
  buildLeadNotificationEmail,
  buildNewsletterNotificationEmail,
  getMailTransport,
  resolveNotificationRecipient,
  sanitizeMailError,
  type MailTransport,
  type OutboundMailMessage,
} from './mailer'

export interface OutboxBatchSummary {
  claimed: number
  sent: number
  retried: number
  deadLettered: number
  skippedDuplicate: number
}

function buildMailPayload(job: NotificationOutboxRecord): Omit<OutboundMailMessage, 'to'> {
  const payload = job.payload || {}
  if (job.eventType === 'lead.created') {
    const referenceCode = String(payload.referenceCode || job.aggregateId)
    const built = buildLeadNotificationEmail({
      referenceCode,
      fullName: String(payload.fullName || 'N/A'),
      workEmail: String(payload.workEmail || 'N/A'),
      phone: payload.phone ? String(payload.phone) : null,
      company: payload.company ? String(payload.company) : null,
      serviceInterest: payload.serviceInterest ? String(payload.serviceInterest) : null,
      budgetRange: payload.budgetRange ? String(payload.budgetRange) : null,
      message: String(payload.message || 'Lead submission recorded.'),
      sourcePath: String(payload.sourcePath || '/'),
    })
    return built
  }

  if (job.eventType === 'lead.auto_reply') {
    const referenceCode = String(payload.referenceCode || job.aggregateId)
    return buildLeadConfirmationAutoReplyEmail({
      referenceCode,
      fullName: String(payload.fullName || 'there'),
      serviceInterest: payload.serviceInterest ? String(payload.serviceInterest) : null,
      supportEmail: payload.supportEmail
        ? String(payload.supportEmail)
        : resolveNotificationRecipient(),
    })
  }

  if (job.eventType === 'newsletter.confirmation_requested') {
    return buildNewsletterNotificationEmail({
      email: String(payload.email || job.recipientEmail),
      fullName: payload.fullName ? String(payload.fullName) : null,
      sourcePath: String(payload.sourcePath || '/'),
      topics: Array.isArray(payload.topics) ? payload.topics.map(String) : [],
    })
  }

  return {
    subject: `[CoVision Notification] ${job.eventType}`,
    text: JSON.stringify(payload),
  }
}

export function computeNextRetryDate(attemptNumber: number, nowMs = Date.now()): Date {
  const delaySeconds = Math.min(3600, 15 * 2 ** Math.max(0, attemptNumber - 1))
  return new Date(nowMs + delaySeconds * 1000)
}

function clampWorkerInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  const parsed = Number(raw)
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(max, Math.max(min, Math.floor(parsed)))
}

export async function processNotificationOutboxBatch(options?: {
  limit?: number
  lockTimeoutSeconds?: number
  transport?: MailTransport
  db?: AppDatabase
  correlationId?: string
}): Promise<OutboxBatchSummary> {
  if (!options?.db) {
    await ensureAppSchemaReady()
  }
  const db = options?.db || getAppDb()
  const transport = options?.transport || getMailTransport()
  const limit = Math.max(
    1,
    Math.min(50, options?.limit ?? clampWorkerInt(process.env.OUTBOX_BATCH_SIZE, 10, 1, 50)),
  )
  const lockTimeoutSeconds = Math.max(
    30,
    Math.min(
      3600,
      options?.lockTimeoutSeconds ??
        clampWorkerInt(process.env.OUTBOX_LOCK_TIMEOUT_SECONDS, 300, 30, 3600),
    ),
  )

  // Claim due jobs atomically, recovering stale 'processing' locks after container restart/crash
  const claimedJobs = await db.transaction(async (tx) => {
    const res = await tx.execute<{ id: string }>(sql`
      SELECT id
      FROM "notification_outbox"
      WHERE (
        ("status" IN ('pending', 'failed') AND "next_attempt_at" <= NOW())
        OR ("status" = 'processing' AND "updated_at" <= NOW() - make_interval(secs => ${lockTimeoutSeconds}))
      )
        AND "attempt_count" < "max_attempts"
      ORDER BY "next_attempt_at" ASC, "created_at" ASC
      LIMIT ${limit}
      FOR UPDATE SKIP LOCKED
    `)

    const ids = res.rows.map((r) => r.id)
    if (ids.length === 0) {
      return [] as NotificationOutboxRecord[]
    }

    const updated = await tx
      .update(notificationOutbox)
      .set({
        status: 'processing',
        updatedAt: new Date(),
      })
      .where(sql`${notificationOutbox.id} IN (${sql.join(ids.map((id) => sql`${id}::uuid`), sql`, `)})`)
      .returning()

    return updated
  })

  const summary: OutboxBatchSummary = {
    claimed: claimedJobs.length,
    sent: 0,
    retried: 0,
    deadLettered: 0,
    skippedDuplicate: 0,
  }

  const secretHints = [
    process.env.SMTP_PASS || '',
    process.env.ZOHO_MAIL_APP_PASSWORD || '',
    process.env.MAIL_HTTP_RELAY_TOKEN || '',
  ]

  for (const job of claimedJobs) {
    const correlationId = options?.correlationId || job.correlationId || null

    // Guard against duplicate delivery if worker crashed right after verified provider send
    const priorVerifiedLogs = await db
      .select({ id: notificationLogs.id })
      .from(notificationLogs)
      .where(
        and(
          eq(notificationLogs.outboxId, job.id),
          eq(notificationLogs.deliveryStatus, 'sent'),
          ne(notificationLogs.provider, 'logging-stub'),
        ),
      )
      .limit(1)

    if (priorVerifiedLogs[0]) {
      await db
        .update(notificationOutbox)
        .set({
          status: 'sent',
          processedAt: new Date(),
          lastError: null,
          updatedAt: new Date(),
        })
        .where(eq(notificationOutbox.id, job.id))
      summary.skippedDuplicate += 1
      continue
    }

    const attemptNumber = job.attemptCount + 1
    const mailContent = buildMailPayload(job)

    try {
      const delivery = await transport.sendMail({
        to: job.recipientEmail,
        ...mailContent,
        correlationId,
      })

      await db.transaction(async (tx) => {
        await tx.insert(notificationLogs).values({
          outboxId: job.id,
          channel: 'email',
          provider: delivery.provider,
          recipientEmail: job.recipientEmail,
          subject: mailContent.subject,
          attemptNumber,
          deliveryStatus: delivery.deliveryStatus,
          providerMessageId: delivery.providerMessageId,
          correlationId,
        })

        await tx
          .update(notificationOutbox)
          .set({
            status: 'sent',
            attemptCount: attemptNumber,
            processedAt: new Date(),
            lastError: null,
            updatedAt: new Date(),
          })
          .where(eq(notificationOutbox.id, job.id))
      })

      summary.sent += 1
    } catch (error) {
      const errorMessage = sanitizeMailError(error, secretHints)
      const exhausted = attemptNumber >= job.maxAttempts
      const nextStatus = exhausted ? 'dead_letter' : 'failed'

      await db.transaction(async (tx) => {
        await tx.insert(notificationLogs).values({
          outboxId: job.id,
          channel: 'email',
          provider: transport.name,
          recipientEmail: job.recipientEmail,
          subject: mailContent.subject,
          attemptNumber,
          deliveryStatus: 'failed',
          errorMessage,
          correlationId,
        })

        await tx
          .update(notificationOutbox)
          .set({
            status: nextStatus,
            attemptCount: attemptNumber,
            nextAttemptAt: computeNextRetryDate(attemptNumber),
            lastError: errorMessage,
            updatedAt: new Date(),
          })
          .where(eq(notificationOutbox.id, job.id))
      })

      if (exhausted) {
        summary.deadLettered += 1
      } else {
        summary.retried += 1
      }
    }
  }

  return summary
}
