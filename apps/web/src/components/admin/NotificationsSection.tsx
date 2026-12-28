import React, { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, Play, RefreshCw, RotateCcw, Server, ShieldAlert } from 'lucide-react'
import {
  AdminApiError,
  fetchAdminNotifications,
  flushAdminOutbox,
  retryAdminNotification,
  verifyAdminSmtp,
  type NotificationsQueryResult,
} from '../../lib/admin-api'
import type {
  DeliveryVerificationState,
  NotificationAdminItem,
} from '../../server/admin/notifications-admin-service'
import {
  AdminDataTable,
  AdminDetailDialog,
  AdminFeedbackBanner,
  AdminFilterToolbar,
  AdminKpiCard,
  AdminPaginationBar,
  AdminStatusBadge,
  formatAdminDateTime,
  type AdminColumn,
} from './AdminUiPrimitives'

export const NotificationsSection: React.FC<{
  canRetry: boolean
}> = ({ canRetry }) => {
  const [search, setSearch] = useState('')
  const [verificationState, setVerificationState] = useState<DeliveryVerificationState | 'all'>('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)

  const [result, setResult] = useState<NotificationsQueryResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'warning' | 'error'
    message: string
  } | null>(null)

  const [retryingId, setRetryingId] = useState<string | null>(null)
  const [flushing, setFlushing] = useState(false)
  const [verifyingSmtp, setVerifyingSmtp] = useState(false)
  const [selectedJob, setSelectedJob] = useState<NotificationAdminItem | null>(null)

  const loadList = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchAdminNotifications({
        search: search || undefined,
        verificationState,
        from: fromDate || undefined,
        to: toDate || undefined,
        page,
        pageSize: 20,
      })
      setResult(data)
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : 'Unable to load notifications.')
    } finally {
      setLoading(false)
    }
  }, [fromDate, page, search, toDate, verificationState])

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      void loadList()
    })
    return () => window.cancelAnimationFrame(raf)
  }, [loadList])

  const handleRetry = async (job: NotificationAdminItem, e?: React.MouseEvent) => {
    e?.stopPropagation()
    if (!canRetry || !job.isRetryEligible) return
    setRetryingId(job.id)
    setFeedback(null)
    try {
      const res = await retryAdminNotification(job.id)
      const tone = res.verifiedDelivered
        ? 'success'
        : res.outcome === 'simulated_only'
          ? 'warning'
          : 'error'
      setFeedback({ tone, message: res.message })
      await loadList()
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof AdminApiError ? err.message : 'Retry request failed.',
      })
    } finally {
      setRetryingId(null)
    }
  }

  const handleFlushQueue = async () => {
    if (!canRetry) return
    setFlushing(true)
    setFeedback(null)
    try {
      const res = await flushAdminOutbox(25)
      setFeedback({
        tone: res.verifiedLiveTransport ? 'success' : 'warning',
        message: res.verifiedLiveTransport
          ? `Outbox flush ran (claimed=${res.summary.claimed}, delivered=${res.summary.sent}, retried=${res.summary.retried}, deadLetter=${res.summary.deadLettered}).`
          : `Outbox flush ran using ${res.transport.providerMode} (claimed=${res.summary.claimed}, processed=${res.summary.sent}, retried=${res.summary.retried}, deadLetter=${res.summary.deadLettered}). Live email delivery is NOT verified while using logging-stub.`,
      })
      await loadList()
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof AdminApiError ? err.message : 'Unable to flush outbox queue.',
      })
    } finally {
      setFlushing(false)
    }
  }

  const handleVerifySmtp = async () => {
    if (!canRetry) return
    setVerifyingSmtp(true)
    setFeedback(null)
    try {
      const verification = await verifyAdminSmtp()
      setFeedback({
        tone: verification.ok ? 'success' : verification.configured ? 'error' : 'warning',
        message: verification.ok
          ? `SMTP connection verified (${verification.host}:${verification.port}, secure=${String(verification.secure)}). No test email sent.`
          : verification.error || 'SMTP verification failed.',
      })
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof AdminApiError ? err.message : 'Unable to verify SMTP transport.',
      })
    } finally {
      setVerifyingSmtp(false)
    }
  }

  const columns: AdminColumn<NotificationAdminItem>[] = [
    {
      key: 'event',
      header: 'Event / Recipient',
      render: (row) => (
        <div>
          <div className="font-mono text-xs font-semibold text-[#0052cb] dark:text-[#7CD5C7]">
            {row.eventType}
          </div>
          <div className="text-xs text-[#0A1628] dark:text-slate-100">{row.recipientEmail}</div>
        </div>
      ),
    },
    {
      key: 'verification',
      header: 'Verification State',
      render: (row) => (
        <div className="space-y-1">
          <AdminStatusBadge value={row.deliveryVerificationState} />
          <div className="text-[0.68rem] font-mono text-slate-500 dark:text-slate-400">
            Outbox: {row.status}
          </div>
        </div>
      ),
    },
    {
      key: 'retries',
      header: 'Retries / Last Attempt',
      render: (row) => (
        <div className="text-xs">
          <div className="font-medium text-[#0A1628] dark:text-slate-100">
            {row.attemptCount} / {row.maxAttempts} attempts
          </div>
          <div className="text-[0.72rem] text-slate-500 dark:text-slate-300">
            {formatAdminDateTime(row.lastAttemptAt)}
          </div>
        </div>
      ),
    },
    {
      key: 'reason',
      header: 'Failure Reason / Provider',
      render: (row) => (
        <div className="max-w-[260px] text-xs">
          {row.lastError ? (
            <span className="text-rose-700 dark:text-rose-300 line-clamp-2">{row.lastError}</span>
          ) : (
            <span className="text-slate-500 dark:text-slate-300">
              {row.logs[0]?.provider ?? 'Queued'}
              {row.logs[0]?.providerMessageId ? ` (${row.logs[0].providerMessageId})` : ''}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: (row) =>
        canRetry && row.isRetryEligible ? (
          <button
            type="button"
            disabled={retryingId === row.id}
            onClick={(e) => void handleRetry(row, e)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0052cb] hover:bg-[#003da8] dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] text-white dark:text-[#0B132B] text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span>{retryingId === row.id ? 'Retrying...' : 'Retry'}</span>
          </button>
        ) : (
          <span className="text-[0.72rem] text-slate-400">
            {row.verifiedDelivered ? 'Protected' : 'Inspect'}
          </span>
        ),
    },
  ]

  const summary = result?.summary
  const transport = result?.transport

  return (
    <div className="space-y-4">
      {transport ? (
        <div
          className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs ${
            transport.isLiveTransportConfigured
              ? 'border-emerald-200 dark:border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-200'
              : 'border-amber-200 dark:border-amber-500/40 bg-amber-50/80 dark:bg-amber-950/35 text-amber-950 dark:text-amber-200'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {transport.isLiveTransportConfigured ? (
              <ShieldAlert className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <AlertTriangle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="space-y-1">
              <div className="font-semibold">
                Active Mail Transport: <span className="font-mono">{transport.providerMode}</span>
                {transport.smtpHost
                  ? ` (${transport.smtpHost}:${transport.smtpPort ?? 465}, tls=${String(transport.smtpSecure)})`
                  : ''}
                {' • '}
                <span>
                  Inline Dispatch: {transport.inlineDispatchEnabled ? 'Enabled' : 'Worker-Only'}
                </span>
              </div>
              <p className="opacity-90 leading-relaxed">{transport.executionArchitecture}</p>
            </div>
          </div>

          {canRetry ? (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={verifyingSmtp}
                onClick={() => void handleVerifySmtp()}
                className="h-9 inline-flex items-center gap-1.5 px-3 rounded-xl border border-current/25 bg-white/70 dark:bg-[#0B132B]/70 text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                <span>{verifyingSmtp ? 'Verifying...' : 'Verify SMTP'}</span>
              </button>
              <button
                type="button"
                disabled={flushing}
                onClick={() => void handleFlushQueue()}
                className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-[#0A1628] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B] text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                <Play className="size-3.5" aria-hidden="true" />
                <span>{flushing ? 'Flushing...' : 'Process Pending Outbox'}</span>
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="rounded-2xl border border-slate-200/90 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#0A1628] dark:text-white">
            <Server className="size-4 text-[#0052cb] dark:text-[#7CD5C7]" aria-hidden="true" />
            <span>Background Outbox Workers (DB Heartbeats)</span>
          </div>
          <span className="text-[0.7rem] font-mono text-slate-500 dark:text-slate-300">
            {result?.workers?.length ?? 0} registered
          </span>
        </div>
        {!result?.workers || result.workers.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-300">
            No standalone background worker heartbeat recorded yet. Run{' '}
            <code className="font-mono">notification-worker</code> container or{' '}
            <code className="font-mono">npm run worker</code> for automatic periodic delivery.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {result.workers.map((w) => (
              <div
                key={w.workerId}
                className="rounded-xl border border-slate-200/80 dark:border-[#3A506B]/70 bg-[#F8FAFC] dark:bg-[#0B132B] p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-[#0A1628] dark:text-white truncate">
                    {w.workerId}
                  </span>
                  <AdminStatusBadge
                    value={w.status === 'running' && !w.isStale ? 'active' : w.status === 'stopped' ? 'archived' : 'failed'}
                    label={w.isStale && w.status === 'running' ? 'Stale' : w.status}
                  />
                </div>
                <div className="text-[0.72rem] text-slate-500 dark:text-slate-300">
                  Provider: {w.providerMode} • Poll: {Math.round(w.pollIntervalMs / 1000)}s • Batch:{' '}
                  {w.batchSize}
                </div>
                <div className="text-[0.72rem] text-slate-500 dark:text-slate-300">
                  Batches: {w.batchesProcessed} • Sent: {w.sentTotal} • Retried: {w.retriedTotal} •
                  Dead: {w.deadLetteredTotal}
                </div>
                <div className="text-[0.68rem] text-slate-400">
                  Last Poll: {formatAdminDateTime(w.lastPollAt)}
                </div>
                {w.lastError ? (
                  <div className="text-[0.72rem] text-rose-600 dark:text-rose-300 truncate">
                    {w.lastError}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>

      {feedback ? (
        <AdminFeedbackBanner
          tone={feedback.tone}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminKpiCard
          label="Pending Queue"
          value={summary?.pending ?? 0}
          sublabel={`${summary?.processing ?? 0} currently processing`}
          loading={loading && !result}
        />
        <AdminKpiCard
          label="Verified Delivered"
          value={summary?.verifiedDeliveredLogs ?? 0}
          sublabel="Confirmed by external mail provider"
          loading={loading && !result}
          accent="success"
        />
        <AdminKpiCard
          label="Simulated (Stub)"
          value={summary?.simulatedLogs ?? 0}
          sublabel="Logged locally without live SMTP dispatch"
          loading={loading && !result}
          accent="warning"
        />
        <AdminKpiCard
          label="Failed / Dead Letter"
          value={(summary?.failed ?? 0) + (summary?.deadLetter ?? 0)}
          sublabel={`${summary?.failed ?? 0} failed • ${summary?.deadLetter ?? 0} dead letter`}
          loading={loading && !result}
          accent={summary && summary.failed + summary.deadLetter > 0 ? 'danger' : 'default'}
        />
      </div>

      <AdminFilterToolbar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val)
          setPage(1)
        }}
        searchPlaceholder="Search recipient, template, event type, error reason..."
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
          setVerificationState('all')
          setFromDate('')
          setToDate('')
          setPage(1)
        }}
        actions={
          <button
            type="button"
            onClick={() => void loadList()}
            className="h-10 inline-flex items-center gap-1.5 px-3 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs font-semibold text-[#0A1628] dark:text-slate-100 cursor-pointer"
          >
            <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
        }
      >
        <select
          aria-label="Filter verification state"
          value={verificationState}
          onChange={(e) => {
            setVerificationState(e.target.value as DeliveryVerificationState | 'all')
            setPage(1)
          }}
          className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs text-[#0A1628] dark:text-slate-100"
        >
          <option value="all">All Delivery States</option>
          <option value="pending">Pending</option>
          <option value="verified_delivered">Verified Delivered</option>
          <option value="simulated_only">Simulated (Stub)</option>
          <option value="failed">Failed</option>
          <option value="dead_letter">Dead Letter</option>
        </select>
      </AdminFilterToolbar>

      <AdminDataTable
        ariaLabel="Notification outbox monitor"
        columns={columns}
        rows={result?.items ?? []}
        getRowKey={(row) => row.id}
        loading={loading}
        error={error}
        onRetry={() => void loadList()}
        emptyTitle="No notification outbox jobs found"
        emptyDescription="Lead alerts and newsletter confirmation emails queued in PostgreSQL appear here."
        onRowClick={(row) => setSelectedJob(row)}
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
        open={Boolean(selectedJob)}
        title={selectedJob ? selectedJob.eventType : 'Notification Job'}
        subtitle={selectedJob ? `${selectedJob.recipientEmail} • ${selectedJob.id}` : undefined}
        onClose={() => setSelectedJob(null)}
      >
        {selectedJob ? (
          <div className="space-y-5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#1C2541] p-4">
              <div>
                <div className="text-slate-500 dark:text-slate-400">Verification State</div>
                <div className="mt-1">
                  <AdminStatusBadge value={selectedJob.deliveryVerificationState} />
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Attempt Progress</div>
                <div className="font-semibold text-[#0A1628] dark:text-white mt-0.5">
                  {selectedJob.attemptCount} / {selectedJob.maxAttempts}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Next Scheduled Attempt</div>
                <div className="font-semibold text-[#0A1628] dark:text-white mt-0.5">
                  {formatAdminDateTime(selectedJob.nextAttemptAt)}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Correlation ID</div>
                <div className="font-mono text-[#0A1628] dark:text-white mt-0.5">
                  {selectedJob.correlationId || '—'}
                </div>
              </div>
              {selectedJob.lastError ? (
                <div className="sm:col-span-2 pt-2 border-t border-slate-200 dark:border-[#3A506B]">
                  <div className="text-rose-700 dark:text-rose-300 font-semibold">
                    Latest Failure Reason
                  </div>
                  <div className="mt-1 text-rose-800 dark:text-rose-200">
                    {selectedJob.lastError}
                  </div>
                </div>
              ) : null}
            </div>

            {canRetry && selectedJob.isRetryEligible ? (
              <button
                type="button"
                disabled={retryingId === selectedJob.id}
                onClick={() => void handleRetry(selectedJob)}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#0052cb] hover:bg-[#003da8] dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] text-white dark:text-[#0B132B] font-semibold cursor-pointer"
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                <span>Retry Eligible Notification Now</span>
              </button>
            ) : null}

            <div className="rounded-2xl border border-slate-200 dark:border-[#3A506B] bg-white dark:bg-[#1C2541] p-4 space-y-2.5">
              <h3 className="text-sm font-bold text-[#0A1628] dark:text-white">
                Sanitized Payload Metadata
              </h3>
              <pre className="overflow-x-auto rounded-xl bg-[#F8FAFC] dark:bg-[#0B132B] p-3 font-mono text-[0.72rem] text-slate-700 dark:text-slate-200">
                {JSON.stringify(selectedJob.payloadSummary, null, 2)}
              </pre>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-[#3A506B] bg-white dark:bg-[#1C2541] p-4 space-y-2.5">
              <h3 className="text-sm font-bold text-[#0A1628] dark:text-white">
                Delivery Attempt Logs
              </h3>
              {selectedJob.logs.length === 0 ? (
                <p className="text-slate-500 dark:text-slate-400">No delivery attempts recorded yet.</p>
              ) : (
                <ul className="space-y-2">
                  {selectedJob.logs.map((log) => (
                    <li
                      key={log.id}
                      className="rounded-xl border border-slate-200/80 dark:border-[#3A506B]/70 bg-[#F8FAFC] dark:bg-[#0B132B] p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">
                          Attempt #{log.attemptNumber} • {log.provider}
                        </span>
                        <AdminStatusBadge value={log.deliveryStatus} />
                      </div>
                      <div className="text-slate-500 dark:text-slate-300">
                        {formatAdminDateTime(log.createdAt)}
                        {log.providerMessageId ? ` • Message ID: ${log.providerMessageId}` : ''}
                      </div>
                      {log.errorMessage ? (
                        <div className="text-rose-700 dark:text-rose-300">{log.errorMessage}</div>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </AdminDetailDialog>
    </div>
  )
}
