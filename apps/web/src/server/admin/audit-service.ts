import { and, desc, eq, gte, ilike, inArray, lte, or, sql, type SQL } from 'drizzle-orm'
import { getAppDb, type AppDatabase } from '../db'
import { adminUsers, auditLogs } from '../db/schema'

const REDACTED_KEYS = new Set([
  'password',
  'passwordhash',
  'token',
  'tokenhash',
  'secret',
  'apikey',
  'authorization',
  'cookie',
  'smtppass',
  'smtppassword',
  'confirmurl',
  'unsubscribeurl',
  'workemail',
  'email',
  'phone',
  'message',
  'note',
])

export function sanitizeAuditMetadata(
  input: Record<string, unknown> | null | undefined,
): Record<string, unknown> {
  if (!input || typeof input !== 'object') return {}
  const output: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(input)) {
    const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, '')
    if (REDACTED_KEYS.has(normalized)) {
      output[key] = '[REDACTED]'
      continue
    }
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      output[key] = sanitizeAuditMetadata(value as Record<string, unknown>)
    } else if (typeof value === 'string' && value.length > 200) {
      output[key] = `${value.slice(0, 197)}...`
    } else {
      output[key] = value
    }
  }
  return output
}

export interface AuditLogListFilters {
  action?: string
  resourceType?: string
  actorType?: string
  search?: string
  from?: string
  to?: string
  page?: number
  pageSize?: number
}

export interface AuditLogEntryView {
  id: string
  actorType: string
  actorId: string | null
  actorLabel: string
  action: string
  resourceType: string
  resourceId: string | null
  correlationId: string | null
  ipHashPrefix: string | null
  metadata: Record<string, unknown>
  createdAt: string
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

export async function listAuditLogsAdmin(
  filters: AuditLogListFilters = {},
  db: AppDatabase = getAppDb(),
): Promise<{
  items: AuditLogEntryView[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  distinctActions: string[]
  distinctResourceTypes: string[]
}> {
  const page = Math.max(1, Math.floor(filters.page ?? 1))
  const pageSize = Math.min(Math.max(1, Math.floor(filters.pageSize ?? 25)), 100)
  const conditions: SQL[] = []

  if (filters.action && filters.action !== 'all') {
    conditions.push(eq(auditLogs.action, filters.action))
  }
  if (filters.resourceType && filters.resourceType !== 'all') {
    conditions.push(eq(auditLogs.resourceType, filters.resourceType))
  }
  if (filters.actorType && filters.actorType !== 'all') {
    conditions.push(eq(auditLogs.actorType, filters.actorType))
  }

  const fromDate = parseDateBound(filters.from, false)
  const toDate = parseDateBound(filters.to, true)
  if (fromDate) conditions.push(gte(auditLogs.createdAt, fromDate))
  if (toDate) conditions.push(lte(auditLogs.createdAt, toDate))

  if (filters.search && filters.search.trim()) {
    const pattern = `%${filters.search.trim()}%`
    const searchCond = or(
      ilike(auditLogs.action, pattern),
      ilike(auditLogs.resourceType, pattern),
      ilike(auditLogs.resourceId, pattern),
      ilike(auditLogs.actorId, pattern),
      ilike(auditLogs.correlationId, pattern),
    )
    if (searchCond) conditions.push(searchCond)
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined

  const [countRows, rows, actionRows, resourceRows] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(auditLogs)
      .where(whereClause),
    db
      .select()
      .from(auditLogs)
      .where(whereClause)
      .orderBy(desc(auditLogs.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .selectDistinct({ action: auditLogs.action })
      .from(auditLogs)
      .orderBy(auditLogs.action)
      .limit(50),
    db
      .selectDistinct({ resourceType: auditLogs.resourceType })
      .from(auditLogs)
      .orderBy(auditLogs.resourceType)
      .limit(50),
  ])

  const adminActorIds = Array.from(
    new Set(
      rows
        .filter((row) => row.actorType === 'admin_user' && row.actorId)
        .map((row) => row.actorId as string)
        .filter((id) => /^[0-9a-f-]{36}$/i.test(id)),
    ),
  )

  const actorMap = new Map<string, string>()
  if (adminActorIds.length > 0) {
    const adminRows = await db
      .select({
        id: adminUsers.id,
        displayName: adminUsers.displayName,
        role: adminUsers.role,
      })
      .from(adminUsers)
      .where(inArray(adminUsers.id, adminActorIds))
    for (const admin of adminRows) {
      actorMap.set(admin.id, `${admin.displayName} (${admin.role})`)
    }
  }

  const total = countRows[0]?.count ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  return {
    items: rows.map((row) => {
      let actorLabel = row.actorType
      if (row.actorType === 'admin_user' && row.actorId) {
        actorLabel = actorMap.get(row.actorId) ?? `Admin ${row.actorId.slice(0, 8)}`
      } else if (row.actorType === 'public_visitor') {
        actorLabel = 'Public Visitor'
      } else if (row.actorType === 'system') {
        actorLabel = 'System Worker'
      }
      return {
        id: row.id,
        actorType: row.actorType,
        actorId: row.actorId,
        actorLabel,
        action: row.action,
        resourceType: row.resourceType,
        resourceId: row.resourceId,
        correlationId: row.correlationId,
        ipHashPrefix: row.ipHash ? row.ipHash.slice(0, 12) : null,
        metadata: sanitizeAuditMetadata(row.metadata),
        createdAt: row.createdAt.toISOString(),
      }
    }),
    total,
    page,
    pageSize,
    totalPages,
    distinctActions: actionRows.map((r) => r.action),
    distinctResourceTypes: resourceRows.map((r) => r.resourceType),
  }
}
