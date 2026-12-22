import { and, desc, gte, lte, sql, type SQL } from 'drizzle-orm'
import { getAppDb, type AppDatabase } from '../db'
import { analyticsEvents, auditLogs, leads, newsletterSubscriptions } from '../db/schema'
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
  conversions: {
    totalLeads: number
    totalNewsletterSubscribers: number
    activeConfirmedSubscribers: number
    consentedLeadEvents: number
    consentedConsultationEvents: number
    consentedNewsletterEvents: number
    consentedCtaClicks: number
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

  const indexNowCfg = resolveIndexNowConfig()
  const plausibleDomain = process.env.VITE_PLAUSIBLE_DOMAIN?.trim()
  const gaId = process.env.VITE_GA_MEASUREMENT_ID?.trim()
  const selectedExternalProvider = plausibleDomain
    ? 'plausible'
    : gaId
      ? 'ga4'
      : 'first-party-only'

  return {
    filterRange: {
      from: fromDate ? fromDate.toISOString() : null,
      to: toDate ? toDate.toISOString() : null,
    },
    selectedExternalProvider,
    searchConsole: {
      connected: false,
      provider: 'google-search-console',
      verificationMethod: 'dns_txt_or_meta',
      statusLabel:
        'Not Connected — Pending domain TXT verification and Search Console API credentials (zero fabricated metrics).',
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
    conversions: {
      totalLeads: leadCountRows[0]?.count ?? 0,
      totalNewsletterSubscribers: totalSubscribers,
      activeConfirmedSubscribers: activeSubscribers,
      consentedLeadEvents: eventMap.get('lead_form_submitted') ?? 0,
      consentedConsultationEvents: eventMap.get('consultation_requested') ?? 0,
      consentedNewsletterEvents: eventMap.get('newsletter_subscribed') ?? 0,
      consentedCtaClicks: eventMap.get('cta_clicked') ?? 0,
    },
    engagement: {
      consentedPageViews: eventMap.get('page_view') ?? 0,
      serviceEngagements: eventMap.get('service_engaged') ?? 0,
      productEngagements: eventMap.get('product_engaged') ?? 0,
      articleReads: eventMap.get('article_read') ?? 0,
    },
    topLandingPages,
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
