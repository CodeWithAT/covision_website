import { and, desc, gte, lte, sql, type SQL } from 'drizzle-orm'
import { getAppDb, type AppDatabase } from '../db'
import { analyticsEvents, auditLogs, leads, newsletterSubscriptions } from '../db/schema'
import {
  getObservabilityReadiness,
  type ObservabilityReadiness,
} from '../observability/error-alerts'
import { resolveIndexNowConfig } from '../seo/indexnow'
import type { DashboardDateRangeFilter } from './dashboard-service'

export interface SearchConsoleConnectionStatus {
  connected: boolean
  provider: 'google-search-console'
  verificationMethod: 'dns_txt_or_meta'
  statusLabel: string
  metrics: {
    organicTraffic: number | null
    searchImpressions: number | null
    searchClicks: number | null
    searchCtrPercent: number | null
    averagePosition: number | null
    topQueries: Array<{ query: string; clicks: number; impressions: number }>
    indexingIssues: Array<{ issue: string; affectedUrls: number }>
  }
}

export interface AnalyticsAndSearchReport {
  filterRange: { from: string | null; to: string | null }
  selectedExternalProvider: 'plausible' | 'ga4' | 'first-party-only'
  searchConsole: SearchConsoleConnectionStatus
  indexNowStatus: {
    configured: boolean
    endpoint: string
    host: string
    recentSubmissions: number
  }
  observabilityReadiness: ObservabilityReadiness
  conversions: {
    totalLeads: number
    totalNewsletterSubscribers: number
    activeConfirmedSubscribers: number
    consentedLeadEvents: number
    consentedConsultationEvents: number
    consentedNewsletterEvents: number
    consentedCtaClicks: number
  }
  funnel: {
    intentSelectedCount: number
    validationErrorCount: number
    submittedCount: number
    completionRatePercent: number | null
    productScroll75Count: number
    productDemoCtaCount: number
    recentlyViewedOpenedCount: number
    recentlyViewedClickedCount: number
  }
  engagement: {
    consentedPageViews: number
    serviceEngagements: number
    productEngagements: number
    articleReads: number
  }
  topLandingPages: Array<{
    pagePath: string
    leadConversions: number
    consentedPageViews: number
  }>
  serviceBreakdown: Array<{
    service: string
    leadsCount: number
    engagedEvents: number
  }>
  sourceBreakdown: Array<{
    sourceChannel: string
    leadsCount: number
  }>
  errors: {
    clientErrorsCount: number
    recentClientErrors: Array<{
      category: string
      field: string
      pagePath: string
      createdAt: string
    }>
  }
  webVitals: Array<{
    metricName: string
    samples: number
    averageValue: number
    goodCount: number
    needsImprovementCount: number
    poorCount: number
  }>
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

export async function getAnalyticsAndSearchReport(
  options: { filters?: DashboardDateRangeFilter; db?: AppDatabase } = {},
): Promise<AnalyticsAndSearchReport> {
  const db = options.db ?? getAppDb()
  const fromDate = parseDateBound(options.filters?.from, false)
  const toDate = parseDateBound(options.filters?.to, true)

  const leadConds: SQL[] = []
  const subConds: SQL[] = []
  const eventConds: SQL[] = []
  if (fromDate) {
    leadConds.push(gte(leads.createdAt, fromDate))
    subConds.push(gte(newsletterSubscriptions.createdAt, fromDate))
    eventConds.push(gte(analyticsEvents.createdAt, fromDate))
  }
  if (toDate) {
    leadConds.push(lte(leads.createdAt, toDate))
    subConds.push(lte(newsletterSubscriptions.createdAt, toDate))
    eventConds.push(lte(analyticsEvents.createdAt, toDate))
  }

  const leadWhere = leadConds.length > 0 ? and(...leadConds) : undefined
  const subWhere = subConds.length > 0 ? and(...subConds) : undefined
  const eventWhere = eventConds.length > 0 ? and(...eventConds) : undefined

  const [
    leadCountRows,
    subStatusRows,
    eventCountRows,
    leadLandingRows,
    eventLandingRows,
    leadServiceRows,
    eventServiceRows,
    leadSourceRows,
    recentClientErrorRows,
    vitalRows,
    indexNowAuditRows,
  ] = await Promise.all([
    db.select({ count: sql<number>`COUNT(*)::int` }).from(leads).where(leadWhere),
    db
      .select({ status: newsletterSubscriptions.status, count: sql<number>`COUNT(*)::int` })
      .from(newsletterSubscriptions)
      .where(subWhere)
      .groupBy(newsletterSubscriptions.status),
    db
      .select({ eventName: analyticsEvents.eventName, count: sql<number>`COUNT(*)::int` })
      .from(analyticsEvents)
      .where(eventWhere)
      .groupBy(analyticsEvents.eventName),
    db
      .select({
        sourcePath: leads.sourcePath,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(leads)
      .where(leadWhere)
      .groupBy(leads.sourcePath)
      .orderBy(desc(sql`COUNT(*)`))
      .limit(12),
    db
      .select({
        pagePath: analyticsEvents.pagePath,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(analyticsEvents)
      .where(
        eventWhere
          ? and(eventWhere, sql`${analyticsEvents.eventName} = 'page_view'`)
          : sql`${analyticsEvents.eventName} = 'page_view'`,
      )
      .groupBy(analyticsEvents.pagePath)
      .orderBy(desc(sql`COUNT(*)`))
      .limit(12),
    db
      .select({
        service: sql<string>`COALESCE(NULLIF(${leads.serviceInterest}, ''), 'Unspecified')`,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(leads)
      .where(leadWhere)
      .groupBy(sql`COALESCE(NULLIF(${leads.serviceInterest}, ''), 'Unspecified')`)
      .orderBy(desc(sql`COUNT(*)`))
      .limit(10),
    db
      .select({
        serviceSlug: analyticsEvents.serviceSlug,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(analyticsEvents)
      .where(
        eventWhere
          ? and(eventWhere, sql`${analyticsEvents.serviceSlug} IS NOT NULL`)
          : sql`${analyticsEvents.serviceSlug} IS NOT NULL`,
      )
      .groupBy(analyticsEvents.serviceSlug)
      .orderBy(desc(sql`COUNT(*)`))
      .limit(10),
    db
      .select({
        sourceChannel: sql<string>`COALESCE(NULLIF(${leads.utmSource}, ''), CASE WHEN ${leads.referrerUrl} IS NOT NULL AND ${leads.referrerUrl} <> '' THEN 'referral' ELSE 'direct' END)`,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(leads)
      .where(leadWhere)
      .groupBy(
        sql`COALESCE(NULLIF(${leads.utmSource}, ''), CASE WHEN ${leads.referrerUrl} IS NOT NULL AND ${leads.referrerUrl} <> '' THEN 'referral' ELSE 'direct' END)`,
      )
      .orderBy(desc(sql`COUNT(*)`))
      .limit(8),
    db
      .select({
        category: analyticsEvents.category,
        intent: analyticsEvents.intent,
        pagePath: analyticsEvents.pagePath,
        createdAt: analyticsEvents.createdAt,
      })
      .from(analyticsEvents)
      .where(
        eventWhere
          ? and(eventWhere, sql`${analyticsEvents.eventName} = 'client_error'`)
          : sql`${analyticsEvents.eventName} = 'client_error'`,
      )
      .orderBy(desc(analyticsEvents.createdAt))
      .limit(10),
    db
      .select({
        metricName: analyticsEvents.metricName,
        samples: sql<number>`COUNT(*)::int`,
        avgVal: sql<number>`COALESCE(AVG(${analyticsEvents.metricValue}), 0)::float8`,
        goodCount: sql<number>`SUM(CASE WHEN ${analyticsEvents.metricRating} = 'good' THEN 1 ELSE 0 END)::int`,
        needsCount: sql<number>`SUM(CASE WHEN ${analyticsEvents.metricRating} = 'needs-improvement' THEN 1 ELSE 0 END)::int`,
        poorCount: sql<number>`SUM(CASE WHEN ${analyticsEvents.metricRating} = 'poor' THEN 1 ELSE 0 END)::int`,
      })
      .from(analyticsEvents)
      .where(
        eventWhere
          ? and(
              eventWhere,
              sql`${analyticsEvents.eventName} = 'web_vital_reported' AND ${analyticsEvents.metricName} IS NOT NULL`,
            )
          : sql`${analyticsEvents.eventName} = 'web_vital_reported' AND ${analyticsEvents.metricName} IS NOT NULL`,
      )
      .groupBy(analyticsEvents.metricName),
    db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(auditLogs)
      .where(sql`${auditLogs.action} IN ('cms.publish', 'cms.unpublish', 'cms.global_update')`),
  ])

  const eventMap = new Map(eventCountRows.map((r) => [r.eventName, r.count]))
  let totalSubscribers = 0
  let activeSubscribers = 0
  for (const r of subStatusRows) {
    totalSubscribers += r.count
    if (r.status === 'active') activeSubscribers = r.count
  }

  const landingMap = new Map<string, { pagePath: string; leadConversions: number; consentedPageViews: number }>()
  for (const r of leadLandingRows) {
    const p = r.sourcePath || '/'
    const cur = landingMap.get(p) ?? { pagePath: p, leadConversions: 0, consentedPageViews: 0 }
    cur.leadConversions += r.count
    landingMap.set(p, cur)
  }
  for (const r of eventLandingRows) {
    const p = r.pagePath || '/'
    const cur = landingMap.get(p) ?? { pagePath: p, leadConversions: 0, consentedPageViews: 0 }
    cur.consentedPageViews += r.count
    landingMap.set(p, cur)
  }

  const topLandingPages = Array.from(landingMap.values())
    .sort((a, b) => b.leadConversions - a.leadConversions || b.consentedPageViews - a.consentedPageViews)
    .slice(0, 10)

  const serviceMap = new Map<string, { service: string; leadsCount: number; engagedEvents: number }>()
  for (const r of leadServiceRows) {
    const name = r.service || 'Unspecified'
    const cur = serviceMap.get(name) ?? { service: name, leadsCount: 0, engagedEvents: 0 }
    cur.leadsCount += r.count
    serviceMap.set(name, cur)
  }
  for (const r of eventServiceRows) {
    const name = r.serviceSlug || 'unspecified'
    const cur = serviceMap.get(name) ?? { service: name, leadsCount: 0, engagedEvents: 0 }
    cur.engagedEvents += r.count
    serviceMap.set(name, cur)
  }
  const serviceBreakdown = Array.from(serviceMap.values())
    .sort((a, b) => b.leadsCount - a.leadsCount || b.engagedEvents - a.engagedEvents)
    .slice(0, 10)

  const sourceBreakdown = leadSourceRows.map((r) => ({
    sourceChannel: r.sourceChannel || 'direct',
    leadsCount: r.count,
  }))

  const intentSelectedCount = eventMap.get('lead_intent_selected') ?? 0
  const validationErrorCount = eventMap.get('lead_form_validation_error') ?? 0
  const submittedCount = eventMap.get('lead_form_submitted') ?? 0
  const completionRatePercent =
    intentSelectedCount > 0
      ? Number(((submittedCount / intentSelectedCount) * 100).toFixed(1))
      : null

  const indexNowCfg = resolveIndexNowConfig()
  const readiness = getObservabilityReadiness()

  return {
    filterRange: {
      from: fromDate ? fromDate.toISOString() : null,
      to: toDate ? toDate.toISOString() : null,
    },
    selectedExternalProvider: readiness.analyticsProvider,
    searchConsole: {
      connected: false,
      provider: 'google-search-console',
      verificationMethod: 'dns_txt_or_meta',
      statusLabel: readiness.gscMetaTokenConfigured
        ? 'Verification meta tag detected; Search Console API metrics stay unconnected until OAuth/service credentials are linked.'
        : 'Not Connected — Pending domain TXT verification and Search Console API credentials (zero fabricated metrics).',
      metrics: {
        organicTraffic: null,
        searchImpressions: null,
        searchClicks: null,
        searchCtrPercent: null,
        averagePosition: null,
        topQueries: [],
        indexingIssues: [],
      },
    },
    indexNowStatus: {
      configured: indexNowCfg.enabled,
      endpoint: indexNowCfg.endpoint,
      host: indexNowCfg.host,
      recentSubmissions: indexNowAuditRows[0]?.count ?? 0,
    },
    observabilityReadiness: readiness,
    conversions: {
      totalLeads: leadCountRows[0]?.count ?? 0,
      totalNewsletterSubscribers: totalSubscribers,
      activeConfirmedSubscribers: activeSubscribers,
      consentedLeadEvents: submittedCount,
      consentedConsultationEvents: eventMap.get('consultation_requested') ?? 0,
      consentedNewsletterEvents: eventMap.get('newsletter_subscribed') ?? 0,
      consentedCtaClicks: eventMap.get('cta_clicked') ?? 0,
    },
    funnel: {
      intentSelectedCount,
      validationErrorCount,
      submittedCount,
      completionRatePercent,
      productScroll75Count: eventMap.get('product_page_scroll_depth') ?? 0,
      productDemoCtaCount: eventMap.get('product_demo_cta_clicked') ?? 0,
      recentlyViewedOpenedCount: eventMap.get('recently_viewed_opened') ?? 0,
      recentlyViewedClickedCount: eventMap.get('recently_viewed_clicked') ?? 0,
    },
    engagement: {
      consentedPageViews: eventMap.get('page_view') ?? 0,
      serviceEngagements: eventMap.get('service_engaged') ?? 0,
      productEngagements: eventMap.get('product_engaged') ?? 0,
      articleReads: eventMap.get('article_read') ?? 0,
    },
    topLandingPages,
    serviceBreakdown,
    sourceBreakdown,
    errors: {
      clientErrorsCount: eventMap.get('client_error') ?? 0,
      recentClientErrors: recentClientErrorRows.map((row) => ({
        category: row.category || 'runtime_error',
        field: row.intent || 'Error',
        pagePath: row.pagePath || '/',
        createdAt: row.createdAt.toISOString(),
      })),
    },
    webVitals: vitalRows.map((v) => ({
      metricName: String(v.metricName || ''),
      samples: v.samples,
      averageValue: Number(v.avgVal.toFixed(v.metricName === 'CLS' ? 4 : 1)),
      goodCount: v.goodCount,
      needsImprovementCount: v.needsCount,
      poorCount: v.poorCount,
    })),
  }
}
