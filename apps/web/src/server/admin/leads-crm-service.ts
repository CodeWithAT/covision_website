import { and, asc, desc, eq, gte, ilike, inArray, isNotNull, isNull, lte, or, sql, type SQL } from 'drizzle-orm'
import { z } from 'zod'
import { getAppDb, type AppDatabase } from '../db'
import { recordAuditEvent } from '../db/audit'
import {
  adminUsers,
  LEAD_PRIORITIES,
  LEAD_STATUSES,
  leadNotes,
  leads,
  leadStatusHistory,
  notificationLogs,
  notificationOutbox,
  type AdminRole,
  type LeadPriority,
  type LeadStatus,
} from '../db/schema'
import { listAssignableAdmins, type PublicAdminAssignee } from './user-service'

export const CRM_LIFECYCLE_STATUSES: readonly LeadStatus[] = [
  'new',
  'contacted',
  'qualified',
  'proposal_sent',
  'converted',
  'lost',
]

export const ALL_LEAD_STATUS_OPTIONS: readonly LeadStatus[] = LEAD_STATUSES

export type LeadSortField =
  | 'created_at'
  | 'updated_at'
  | 'follow_up_at'
  | 'status'
  | 'priority'
  | 'full_name'

export interface LeadListFilters {
  search?: string
  status?: string
  priority?: string
  assignedAdminId?: string
  followUpFilter?: 'all' | 'scheduled' | 'overdue'
  from?: string
  to?: string
  sortBy?: LeadSortField
  sortDir?: 'asc' | 'desc'
  page?: number
  pageSize?: number
}

export interface LeadListItemView {
  id: string
  referenceCode: string
  fullName: string
  workEmail: string
  phone: string | null
  company: string | null
  serviceInterest: string | null
  budgetRange: string | null
  status: LeadStatus
  priority: LeadPriority
  assignedAdminId: string | null
  assigneeName: string | null
  followUpAt: string | null
  sourcePath: string
  utmSource: string | null
  utmMedium: string | null
  utmCampaign: string | null
  consentAccepted: boolean
  createdAt: string
  updatedAt: string
}

export interface LeadDetailView extends LeadListItemView {
  message: string
  referrerUrl: string | null
  consentRecordedAt: string | null
  retentionExpiresAt: string
  assigneeRole: AdminRole | null
  statusHistory: Array<{
    id: string
    previousStatus: string | null
    newStatus: string
    changedByAdminId: string | null
    changedByName: string | null
    changedByRole: string | null
    note: string | null
    createdAt: string
  }>
  notes: Array<{
    id: string
    authorAdminId: string | null
    authorName: string | null
    authorRole: string | null
    note: string
    createdAt: string
  }>
  notifications: Array<{
    id: string
    eventType: string
    templateKey: string
    recipientEmail: string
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

export const UpdateLeadWorkflowSchema = z
  .object({
    status: z.enum(LEAD_STATUSES).optional(),
    priority: z.enum(LEAD_PRIORITIES).optional(),
    assignedAdminId: z.string().uuid().nullable().optional(),
    followUpAt: z.string().trim().max(64).nullable().optional(),
    statusNote: z.string().trim().max(1500).optional(),
  })
  .refine(
    (val) =>
      val.status !== undefined ||
      val.priority !== undefined ||
      val.assignedAdminId !== undefined ||
      val.followUpAt !== undefined,
    { message: 'Provide at least one lead property to update.' },
  )

export const AddLeadNoteSchema = z.object({
  note: z.string().trim().min(1, 'Note cannot be empty.').max(4000),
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

function parseOptionalFollowUpDate(raw: string | null | undefined): { valid: true; value: Date | null } | { valid: false } {
  if (raw === undefined || raw === null || raw === '') {
    return { valid: true, value: null }
  }
  const parsed = new Date(raw)
  if (Number.isNaN(parsed.getTime())) {
    return { valid: false }
  }
  return { valid: true, value: parsed }
}

export async function listLeadsAdmin(
  filters: LeadListFilters = {},
  db: AppDatabase = getAppDb(),
): Promise<{
  items: LeadListItemView[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  statusCounts: Record<string, number>
  assignableAdmins: PublicAdminAssignee[]
}> {
  const page = Math.max(1, Math.floor(filters.page ?? 1))
  const pageSize = Math.min(Math.max(1, Math.floor(filters.pageSize ?? 15)), 100)
  const conditions: SQL[] = []

  if (filters.status && filters.status !== 'all') {
    if ((LEAD_STATUSES as readonly string[]).includes(filters.status)) {
      conditions.push(eq(leads.status, filters.status))
    }
  }

  if (filters.priority && filters.priority !== 'all') {
    if ((LEAD_PRIORITIES as readonly string[]).includes(filters.priority)) {
      conditions.push(eq(leads.priority, filters.priority))
    }
  }

  if (filters.assignedAdminId && filters.assignedAdminId !== 'all') {
    if (filters.assignedAdminId === 'unassigned') {
      conditions.push(isNull(leads.assignedAdminId))
    } else if (/^[0-9a-f-]{36}$/i.test(filters.assignedAdminId)) {
      conditions.push(eq(leads.assignedAdminId, filters.assignedAdminId))
    }
  }

  if (filters.followUpFilter === 'scheduled') {
    conditions.push(isNotNull(leads.followUpAt))
  } else if (filters.followUpFilter === 'overdue') {
    conditions.push(isNotNull(leads.followUpAt))
    conditions.push(lte(leads.followUpAt, new Date()))
  }

  const fromDate = parseDateBound(filters.from, false)
  const toDate = parseDateBound(filters.to, true)
  if (fromDate) conditions.push(gte(leads.createdAt, fromDate))
  if (toDate) conditions.push(lte(leads.createdAt, toDate))

  if (filters.search && filters.search.trim()) {
    const pattern = `%${filters.search.trim()}%`
    const searchCondition = or(
      ilike(leads.referenceCode, pattern),
      ilike(leads.fullName, pattern),
      ilike(leads.workEmail, pattern),
      ilike(leads.company, pattern),
      ilike(leads.serviceInterest, pattern),
    )
    if (searchCondition) conditions.push(searchCondition)
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined

  const sortDir = filters.sortDir === 'asc' ? 'asc' : 'desc'
  let orderExpr: SQL
  switch (filters.sortBy) {
    case 'updated_at':
      orderExpr = sortDir === 'asc' ? asc(leads.updatedAt) : desc(leads.updatedAt)
      break
    case 'follow_up_at':
      orderExpr =
        sortDir === 'asc'
          ? sql`${leads.followUpAt} ASC NULLS LAST`
          : sql`${leads.followUpAt} DESC NULLS LAST`
      break
    case 'status':
      orderExpr = sortDir === 'asc' ? asc(leads.status) : desc(leads.status)
      break
    case 'priority':
      orderExpr = sortDir === 'asc' ? asc(leads.priority) : desc(leads.priority)
      break
    case 'full_name':
      orderExpr = sortDir === 'asc' ? asc(leads.fullName) : desc(leads.fullName)
      break
    case 'created_at':
    default:
      orderExpr = sortDir === 'asc' ? asc(leads.createdAt) : desc(leads.createdAt)
      break
  }

  const [countRows, rows, statusGroupRows, assignableAdmins] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(leads)
      .where(whereClause),
    db
      .select({
        lead: leads,
        assigneeName: adminUsers.displayName,
      })
      .from(leads)
      .leftJoin(adminUsers, eq(leads.assignedAdminId, adminUsers.id))
      .where(whereClause)
      .orderBy(orderExpr, desc(leads.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({
        status: leads.status,
        count: sql<number>`count(*)::int`,
      })
      .from(leads)
      .groupBy(leads.status),
    listAssignableAdmins(db),
  ])

  const statusCounts: Record<string, number> = {}
  for (const status of LEAD_STATUSES) {
    statusCounts[status] = 0
  }
  for (const row of statusGroupRows) {
    statusCounts[row.status] = row.count
  }

  const total = countRows[0]?.count ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  return {
    items: rows.map(({ lead, assigneeName }) => ({
      id: lead.id,
      referenceCode: lead.referenceCode,
      fullName: lead.fullName,
      workEmail: lead.workEmail,
      phone: lead.phone,
      company: lead.company,
      serviceInterest: lead.serviceInterest,
      budgetRange: lead.budgetRange,
      status: lead.status as LeadStatus,
      priority: lead.priority as LeadPriority,
      assignedAdminId: lead.assignedAdminId,
      assigneeName: assigneeName ?? null,
      followUpAt: lead.followUpAt ? lead.followUpAt.toISOString() : null,
      sourcePath: lead.sourcePath,
      utmSource: lead.utmSource,
      utmMedium: lead.utmMedium,
      utmCampaign: lead.utmCampaign,
      consentAccepted: lead.consentAccepted,
      createdAt: lead.createdAt.toISOString(),
      updatedAt: lead.updatedAt.toISOString(),
    })),
    total,
    page,
    pageSize,
    totalPages,
    statusCounts,
    assignableAdmins,
  }
}

export async function getLeadDetailAdmin(
  leadId: string,
  db: AppDatabase = getAppDb(),
): Promise<LeadDetailView | null> {
  if (!/^[0-9a-f-]{36}$/i.test(leadId)) {
    return null
  }

  const leadRows = await db
    .select({
      lead: leads,
      assigneeName: adminUsers.displayName,
      assigneeRole: adminUsers.role,
    })
    .from(leads)
    .leftJoin(adminUsers, eq(leads.assignedAdminId, adminUsers.id))
    .where(eq(leads.id, leadId))
    .limit(1)

  const match = leadRows[0]
  if (!match) return null

  const { lead, assigneeName, assigneeRole } = match

  const [historyRows, noteRows, outboxRows] = await Promise.all([
    db
      .select({
        history: leadStatusHistory,
        changedByName: adminUsers.displayName,
        changedByRole: adminUsers.role,
      })
      .from(leadStatusHistory)
      .leftJoin(adminUsers, eq(leadStatusHistory.changedByAdminId, adminUsers.id))
      .where(eq(leadStatusHistory.leadId, lead.id))
      .orderBy(desc(leadStatusHistory.createdAt)),
    db
      .select({
        noteRow: leadNotes,
        authorName: adminUsers.displayName,
        authorRole: adminUsers.role,
      })
      .from(leadNotes)
      .leftJoin(adminUsers, eq(leadNotes.authorAdminId, adminUsers.id))
      .where(eq(leadNotes.leadId, lead.id))
      .orderBy(desc(leadNotes.createdAt)),
    db
      .select()
      .from(notificationOutbox)
      .where(
        and(
          eq(notificationOutbox.aggregateType, 'lead'),
          eq(notificationOutbox.aggregateId, lead.id),
        ),
      )
      .orderBy(desc(notificationOutbox.createdAt)),
  ])

  const outboxIds = outboxRows.map((row) => row.id)
  const latestLogByOutbox = new Map<string, typeof notificationLogs.$inferSelect>()
  const verifiedOutboxIds = new Set<string>()
  if (outboxIds.length > 0) {
    const logs = await db
      .select()
      .from(notificationLogs)
      .where(inArray(notificationLogs.outboxId, outboxIds))
      .orderBy(desc(notificationLogs.createdAt))
    for (const log of logs) {
      if (!log.outboxId) continue
      if (!latestLogByOutbox.has(log.outboxId)) {
        latestLogByOutbox.set(log.outboxId, log)
      }
      if (log.deliveryStatus === 'sent' && log.provider !== 'logging-stub') {
        verifiedOutboxIds.add(log.outboxId)
      }
    }
  }

  return {
    id: lead.id,
    referenceCode: lead.referenceCode,
    fullName: lead.fullName,
    workEmail: lead.workEmail,
    phone: lead.phone,
    company: lead.company,
    serviceInterest: lead.serviceInterest,
    budgetRange: lead.budgetRange,
    message: lead.message,
    status: lead.status as LeadStatus,
    priority: lead.priority as LeadPriority,
    assignedAdminId: lead.assignedAdminId,
    assigneeName: assigneeName ?? null,
    assigneeRole: (assigneeRole as AdminRole | null) ?? null,
    followUpAt: lead.followUpAt ? lead.followUpAt.toISOString() : null,
    sourcePath: lead.sourcePath,
    referrerUrl: lead.referrerUrl,
    utmSource: lead.utmSource,
    utmMedium: lead.utmMedium,
    utmCampaign: lead.utmCampaign,
    consentAccepted: lead.consentAccepted,
    consentRecordedAt: lead.consentRecordedAt ? lead.consentRecordedAt.toISOString() : null,
    retentionExpiresAt: lead.retentionExpiresAt.toISOString(),
    createdAt: lead.createdAt.toISOString(),
    updatedAt: lead.updatedAt.toISOString(),
    statusHistory: historyRows.map((entry) => ({
      id: entry.history.id,
      previousStatus: entry.history.previousStatus,
      newStatus: entry.history.newStatus,
      changedByAdminId: entry.history.changedByAdminId,
      changedByName: entry.changedByName ?? (entry.history.changedByAdminId ? 'Admin User' : 'System'),
      changedByRole: entry.changedByRole ?? null,
      note: entry.history.note,
      createdAt: entry.history.createdAt.toISOString(),
    })),
    notes: noteRows.map((entry) => ({
      id: entry.noteRow.id,
      authorAdminId: entry.noteRow.authorAdminId,
      authorName: entry.authorName ?? 'Admin User',
      authorRole: entry.authorRole ?? null,
      note: entry.noteRow.note,
      createdAt: entry.noteRow.createdAt.toISOString(),
    })),
    notifications: outboxRows.map((job) => {
      const latestLog = latestLogByOutbox.get(job.id)
      return {
        id: job.id,
        eventType: job.eventType,
        templateKey: job.templateKey,
        recipientEmail: job.recipientEmail,
        status: job.status,
        attemptCount: job.attemptCount,
        maxAttempts: job.maxAttempts,
        lastError: job.lastError,
        processedAt: job.processedAt ? job.processedAt.toISOString() : null,
        createdAt: job.createdAt.toISOString(),
        latestDeliveryStatus: latestLog?.deliveryStatus ?? null,
        latestProvider: latestLog?.provider ?? null,
        verifiedDelivered: verifiedOutboxIds.has(job.id),
      }
    }),
  }
}

export async function updateLeadAdminWorkflow(
  leadId: string,
  rawInput: z.input<typeof UpdateLeadWorkflowSchema>,
  actor: { adminUserId: string; rawIp?: string | null; correlationId?: string },
  db: AppDatabase = getAppDb(),
): Promise<
  | { status: 'updated'; lead: LeadDetailView }
  | { status: 'not_found' }
  | { status: 'invalid_assignee'; message: string }
  | { status: 'invalid_follow_up'; message: string }
> {
  if (!/^[0-9a-f-]{36}$/i.test(leadId)) {
    return { status: 'not_found' }
  }

  const input = UpdateLeadWorkflowSchema.parse(rawInput)
  let nextFollowUpAt: Date | null | undefined = undefined
  if (input.followUpAt !== undefined) {
    const parsedFollowUp = parseOptionalFollowUpDate(input.followUpAt)
    if (!parsedFollowUp.valid) {
      return { status: 'invalid_follow_up', message: 'Invalid follow-up date format.' }
    }
    nextFollowUpAt = parsedFollowUp.value
  }

  const txResult = await db.transaction(async (tx) => {
    const lockedResult = await tx.execute(
      sql`SELECT id, reference_code, status, priority, assigned_admin_id, follow_up_at FROM leads WHERE id = ${leadId} FOR UPDATE`,
    )
    const row = lockedResult.rows[0] as
      | {
          id: string
          reference_code: string
          status: LeadStatus
          priority: LeadPriority
          assigned_admin_id: string | null
          follow_up_at: Date | null
        }
      | undefined

    if (!row) {
      return { status: 'not_found' as const }
    }

    if (input.assignedAdminId) {
      const assigneeRows = await tx
        .select({ id: adminUsers.id, isActive: adminUsers.isActive })
        .from(adminUsers)
        .where(eq(adminUsers.id, input.assignedAdminId))
        .limit(1)
      if (!assigneeRows[0] || !assigneeRows[0].isActive) {
        return {
          status: 'invalid_assignee' as const,
          message: 'Selected team member does not exist or is inactive.',
        }
      }
    }

    const now = new Date()
    const targetStatus = input.status ?? row.status
    const statusChanged = input.status !== undefined && input.status !== row.status

    await tx
      .update(leads)
      .set({
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
        ...(input.assignedAdminId !== undefined ? { assignedAdminId: input.assignedAdminId } : {}),
        ...(nextFollowUpAt !== undefined ? { followUpAt: nextFollowUpAt } : {}),
        updatedAt: now,
      })
      .where(eq(leads.id, leadId))

    if (statusChanged || (input.status !== undefined && input.statusNote)) {
      await tx.insert(leadStatusHistory).values({
        leadId,
        previousStatus: row.status,
        newStatus: targetStatus,
        changedByAdminId: actor.adminUserId,
        note: input.statusNote || null,
      })
    }

    await recordAuditEvent(
      {
        actorType: 'admin_user',
        actorId: actor.adminUserId,
        action: statusChanged ? 'lead.status_updated' : 'lead.workflow_updated',
        resourceType: 'lead',
        resourceId: leadId,
        correlationId: actor.correlationId ?? null,
        rawIp: actor.rawIp ?? null,
        metadata: {
          referenceCode: row.reference_code,
          previousStatus: row.status,
          newStatus: targetStatus,
          priorityChanged: input.priority !== undefined && input.priority !== row.priority,
          assigneeChanged:
            input.assignedAdminId !== undefined && input.assignedAdminId !== row.assigned_admin_id,
          followUpChanged: nextFollowUpAt !== undefined,
        },
      },
      tx,
    )

    return { status: 'updated' as const }
  })

  if (txResult.status !== 'updated') {
    return txResult
  }

  const detail = await getLeadDetailAdmin(leadId, db)
  if (!detail) {
    return { status: 'not_found' }
  }
  return { status: 'updated', lead: detail }
}

export async function addLeadInternalNote(
  leadId: string,
  rawInput: z.input<typeof AddLeadNoteSchema>,
  actor: { adminUserId: string; rawIp?: string | null; correlationId?: string },
  db: AppDatabase = getAppDb(),
): Promise<
  | {
      status: 'created'
      note: {
        id: string
        authorAdminId: string | null
        authorName: string | null
        authorRole: string | null
        note: string
        createdAt: string
      }
    }
  | { status: 'not_found' }
> {
  if (!/^[0-9a-f-]{36}$/i.test(leadId)) {
    return { status: 'not_found' }
  }

  const input = AddLeadNoteSchema.parse(rawInput)

  return db.transaction(async (tx) => {
    const existingRows = await tx
      .select({ id: leads.id, referenceCode: leads.referenceCode })
      .from(leads)
      .where(eq(leads.id, leadId))
      .limit(1)
    const leadRow = existingRows[0]
    if (!leadRow) {
      return { status: 'not_found' as const }
    }

    const [inserted] = await tx
      .insert(leadNotes)
      .values({
        leadId,
        authorAdminId: actor.adminUserId,
        note: input.note,
      })
      .returning()

    await tx
      .update(leads)
      .set({ updatedAt: new Date() })
      .where(eq(leads.id, leadId))

    const authorRows = await tx
      .select({ displayName: adminUsers.displayName, role: adminUsers.role })
      .from(adminUsers)
      .where(eq(adminUsers.id, actor.adminUserId))
      .limit(1)

    await recordAuditEvent(
      {
        actorType: 'admin_user',
        actorId: actor.adminUserId,
        action: 'lead.note_added',
        resourceType: 'lead',
        resourceId: leadId,
        correlationId: actor.correlationId ?? null,
        rawIp: actor.rawIp ?? null,
        metadata: {
          referenceCode: leadRow.referenceCode,
          noteId: inserted.id,
          noteLength: input.note.length,
        },
      },
      tx,
    )

    return {
      status: 'created' as const,
      note: {
        id: inserted.id,
        authorAdminId: inserted.authorAdminId,
        authorName: authorRows[0]?.displayName ?? 'Admin User',
        authorRole: authorRows[0]?.role ?? null,
        note: inserted.note,
        createdAt: inserted.createdAt.toISOString(),
      },
    }
  })
}
