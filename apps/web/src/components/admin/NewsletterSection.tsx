import React, { useCallback, useEffect, useState } from 'react'
import { Download, RefreshCw } from 'lucide-react'
import {
  AdminApiError,
  buildNewsletterExportUrl,
  fetchAdminNewsletter,
  fetchAdminNewsletterDetail,
  updateAdminNewsletterSubscriber,
  type NewsletterQueryResult,
} from '../../lib/admin-api'
import type {
  NewsletterSubscriberDetailView,
  NewsletterSubscriberView,
} from '../../server/admin/newsletter-admin-service'
import {
  AdminDataTable,
  AdminDetailDialog,
  AdminFeedbackBanner,
  AdminFilterToolbar,
  AdminPaginationBar,
  AdminStatusBadge,
  formatAdminDateTime,
  type AdminColumn,
} from './AdminUiPrimitives'

export const NewsletterSection: React.FC<{
  canWrite: boolean
  canExport: boolean
}> = ({ canWrite, canExport }) => {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [confirmed, setConfirmed] = useState<'all' | 'confirmed' | 'unconfirmed'>('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)

  const [result, setResult] = useState<NewsletterQueryResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null,
  )

  const [detail, setDetail] = useState<NewsletterSubscriberDetailView | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [mutating, setMutating] = useState(false)

  const loadList = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchAdminNewsletter({
        search: search || undefined,
        status,
        confirmed,
        from: fromDate || undefined,
        to: toDate || undefined,
        page,
        pageSize: 20,
      })
      setResult(data)
    } catch (err) {
      setError(
        err instanceof AdminApiError ? err.message : 'Unable to load newsletter subscribers.',
      )
    } finally {
      setLoading(false)
    }
  }, [confirmed, fromDate, page, search, status, toDate])

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      void loadList()
    })
    return () => window.cancelAnimationFrame(raf)
  }, [loadList])

  const openDetail = async (id: string) => {
    setDetailLoading(true)
    setFeedback(null)
    try {
      const sub = await fetchAdminNewsletterDetail(id)
      setDetail(sub)
    } catch (err) {
      setError(
        err instanceof AdminApiError ? err.message : 'Unable to load subscriber detail.',
      )
    } finally {
      setDetailLoading(false)
    }
  }

  const handleAction = async (action: 'unsubscribe' | 'mark_bounced') => {
    if (!detail || !canWrite) return
    setMutating(true)
    setFeedback(null)
    try {
      await updateAdminNewsletterSubscriber(detail.id, action)
      const refreshed = await fetchAdminNewsletterDetail(detail.id)
      setDetail(refreshed)
      setFeedback({
        tone: 'success',
        message:
          action === 'unsubscribe'
            ? 'Subscriber marked unsubscribed and confirmation token cleared.'
            : 'Subscriber marked as bounced.',
      })
      void loadList()
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof AdminApiError ? err.message : 'Unable to update subscriber.',
      })
    } finally {
      setMutating(false)
    }
  }

  const columns: AdminColumn<NewsletterSubscriberView>[] = [
    {
      key: 'subscriber',
      header: 'Subscriber',
      render: (row) => (
        <div>
          <div className="font-semibold text-[#0A1628] dark:text-white">{row.email}</div>
          <div className="text-xs text-slate-500 dark:text-slate-300">
            {row.fullName || 'No name provided'} • {row.sourcePath}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Subscription Status',
      render: (row) => <AdminStatusBadge value={row.status} />,
    },
    {
      key: 'optin',
      header: 'Double Opt-In',
      render: (row) => (
        <div className="text-xs">
          <div className="font-medium text-[#0A1628] dark:text-slate-100">
            {row.isConfirmed ? 'Confirmed' : 'Unconfirmed'}
          </div>
          <div className="text-[0.72rem] text-slate-500 dark:text-slate-300">
            {row.confirmedAt ? formatAdminDateTime(row.confirmedAt) : 'Awaiting link click'}
          </div>
        </div>
      ),
    },
    {
      key: 'unsubscribed',
      header: 'Unsubscribe State',
      render: (row) => (
        <span className="text-xs text-slate-600 dark:text-slate-300">
          {row.isUnsubscribed
            ? `Yes (${formatAdminDateTime(row.unsubscribedAt)})`
            : 'Subscribed'}
        </span>
      ),
    },
    {
      key: 'created',
      header: 'Subscribed On',
      render: (row) => (
        <span className="text-xs text-slate-600 dark:text-slate-300">
          {formatAdminDateTime(row.createdAt)}
        </span>
      ),
    },
  ]

  const exportUrl = buildNewsletterExportUrl({
    search: search || undefined,
    status,
    confirmed,
    from: fromDate || undefined,
    to: toDate || undefined,
  })

  return (
    <div className="space-y-4">
      {result ? (
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-full border border-slate-200 dark:border-[#3A506B] bg-white dark:bg-[#1C2541] font-semibold">
            Total: {result.counts.total}
          </span>
          <span className="px-3 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/40 font-semibold text-emerald-800 dark:text-emerald-300">
            Confirmed Active: {result.counts.active}
          </span>
          <span className="px-3 py-1.5 rounded-full border border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/40 font-semibold text-amber-800 dark:text-amber-300">
            Pending Double Opt-In: {result.counts.pending_verification}
          </span>
          <span className="px-3 py-1.5 rounded-full border border-slate-200 dark:border-[#3A506B] bg-white dark:bg-[#1C2541] font-semibold">
            Unsubscribed: {result.counts.unsubscribed}
          </span>
          <span className="px-3 py-1.5 rounded-full border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/40 font-semibold text-rose-800 dark:text-rose-300">
            Bounced: {result.counts.bounced}
          </span>
        </div>
      ) : null}

      <AdminFilterToolbar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val)
          setPage(1)
        }}
        searchPlaceholder="Search subscriber email, name, or source..."
        dateFrom={fromDate}
        dateTo={toDate}
        onDateFromChange={(val) => {
          setFromDate(val)
          setPage(1)
        }}
        onDateToChange={(val) => {
          setToDate(val)
          setPage(1)
        }}
        onResetFilters={() => {
          setSearch('')
          setStatus('all')
          setConfirmed('all')
          setFromDate('')
          setToDate('')
          setPage(1)
        }}
        actions={
          <div className="flex items-center gap-2">
            {canExport ? (
              <a
                href={exportUrl}
                className="h-10 inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-[#0052cb] hover:bg-[#003da8] dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] text-white dark:text-[#0B132B] text-xs font-semibold transition-colors"
              >
                <Download className="size-3.5" aria-hidden="true" />
                <span>Export CSV</span>
              </a>
            ) : null}
            <button
              type="button"
              onClick={() => void loadList()}
              className="h-10 inline-flex items-center gap-1.5 px-3 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs font-semibold text-[#0A1628] dark:text-slate-100 cursor-pointer"
            >
              <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>
        }
      >
        <select
          aria-label="Filter subscription status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
          }}
          className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs text-[#0A1628] dark:text-slate-100"
        >
          <option value="all">All Statuses</option>
          <option value="active">Confirmed Active</option>
          <option value="pending_verification">Pending Confirmation</option>
          <option value="unsubscribed">Unsubscribed</option>
          <option value="bounced">Bounced</option>
        </select>

        <select
          aria-label="Filter confirmation status"
          value={confirmed}
          onChange={(e) => {
            setConfirmed(e.target.value as 'all' | 'confirmed' | 'unconfirmed')
            setPage(1)
          }}
          className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs text-[#0A1628] dark:text-slate-100"
        >
          <option value="all">Double Opt-In: All</option>
          <option value="confirmed">Confirmed Only</option>
          <option value="unconfirmed">Unconfirmed Only</option>
        </select>
      </AdminFilterToolbar>

      <AdminDataTable
        ariaLabel="Newsletter subscribers"
        columns={columns}
        rows={result?.items ?? []}
        getRowKey={(row) => row.id}
        loading={loading}
        error={error}
        onRetry={() => void loadList()}
        emptyTitle="No matching newsletter subscribers"
        emptyDescription="Confirmed and pending double opt-in subscriptions appear here."
        onRowClick={(row) => void openDetail(row.id)}
      />

      {result ? (
        <AdminPaginationBar
          page={result.page}
          pageSize={result.pageSize}
          total={result.total}
          totalPages={result.totalPages}
          onPageChange={setPage}
        />
      ) : null}

      <AdminDetailDialog
        open={Boolean(detail || detailLoading)}
        title={detail ? detail.email : 'Subscriber Details'}
        subtitle={detail ? `ID: ${detail.id}` : undefined}
        onClose={() => {
          setDetailLoading(false)
          setDetail(null)
          setFeedback(null)
        }}
      >
        {detailLoading ? (
          <div className="h-24 rounded-xl bg-slate-100 dark:bg-[#1C2541] animate-pulse" />
        ) : detail ? (
          <div className="space-y-5">
            {feedback ? (
              <AdminFeedbackBanner
                tone={feedback.tone}
                message={feedback.message}
                onDismiss={() => setFeedback(null)}
              />
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#1C2541] p-4 text-xs">
              <div>
                <div className="text-slate-500 dark:text-slate-400">Status</div>
                <div className="mt-1">
                  <AdminStatusBadge value={detail.status} />
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Consent Recorded</div>
                <div className="font-semibold text-[#0A1628] dark:text-white mt-0.5">
                  {detail.consentAccepted ? 'Accepted' : 'Not recorded'}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Confirmed At (Double Opt-In)</div>
                <div className="font-semibold text-[#0A1628] dark:text-white mt-0.5">
                  {formatAdminDateTime(detail.confirmedAt)}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Unsubscribed At</div>
                <div className="font-semibold text-[#0A1628] dark:text-white mt-0.5">
                  {formatAdminDateTime(detail.unsubscribedAt)}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Source Path</div>
                <div className="font-mono text-[#0A1628] dark:text-white mt-0.5">
                  {detail.sourcePath}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Topics</div>
                <div className="text-[#0A1628] dark:text-white mt-0.5">
                  {detail.topics.length > 0 ? detail.topics.join(', ') : 'General updates'}
                </div>
              </div>
            </div>

            {canWrite ? (
              <div className="rounded-2xl border border-slate-200 dark:border-[#3A506B] bg-white dark:bg-[#1C2541] p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#0A1628] dark:text-white">
                  Compliance Controls
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-300">
                  Double opt-in requires the subscriber to click their verification email link; admins
                  cannot force-activate unconfirmed addresses. You may honor unsubscribe or bounce
                  status below.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={mutating || detail.status === 'unsubscribed'}
                    onClick={() => void handleAction('unsubscribe')}
                    className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs font-semibold text-[#0A1628] dark:text-white disabled:opacity-45 cursor-pointer"
                  >
                    Honor Unsubscribe
                  </button>
                  <button
                    type="button"
                    disabled={mutating || detail.status === 'bounced'}
                    onClick={() => void handleAction('mark_bounced')}
                    className="h-9 px-3.5 rounded-xl border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/40 text-xs font-semibold text-rose-800 dark:text-rose-200 disabled:opacity-45 cursor-pointer"
                  >
                    Mark Bounced
                  </button>
                </div>
              </div>
            ) : null}

            <div className="rounded-2xl border border-slate-200 dark:border-[#3A506B] bg-white dark:bg-[#1C2541] p-4 space-y-2.5">
              <h3 className="text-sm font-bold text-[#0A1628] dark:text-white">
                Outbox Notification History
              </h3>
              {detail.notifications.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No outbox jobs associated with this subscriber.
                </p>
              ) : (
                detail.notifications.map((job) => (
                  <div
                    key={job.id}
                    className="rounded-xl border border-slate-200/80 dark:border-[#3A506B]/70 bg-[#F8FAFC] dark:bg-[#0B132B] p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold">{job.templateKey}</span>
                      <AdminStatusBadge
                        value={job.verifiedDelivered ? 'verified_delivered' : job.status}
                      />
                    </div>
                    <div className="text-slate-500 dark:text-slate-300">
                      Attempts: {job.attemptCount}/{job.maxAttempts} • Provider:{' '}
                      {job.latestProvider || 'Pending'}
                    </div>
                    {job.lastError ? (
                      <div className="text-rose-600 dark:text-rose-300">{job.lastError}</div>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </div>
        ) : null}
      </AdminDetailDialog>
    </div>
  )
}
