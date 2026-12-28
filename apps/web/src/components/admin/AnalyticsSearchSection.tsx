import React, { useCallback, useEffect, useState } from 'react'
import { AlertCircle, BarChart3, Globe, RefreshCw, TrendingUp } from 'lucide-react'
import { AdminApiError, fetchAdminAnalyticsReport } from '../../lib/admin-api'
import type { AnalyticsAndSearchReport } from '../../server/admin/analytics-service'
import {
  AdminDataTable,
  AdminFeedbackBanner,
  AdminKpiCard,
  AdminStatusBadge,
  type AdminColumn,
} from './AdminUiPrimitives'

export const AnalyticsSearchSection: React.FC = () => {
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [report, setReport] = useState<AnalyticsAndSearchReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadReport = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchAdminAnalyticsReport({
        from: fromDate || undefined,
        to: toDate || undefined,
      })
      setReport(data)
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : 'Unable to load search and analytics metrics.')
    } finally {
      setLoading(false)
    }
  }, [fromDate, toDate])

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      void loadReport()
    })
    return () => window.cancelAnimationFrame(raf)
  }, [loadReport])

  const landingColumns: AdminColumn<AnalyticsAndSearchReport['topLandingPages'][number]>[] = [
    {
      key: 'pagePath',
      header: 'Landing Path',
      render: (row) => <span className="font-mono text-xs font-semibold">{row.pagePath}</span>,
    },
    {
      key: 'leadConversions',
      header: 'DB Lead Conversions',
      align: 'right',
      render: (row) => <span className="font-semibold tabular-nums">{row.leadConversions}</span>,
    },
    {
      key: 'consentedPageViews',
      header: 'Consented Page Views',
      align: 'right',
      render: (row) => <span className="tabular-nums text-slate-600 dark:text-slate-300">{row.consentedPageViews}</span>,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[#0A1628] dark:text-white inline-flex items-center gap-1.5">
            <BarChart3 className="size-4 text-[#0052cb] dark:text-[#7CD5C7]" aria-hidden="true" />
            <span>Date Filter:</span>
          </span>
          <input
            type="date"
            aria-label="Analytics start date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="h-8 rounded-lg border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] px-2.5 text-xs"
          />
          <span className="text-slate-400">to</span>
          <input
            type="date"
            aria-label="Analytics end date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="h-8 rounded-lg border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] px-2.5 text-xs"
          />
          {(fromDate || toDate) ? (
            <button
              type="button"
              onClick={() => {
                setFromDate('')
                setToDate('')
              }}
              className="text-xs font-semibold text-[#0052cb] dark:text-[#7CD5C7] hover:underline px-2 cursor-pointer"
            >
              Reset
            </button>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => void loadReport()}
          className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] px-3 text-xs font-semibold hover:border-[#0052cb] dark:hover:border-[#7CD5C7] cursor-pointer"
        >
          <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {error ? (
        <AdminFeedbackBanner tone="error" message={error} onDismiss={() => setError(null)} />
      ) : null}

      {report ? (
        <>
          <div className="rounded-2xl border border-amber-300/70 dark:border-amber-500/40 bg-amber-50/70 dark:bg-amber-950/30 p-4 flex items-start gap-3">
            <AlertCircle className="size-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs space-y-1">
              <div className="font-semibold text-amber-950 dark:text-amber-200">
                Google Search Console &amp; Bing Webmaster Status: Pending External Domain Verification
              </div>
              <p className="text-amber-900/90 dark:text-amber-200/85">
                {report.searchConsole.statusLabel} External metrics (Organic Traffic, Search Impressions,
                Search Clicks, CTR, Average Position, Top Queries, Indexing Issues) intentionally render as
                unconnected until verified API telemetry is linked.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <AdminKpiCard
              label="Verified DB Leads"
              value={report.conversions.totalLeads}
              sublabel={`Consented lead events: ${report.conversions.consentedLeadEvents}`}
            />
            <AdminKpiCard
              label="Newsletter Subscribers"
              value={report.conversions.totalNewsletterSubscribers}
              sublabel={`Active confirmed: ${report.conversions.activeConfirmedSubscribers} • Opt-in events: ${report.conversions.consentedNewsletterEvents}`}
            />
            <AdminKpiCard
              label="Product & Service Engagement"
              value={report.engagement.serviceEngagements + report.engagement.productEngagements}
              sublabel={`Services: ${report.engagement.serviceEngagements} • Products: ${report.engagement.productEngagements} • Articles: ${report.engagement.articleReads}`}
            />
            <AdminKpiCard
              label="Search Impressions / Clicks"
              value="Unconnected"
              sublabel={`Provider: ${report.selectedExternalProvider} • IndexNow key: ${report.indexNowStatus.configured ? 'Configured' : 'Unconfigured'}`}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200/90 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#0A1628] dark:text-white inline-flex items-center gap-2">
                  <TrendingUp className="size-4 text-[#0052cb] dark:text-[#7CD5C7]" aria-hidden="true" />
                  <span>Top Landing Pages (Real PostgreSQL Records)</span>
                </h2>
              </div>
              <AdminDataTable
                rows={report.topLandingPages}
                columns={landingColumns}
                loading={loading}
                error={error}
                onRetry={() => void loadReport()}
                getRowKey={(r) => r.pagePath}
                ariaLabel="Top landing pages and conversion breakdown"
                emptyTitle="No Conversion or Landing Telemetry Yet"
                emptyDescription="Top landing pages populate automatically from submitted leads and consented page views."
              />
            </div>

            <div className="rounded-2xl border border-slate-200/90 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#0A1628] dark:text-white inline-flex items-center gap-2">
                  <Globe className="size-4 text-[#0052cb] dark:text-[#7CD5C7]" aria-hidden="true" />
                  <span>Consented Core Web Vitals (RUM Field Data)</span>
                </h2>
                <AdminStatusBadge
                  value={report.selectedExternalProvider === 'first-party-only' ? 'normal' : 'active'}
                  label={report.selectedExternalProvider}
                />
              </div>
              {report.webVitals.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 dark:border-[#3A506B] p-6 text-center text-xs text-slate-500 dark:text-slate-300">
                  No field Core Web Vitals beacons recorded in PostgreSQL yet for this range.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(['LCP', 'INP', 'CLS'] as const).map((metricName) => {
                    const v = report.webVitals.find((item) => item.metricName === metricName)
                    if (!v || v.samples === 0) {
                      return (
                        <div
                          key={metricName}
                          className="rounded-xl border border-dashed border-slate-200 dark:border-[#3A506B]/80 bg-[#F8FAFC] dark:bg-[#0B132B] p-3.5 space-y-1"
                        >
                          <div className="font-mono text-[0.68rem] font-semibold text-slate-500 dark:text-slate-300">
                            {metricName} (0 samples)
                          </div>
                          <div className="text-lg font-bold text-slate-500 dark:text-slate-400">
                            Not measured
                          </div>
                          <div className="text-[0.68rem] text-slate-500 dark:text-slate-400">
                            No qualifying browser event observed.
                          </div>
                        </div>
                      )
                    }
                    return (
                      <div
                        key={v.metricName}
                        className="rounded-xl border border-slate-200 dark:border-[#3A506B]/80 bg-[#F8FAFC] dark:bg-[#0B132B] p-3.5 space-y-1"
                      >
                        <div className="font-mono text-[0.68rem] font-semibold text-slate-500 dark:text-slate-300">
                          {v.metricName} ({v.samples} samples)
                        </div>
                        <div className="text-lg font-bold text-[#0A1628] dark:text-white tabular-nums">
                          {v.metricName === 'CLS' ? v.averageValue : `${v.averageValue} ms`}
                        </div>
                        <div className="text-[0.68rem] text-slate-500 dark:text-slate-400">
                          Good: {v.goodCount} • Needs work: {v.needsImprovementCount} • Poor: {v.poorCount}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}
