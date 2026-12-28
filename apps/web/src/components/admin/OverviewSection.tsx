import React, { useCallback, useEffect, useState } from 'react'
import { Calendar, Lock, RefreshCw } from 'lucide-react'
import { fetchAdminOverview, AdminApiError } from '../../lib/admin-api'
import type { DashboardOverviewData } from '../../server/admin/dashboard-service'
import {
  AdminDataTable,
  AdminFeedbackBanner,
  AdminKpiCard,
  AdminStatusBadge,
  formatAdminDateTime,
  type AdminColumn,
} from './AdminUiPrimitives'

type DatePreset = 'all' | '7d' | '30d' | '90d' | 'custom'

function computePresetDates(preset: Exclude<DatePreset, 'custom'>): { from: string; to: string } {
  if (preset === 'all') return { from: '', to: '' }
  const end = new Date()
  const start = new Date()
  const days = preset === '7d' ? 7 : preset === '30d' ? 30 : 90
  start.setDate(end.getDate() - days)
  return {
    from: start.toISOString().slice(0, 10),
    to: end.toISOString().slice(0, 10),
  }
}

export const OverviewSection: React.FC<{
  onOpenLead: (leadId: string) => void
  onNavigateTab: (tab: 'leads' | 'newsletter' | 'notifications') => void
}> = ({ onOpenLead, onNavigateTab }) => {
  const [preset, setPreset] = useState<DatePreset>('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [data, setData] = useState<DashboardOverviewData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const overview = await fetchAdminOverview({
        from: fromDate || undefined,
        to: toDate || undefined,
      })
      setData(overview)
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : 'Unable to load dashboard metrics.')
    } finally {
      setLoading(false)
    }
  }, [fromDate, toDate])

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      void load()
    })
    return () => window.cancelAnimationFrame(raf)
  }, [load])

  const handlePreset = (next: Exclude<DatePreset, 'custom'>) => {
    const range = computePresetDates(next)
    setPreset(next)
    setFromDate(range.from)
    setToDate(range.to)
  }

  const leadsSummary = data?.leadsSummary
  const newsletterSummary = data?.newsletterSummary
  const notifSummary = data?.notificationsSummary

  const recentColumns: AdminColumn<DashboardOverviewData['recentEnquiries'][number]>[] = [
    {
      key: 'ref',
      header: 'Reference',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-[#0052cb] dark:text-[#7CD5C7]">
          {row.referenceCode}
        </span>
      ),
    },
    {
      key: 'contact',
      header: 'Contact',
      render: (row) => (
        <div>
          <div className="font-semibold text-[#0A1628] dark:text-white">{row.fullName}</div>
          <div className="text-xs text-slate-500 dark:text-slate-300">{row.workEmail}</div>
        </div>
      ),
    },
    {
      key: 'company',
      header: 'Company / Interest',
      render: (row) => (
        <div>
          <div className="text-xs font-medium text-[#0A1628] dark:text-slate-100">
            {row.company || '—'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-300">
            {row.serviceInterest || row.sourcePath}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <AdminStatusBadge value={row.status} />,
    },
    {
      key: 'created',
      header: 'Submitted',
      render: (row) => (
        <span className="text-xs text-slate-600 dark:text-slate-300">
          {formatAdminDateTime(row.createdAt)}
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/90 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.12em] text-slate-500 dark:text-slate-300 mr-1">
            <Calendar className="size-3.5" aria-hidden="true" />
            <span>Date Scope</span>
          </span>
          {(['all', '7d', '30d', '90d'] as const).map((key) => {
            const active = preset === key
            const label =
              key === 'all'
                ? 'All Time'
                : key === '7d'
                  ? 'Last 7d'
                  : key === '30d'
                    ? 'Last 30d'
                    : 'Last 90d'
            return (
              <button
                key={key}
                type="button"
                onClick={() => handlePreset(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0052cb] text-white dark:bg-[#7CD5C7] dark:text-[#0B132B]'
                    : 'bg-[#F8FAFC] dark:bg-[#0B132B] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#3A506B]'
                }`}
              >
                {label}
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            aria-label="Filter from date"
            value={fromDate}
            onChange={(e) => {
              setPreset('custom')
              setFromDate(e.target.value)
            }}
            className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs text-[#0A1628] dark:text-slate-100"
          />
          <span className="text-xs text-slate-400">to</span>
          <input
            type="date"
            aria-label="Filter to date"
            value={toDate}
            onChange={(e) => {
              setPreset('custom')
              setToDate(e.target.value)
            }}
            className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs text-[#0A1628] dark:text-slate-100"
          />
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="h-9 inline-flex items-center gap-1.5 px-3 rounded-lg border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs font-semibold text-[#0A1628] dark:text-slate-100 hover:border-[#0052cb] dark:hover:border-[#7CD5C7] cursor-pointer"
          >
            <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error ? (
        <AdminFeedbackBanner tone="error" message={error} onDismiss={() => setError(null)} />
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminKpiCard
          label="Total Leads"
          value={leadsSummary?.totalLeads ?? 0}
          sublabel={`${leadsSummary?.pendingFollowUps ?? 0} active follow-ups scheduled`}
          loading={loading && !data}
          accent="primary"
          onClick={() => onNavigateTab('leads')}
        />
        <AdminKpiCard
          label="New Enquiries"
          value={leadsSummary?.newLeads ?? 0}
          sublabel="Awaiting initial outreach"
          loading={loading && !data}
          onClick={() => onNavigateTab('leads')}
        />
        <AdminKpiCard
          label="Contacted"
          value={leadsSummary?.contactedLeads ?? 0}
          sublabel={`${leadsSummary?.qualifiedLeads ?? 0} qualified • ${leadsSummary?.proposalSentLeads ?? 0} proposal sent`}
          loading={loading && !data}
        />
        <AdminKpiCard
          label="Converted Leads"
          value={leadsSummary?.convertedLeads ?? 0}
          sublabel={`${leadsSummary?.conversionRatePercent ?? 0}% conversion rate • ${leadsSummary?.lostLeads ?? 0} lost`}
          loading={loading && !data}
          accent="success"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminKpiCard
          label="Qualified Pipeline"
          value={leadsSummary?.qualifiedLeads ?? 0}
          sublabel="Sales-qualified opportunities"
          loading={loading && !data}
        />
        <AdminKpiCard
          label="Lost Leads"
          value={leadsSummary?.lostLeads ?? 0}
          sublabel={`${leadsSummary?.overdueFollowUps ?? 0} overdue follow-ups`}
          loading={loading && !data}
          accent={leadsSummary && leadsSummary.overdueFollowUps > 0 ? 'warning' : 'default'}
        />
        <AdminKpiCard
          label="Newsletter Subscribers"
          value={newsletterSummary?.totalSubscribers ?? 0}
          sublabel={`${newsletterSummary?.activeSubscribers ?? 0} confirmed active • ${newsletterSummary?.pendingVerification ?? 0} pending`}
          loading={loading && !data}
          onClick={() => onNavigateTab('newsletter')}
        />
        <AdminKpiCard
          label="Notification Delivery"
          value={notifSummary?.verifiedDeliveredLogs ?? 0}
          sublabel={`Verified delivered • ${notifSummary?.simulatedLogs ?? 0} stub • ${(notifSummary?.failed ?? 0) + (notifSummary?.deadLetter ?? 0)} failed/dead`}
          loading={loading && !data}
          accent={
            notifSummary && notifSummary.failed + notifSummary.deadLetter > 0 ? 'danger' : 'default'
          }
          onClick={() => onNavigateTab('notifications')}
        />
      </div>

      {leadsSummary ? (
        <div className="rounded-2xl border border-slate-200/90 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#0A1628] dark:text-white">
                Lead Conversion Summary
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-300">
                Computed directly from persisted PostgreSQL records inside the active date scope.
              </p>
            </div>
            <div className="text-sm font-mono font-bold text-[#0052cb] dark:text-[#7CD5C7]">
              {leadsSummary.conversionRatePercent}% Converted ({leadsSummary.convertedLeads} /{' '}
              {leadsSummary.totalLeads})
            </div>
          </div>

          <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-[#0B132B] overflow-hidden flex">
            {leadsSummary.totalLeads > 0 ? (
              <>
                <div
                  title={`Converted: ${leadsSummary.convertedLeads}`}
                  style={{
                    width: `${(leadsSummary.convertedLeads / leadsSummary.totalLeads) * 100}%`,
                  }}
                  className="bg-emerald-500 h-full"
                />
                <div
                  title={`Active Pipeline: ${leadsSummary.newLeads + leadsSummary.contactedLeads + leadsSummary.qualifiedLeads + leadsSummary.proposalSentLeads}`}
                  style={{
                    width: `${((leadsSummary.newLeads + leadsSummary.contactedLeads + leadsSummary.qualifiedLeads + leadsSummary.proposalSentLeads) / leadsSummary.totalLeads) * 100}%`,
                  }}
                  className="bg-[#0052cb] dark:bg-[#7CD5C7] h-full"
                />
                <div
                  title={`Lost: ${leadsSummary.lostLeads}`}
                  style={{
                    width: `${(leadsSummary.lostLeads / leadsSummary.totalLeads) * 100}%`,
                  }}
                  className="bg-rose-400 h-full"
                />
              </>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-emerald-500" />
              Converted ({leadsSummary.convertedLeads})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-[#0052cb] dark:bg-[#7CD5C7]" />
              Active Pipeline (
              {leadsSummary.newLeads +
                leadsSummary.contactedLeads +
                leadsSummary.qualifiedLeads +
                leadsSummary.proposalSentLeads}
              )
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-rose-400" />
              Lost ({leadsSummary.lostLeads})
            </span>
            <span>Pending Queue Jobs: {notifSummary?.pending ?? 0}</span>
          </div>
        </div>
      ) : null}

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#0A1628] dark:text-white">
            Recent Enquiries
          </h2>
          {!data?.recentEnquiriesRestricted ? (
            <button
              type="button"
              onClick={() => onNavigateTab('leads')}
              className="text-xs font-semibold text-[#0052cb] dark:text-[#7CD5C7] hover:underline cursor-pointer"
            >
              Open Full Lead CRM →
            </button>
          ) : null}
        </div>

        {data?.recentEnquiriesRestricted ? (
          <div className="rounded-2xl border border-slate-200/90 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-6 flex items-start gap-3 text-sm text-slate-600 dark:text-slate-300">
            <Lock className="size-5 shrink-0 text-slate-400 mt-0.5" aria-hidden="true" />
            <div>
              <div className="font-semibold text-[#0A1628] dark:text-white">
                Individual Enquiry Contact Data Restricted
              </div>
              <p className="text-xs mt-1">
                Your assigned role can inspect aggregate operational totals, while individual lead
                contact records require Lead CRM read permission.
              </p>
            </div>
          </div>
        ) : (
          <AdminDataTable
            ariaLabel="Recent enquiries"
            columns={recentColumns}
            rows={data?.recentEnquiries ?? []}
            getRowKey={(row) => row.id}
            loading={loading && !data}
            error={null}
            emptyTitle="No enquiries found in this date range"
            emptyDescription="Submitted website enquiries will appear here automatically from PostgreSQL."
            onRowClick={(row) => onOpenLead(row.id)}
          />
        )}
      </div>
    </div>
  )
}
