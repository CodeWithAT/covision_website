import { and, asc, desc, eq, gte, ilike, isNotNull, isNull, lte, or, sql, type SQL } from 'drizzle-orm'
import { z } from 'zod'
import { getAppDb, type AppDatabase } from '../db'
import { recordAuditEvent } from '../db/audit'
import {
  NEWSLETTER_STATUSES,
  newsletterSubscriptions,
  notificationLogs,
  notificationOutbox,
  type NewsletterStatus,
} from '../db/schema'

export interface NewsletterAdminFilters {
  search?: string
  status?: string
  confirmed?: 'all' | 'confirmed' | 'unconfirmed'
  from?: string
  to?: string
  sortDir?: 'asc' | 'desc'
  page?: number
  pageSize?: number
}

export interface NewsletterSubscriberView {
  id: string
  email: string
  fullName: string | null
  status: NewsletterStatus
  isConfirmed: boolean
  isUnsubscribed: boolean
  sourcePath: string
  topics: string[]
  consentAccepted: boolean
  confirmedAt: string | null
  unsubscribedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface NewsletterSubscriberDetailView extends NewsletterSubscriberView {
  notifications: Array<{
    id: string
    eventType: string
    templateKey: string
    status: string
    attemptCount: number
    maxAttempts: number
    lastError: string | null
    processedAt: string | null
    createdAt: string
    latestDeliveryStatus: string | null
    latestProvider: string | null
    verifiedDelivered: boolean
  }>
}

export const AdminUpdateNewsletterSchema = z.object({
  action: z.enum(['unsubscribe', 'mark_bounced']),
})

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

function buildNewsletterWhereConditions(filters: NewsletterAdminFilters): SQL[] {
  const conditions: SQL[] = []

  if (filters.status && filters.status !== 'all') {
    if ((NEWSLETTER_STATUSES as readonly string[]).includes(filters.status)) {
      conditions.push(eq(newsletterSubscriptions.status, filters.status))
    }
  }

  if (filters.confirmed === 'confirmed') {
    conditions.push(isNotNull(newsletterSubscriptions.confirmedAt))
  } else if (filters.confirmed === 'unconfirmed') {
    conditions.push(isNull(newsletterSubscriptions.confirmedAt))
  }

  const fromDate = parseDateBound(filters.from, false)
  const toDate = parseDateBound(filters.to, true)
  if (fromDate) conditions.push(gte(newsletterSubscriptions.createdAt, fromDate))
  if (toDate) conditions.push(lte(newsletterSubscriptions.createdAt, toDate))

  if (filters.search && filters.search.trim()) {
    const pattern = `%${filters.search.trim()}%`
    const searchCond = or(
      ilike(newsletterSubscriptions.email, pattern),
      ilike(newsletterSubscriptions.fullName, pattern),
      ilike(newsletterSubscriptions.sourcePath, pattern),
    )
    if (searchCond) conditions.push(searchCond)
  }

  return conditions
}

function toSubscriberView(row: typeof newsletterSubscriptions.$inferSelect): NewsletterSubscriberView {
  return {
    id: row.id,
    email: row.email,
    fullName: row.fullName,
    status: row.status as NewsletterStatus,
    isConfirmed: Boolean(row.confirmedAt),
    isUnsubscribed: row.status === 'unsubscribed' || Boolean(row.unsubscribedAt),
    sourcePath: row.sourcePath,
    topics: Array.isArray(row.topics) ? row.topics : [],
    consentAccepted: row.consentAccepted,
    confirmedAt: row.confirmedAt ? row.confirmedAt.toISOString() : null,
    unsubscribedAt: row.unsubscribedAt ? row.unsubscribedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export async function listNewsletterSubscribersAdmin(
  filters: NewsletterAdminFilters = {},
  db: AppDatabase = getAppDb(),
): Promise<{
  items: NewsletterSubscriberView[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  counts: {
    total: number
    active: number
    pending_verification: number
    unsubscribed: number
    bounced: number
  }
}> {
  const page = Math.max(1, Math.floor(filters.page ?? 1))
  const pageSize = Math.min(Math.max(1, Math.floor(filters.pageSize ?? 20)), 100)
  const conditions = buildNewsletterWhereConditions(filters)
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined
  const orderExpr =
    filters.sortDir === 'asc'
      ? asc(newsletterSubscriptions.createdAt)
      : desc(newsletterSubscriptions.createdAt)

  const [countRows, rows, groupRows] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(newsletterSubscriptions)
      .where(whereClause),
    db
      .select()
      .from(newsletterSubscriptions)
      .where(whereClause)
      .orderBy(orderExpr)
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({
        status: newsletterSubscriptions.status,
        count: sql<number>`count(*)::int`,
      })
      .from(newsletterSubscriptions)
      .groupBy(newsletterSubscriptions.status),
  ])

  const counts = {
    total: 0,
    active: 0,
    pending_verification: 0,
    unsubscribed: 0,
    bounced: 0,
  }

  for (const row of groupRows) {
    counts.total += row.count
    if (row.status === 'active') counts.active = row.count
    else if (row.status === 'pending_verification') counts.pending_verification = row.count
    else if (row.status === 'unsubscribed') counts.unsubscribed = row.count
    else if (row.status === 'bounced') counts.bounced = row.count
  }

  const total = countRows[0]?.count ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  return {
    items: rows.map(toSubscriberView),
    total,
    page,
    pageSize,
    totalPages,
    counts,
  }
}

export async function getNewsletterSubscriberDetailAdmin(
  subscriberId: string,
  db: AppDatabase = getAppDb(),
): Promise<NewsletterSubscriberDetailView | null> {
  if (!/^[0-9a-f-]{36}$/i.test(subscriberId)) {
    return null
  }

  const rows = await db
    .select()
    .from(newsletterSubscriptions)
    .where(eq(newsletterSubscriptions.id, subscriberId))
    .limit(1)
  const sub = rows[0]
  if (!sub) return null

  const outboxRows = await db
    .select()
    .from(notificationOutbox)
    .where(
      and(
        eq(notificationOutbox.aggregateType, 'newsletter_subscription'),
        eq(notificationOutbox.aggregateId, sub.id),
      ),
    )
    .orderBy(desc(notificationOutbox.createdAt))

  const latestLogs = new Map<string, typeof notificationLogs.$inferSelect>()
  const verifiedOutbox = new Set<string>()

  if (outboxRows.length > 0) {
    for (const job of outboxRows) {
      const logs = await db
        .select()
        .from(notificationLogs)
        .where(eq(notificationLogs.outboxId, job.id))
        .orderBy(desc(notificationLogs.createdAt))
        .limit(5)
      if (logs[0]) {
        latestLogs.set(job.id, logs[0])
      }
      if (logs.some((log) => log.deliveryStatus === 'sent' && log.provider !== 'logging-stub')) {
        verifiedOutbox.add(job.id)
      }
    }
  }

  return {
    ...toSubscriberView(sub),
    notifications: outboxRows.map((job) => {
      const latest = latestLogs.get(job.id)
      return {
        id: job.id,
        eventType: job.eventType,
        templateKey: job.templateKey,
        status: job.status,
        attemptCount: job.attemptCount,
        maxAttempts: job.maxAttempts,
        lastError: job.lastError,
        processedAt: job.processedAt ? job.processedAt.toISOString() : null,
        createdAt: job.createdAt.toISOString(),
        latestDeliveryStatus: latest?.deliveryStatus ?? null,
        latestProvider: latest?.provider ?? null,
        verifiedDelivered: verifiedOutbox.has(job.id),
      }
    }),
  }
}

export async function updateNewsletterSubscriberStatusAdmin(
  subscriberId: string,
  rawInput: z.input<typeof AdminUpdateNewsletterSchema>,
  actor: { adminUserId: string; rawIp?: string | null; correlationId?: string },
  db: AppDatabase = getAppDb(),
): Promise<
  | { status: 'updated'; subscriber: NewsletterSubscriberView }
  | { status: 'not_found' }
> {
  if (!/^[0-9a-f-]{36}$/i.test(subscriberId)) {
    return { status: 'not_found' }
  }

  const input = AdminUpdateNewsletterSchema.parse(rawInput)

  return db.transaction(async (tx) => {
    const existingRows = await tx
      .select()
      .from(newsletterSubscriptions)
      .where(eq(newsletterSubscriptions.id, subscriberId))
      .limit(1)
    const existing = existingRows[0]
    if (!existing) {
      return { status: 'not_found' as const }
    }

    const now = new Date()
    const nextStatus = input.action === 'unsubscribe' ? 'unsubscribed' : 'bounced'

    const [updated] = await tx
      .update(newsletterSubscriptions)
      .set({
        status: nextStatus,
        ...(nextStatus === 'unsubscribed' ? { unsubscribedAt: existing.unsubscribedAt ?? now } : {}),
        confirmationTokenHash: null,
        updatedAt: now,
      })
      .where(eq(newsletterSubscriptions.id, subscriberId))
      .returning()

    await recordAuditEvent(
      {
        actorType: 'admin_user',
        actorId: actor.adminUserId,
        action:
          nextStatus === 'unsubscribed'
            ? 'newsletter.admin_unsubscribed'
            : 'newsletter.marked_bounced',
        resourceType: 'newsletter_subscription',
        resourceId: subscriberId,
        correlationId: actor.correlationId ?? null,
        rawIp: actor.rawIp ?? null,
        metadata: {
          previousStatus: existing.status,
          newStatus: updated.status,
        },
      },
      tx,
    )

    return {
      status: 'updated' as const,
      subscriber: toSubscriberView(updated),
    }
  })
}

export function sanitizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value)
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
  if (/[",\r\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`
  }
  return neutralized
}

export async function exportNewsletterSubscribersCsv(
  filters: NewsletterAdminFilters,
  actor: { adminUserId: string; rawIp?: string | null; correlationId?: string },
  db: AppDatabase = getAppDb(),
): Promise<{ csv: string; filename: string; exportedCount: number }> {
  const conditions = buildNewsletterWhereConditions(filters)
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined

  const rows = await db
    .select()
    .from(newsletterSubscriptions)
    .where(whereClause)
    .orderBy(desc(newsletterSubscriptions.createdAt))
    .limit(5000)

  const header = [
    'id',
    'email',
    'full_name',
    'status',
    'confirmation_status',
    'unsubscribe_status',
    'source_path',
    'topics',
    'consent_accepted',
    'confirmed_at',
    'unsubscribed_at',
    'created_at',
  ]

  const lines = [header.join(',')]
  for (const row of rows) {
    const view = toSubscriberView(row)
    lines.push(
      [
        view.id,
        view.email,
        view.fullName ?? '',
        view.status,
        view.isConfirmed ? 'confirmed' : 'unconfirmed',
        view.isUnsubscribed ? 'unsubscribed' : 'subscribed',
        view.sourcePath,
        view.topics.join('; '),
        view.consentAccepted ? 'yes' : 'no',
        view.confirmedAt ?? '',
        view.unsubscribedAt ?? '',
        view.createdAt,
      ]
        .map(sanitizeCsvCell)
        .join(','),
    )
  }

  await recordAuditEvent(
    {
      actorType: 'admin_user',
      actorId: actor.adminUserId,
      action: 'newsletter.csv_exported',
      resourceType: 'newsletter_subscription',
      correlationId: actor.correlationId ?? null,
      rawIp: actor.rawIp ?? null,
      metadata: {
        exportedCount: rows.length,
        statusFilter: filters.status ?? 'all',
        confirmedFilter: filters.confirmed ?? 'all',
        searchApplied: Boolean(filters.search?.trim()),
      },
    },
    db,
  )

  const stamp = new Date().toISOString().slice(0, 10)
  return {
    csv: `${lines.join('\r\n')}\r\n`,
    filename: `covision-newsletter-subscribers-${stamp}.csv`,
    exportedCount: rows.length,
  }
}
