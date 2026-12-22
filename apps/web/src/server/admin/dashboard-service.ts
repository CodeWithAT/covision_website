import { and, desc, gte, isNotNull, lte, notInArray, sql, type SQL } from 'drizzle-orm'
import { getAppDb, type AppDatabase } from '../db'
import {
  leads,
  newsletterSubscriptions,
  notificationLogs,
  notificationOutbox,
  type LeadStatus,
} from '../db/schema'

export interface DashboardDateRangeFilter {
  from?: string
  to?: string
}

export interface DashboardOverviewData {
  filterRange: {
    from: string | null
    to: string | null
  }
  leadsSummary: {
    totalLeads: number
    newLeads: number
    contactedLeads: number
    qualifiedLeads: number
    proposalSentLeads: number
    convertedLeads: number
    lostLeads: number
    pendingFollowUps: number
    overdueFollowUps: number
    conversionRatePercent: number
    byStatus: Record<LeadStatus, number>
  }
  newsletterSummary: {
    totalSubscribers: number
    activeSubscribers: number
    pendingVerification: number
    unsubscribedCount: number
    bouncedCount: number
  }
  notificationsSummary: {
    totalOutboxJobs: number
    pending: number
    processing: number
    sentOutbox: number
    failed: number
    deadLetter: number
    verifiedDeliveredLogs: number
    simulatedLogs: number
    failedLogs: number
  }
  recentEnquiriesRestricted: boolean
  recentEnquiries: Array<{
    id: string
    referenceCode: string
    fullName: string
    workEmail: string
    company: string | null
    serviceInterest: string | null
    status: string
    priority: string
    sourcePath: string
    followUpAt: string | null
    createdAt: string
  }>
  generatedAt: string
}

function parseOptionalDateBound(raw: string | undefined, endOfDay: boolean): Date | null {
  if (!raw || !raw.trim()) return null
  const trimmed = raw.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const suffix = endOfDay ? 'T23:59:59.999Z' : 'T00:00:00.000Z'
    const parsed = new Date(`${trimmed}${suffix}`)
    return Number.isNaN(parsed.getTime()) ? null : parsed
  }
  const parsed = new Date(trimmed)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export async function getDashboardOverview(
  options: {
    filters?: DashboardDateRangeFilter
    canReadLeads: boolean
    recentLimit?: number
    db?: AppDatabase
  },
): Promise<DashboardOverviewData> {
  const db = options.db ?? getAppDb()
  const fromDate = parseOptionalDateBound(options.filters?.from, false)
  const toDate = parseOptionalDateBound(options.filters?.to, true)

  const leadDateConditions: SQL[] = []
  const newsletterDateConditions: SQL[] = []
  const outboxDateConditions: SQL[] = []
  const logDateConditions: SQL[] = []

  if (fromDate) {
    leadDateConditions.push(gte(leads.createdAt, fromDate))
    newsletterDateConditions.push(gte(newsletterSubscriptions.createdAt, fromDate))
    outboxDateConditions.push(gte(notificationOutbox.createdAt, fromDate))
    logDateConditions.push(gte(notificationLogs.createdAt, fromDate))
  }
  if (toDate) {
    leadDateConditions.push(lte(leads.createdAt, toDate))
    newsletterDateConditions.push(lte(newsletterSubscriptions.createdAt, toDate))
    outboxDateConditions.push(lte(notificationOutbox.createdAt, toDate))
    logDateConditions.push(lte(notificationLogs.createdAt, toDate))
  }

  const leadWhere = leadDateConditions.length > 0 ? and(...leadDateConditions) : undefined
  const newsletterWhere =
    newsletterDateConditions.length > 0 ? and(...newsletterDateConditions) : undefined
  const outboxWhere = outboxDateConditions.length > 0 ? and(...outboxDateConditions) : undefined
  const logWhere = logDateConditions.length > 0 ? and(...logDateConditions) : undefined

  const now = new Date()
  const closedLeadStatuses = ['converted', 'won', 'lost', 'archived', 'spam']

  const [
    leadStatusRows,
    followUpRows,
    overdueFollowUpRows,
    newsletterStatusRows,
    outboxStatusRows,
    deliveryLogRows,
    recentLeadRows,
  ] = await Promise.all([
    db
      .select({
        status: leads.status,
        count: sql<number>`count(*)::int`,
      })
      .from(leads)
      .where(leadWhere)
      .groupBy(leads.status),
    db
      .select({
        count: sql<number>`count(*)::int`,
      })
      .from(leads)
      .where(
        and(
          ...(leadDateConditions.length > 0 ? leadDateConditions : []),
          isNotNull(leads.followUpAt),
          notInArray(leads.status, closedLeadStatuses),
        ),
      ),
    db
      .select({
        count: sql<number>`count(*)::int`,
      })
      .from(leads)
      .where(
        and(
          ...(leadDateConditions.length > 0 ? leadDateConditions : []),
          isNotNull(leads.followUpAt),
          lte(leads.followUpAt, now),
          notInArray(leads.status, closedLeadStatuses),
        ),
      ),
    db
      .select({
        status: newsletterSubscriptions.status,
        count: sql<number>`count(*)::int`,
      })
      .from(newsletterSubscriptions)
      .where(newsletterWhere)
      .groupBy(newsletterSubscriptions.status),
    db
      .select({
        status: notificationOutbox.status,
        count: sql<number>`count(*)::int`,
      })
      .from(notificationOutbox)
      .where(outboxWhere)
      .groupBy(notificationOutbox.status),
    db
      .select({
        deliveryStatus: notificationLogs.deliveryStatus,
        count: sql<number>`count(*)::int`,
      })
      .from(notificationLogs)
      .where(logWhere)
      .groupBy(notificationLogs.deliveryStatus),
    options.canReadLeads
      ? db
          .select({
            id: leads.id,
            referenceCode: leads.referenceCode,
            fullName: leads.fullName,
            workEmail: leads.workEmail,
            company: leads.company,
            serviceInterest: leads.serviceInterest,
            status: leads.status,
            priority: leads.priority,
            sourcePath: leads.sourcePath,
            followUpAt: leads.followUpAt,
            createdAt: leads.createdAt,
          })
          .from(leads)
          .where(leadWhere)
          .orderBy(desc(leads.createdAt))
          .limit(Math.min(Math.max(options.recentLimit ?? 8, 1), 25))
      : Promise.resolve([]),
  ])

  const byStatus: Record<LeadStatus, number> = {
    new: 0,
    contacted: 0,
    qualified: 0,
    proposal_sent: 0,
    converted: 0,
    lost: 0,
    reviewing: 0,
    won: 0,
    archived: 0,
    spam: 0,
  }

  let totalLeads = 0
  for (const row of leadStatusRows) {
    const key = row.status as LeadStatus
    if (key in byStatus) {
      byStatus[key] = row.count
    }
    totalLeads += row.count
  }

  const convertedLeads = byStatus.converted + byStatus.won
  const lostLeads = byStatus.lost
  const conversionRatePercent =
    totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 1000) / 10 : 0

  let activeSubscribers = 0
  let pendingVerification = 0
  let unsubscribedCount = 0
  let bouncedCount = 0
  let totalSubscribers = 0
  for (const row of newsletterStatusRows) {
    totalSubscribers += row.count
    if (row.status === 'active') activeSubscribers = row.count
    else if (row.status === 'pending_verification') pendingVerification = row.count
    else if (row.status === 'unsubscribed') unsubscribedCount = row.count
    else if (row.status === 'bounced') bouncedCount = row.count
  }

  let pending = 0
  let processing = 0
  let sentOutbox = 0
  let failed = 0
  let deadLetter = 0
  let totalOutboxJobs = 0
  for (const row of outboxStatusRows) {
    totalOutboxJobs += row.count
    if (row.status === 'pending') pending = row.count
    else if (row.status === 'processing') processing = row.count
    else if (row.status === 'sent') sentOutbox = row.count
    else if (row.status === 'failed') failed = row.count
    else if (row.status === 'dead_letter') deadLetter = row.count
  }

  let verifiedDeliveredLogs = 0
  let simulatedLogs = 0
  let failedLogs = 0
  for (const row of deliveryLogRows) {
    if (row.deliveryStatus === 'sent') verifiedDeliveredLogs = row.count
    else if (row.deliveryStatus === 'simulated') simulatedLogs = row.count
    else if (row.deliveryStatus === 'failed') failedLogs = row.count
  }

  return {
    filterRange: {
      from: fromDate ? fromDate.toISOString() : null,
      to: toDate ? toDate.toISOString() : null,
    },
    leadsSummary: {
      totalLeads,
      newLeads: byStatus.new,
      contactedLeads: byStatus.contacted,
      qualifiedLeads: byStatus.qualified,
      proposalSentLeads: byStatus.proposal_sent,
      convertedLeads,
      lostLeads,
      pendingFollowUps: followUpRows[0]?.count ?? 0,
      overdueFollowUps: overdueFollowUpRows[0]?.count ?? 0,
      conversionRatePercent,
      byStatus,
    },
    newsletterSummary: {
      totalSubscribers,
      activeSubscribers,
      pendingVerification,
      unsubscribedCount,
      bouncedCount,
    },
    notificationsSummary: {
      totalOutboxJobs,
      pending,
      processing,
      sentOutbox,
      failed,
      deadLetter,
      verifiedDeliveredLogs,
      simulatedLogs,
      failedLogs,
    },
    recentEnquiriesRestricted: !options.canReadLeads,
    recentEnquiries: recentLeadRows.map((row) => ({
      id: row.id,
      referenceCode: row.referenceCode,
      fullName: row.fullName,
      workEmail: row.workEmail,
      company: row.company,
      serviceInterest: row.serviceInterest,
      status: row.status,
      priority: row.priority,
      sourcePath: row.sourcePath,
      followUpAt: row.followUpAt ? row.followUpAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
    })),
    generatedAt: now.toISOString(),
  }
}
