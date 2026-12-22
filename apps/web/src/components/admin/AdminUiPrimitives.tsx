import React, { useEffect, useRef } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Inbox,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'

const BADGE_VARIANTS: Record<string, string> = {
  new: 'bg-blue-50 text-[#0052cb] border-blue-200 dark:bg-[#1C2541] dark:text-[#7CD5C7] dark:border-[#7CD5C7]/45',
  contacted:
    'bg-sky-50 text-sky-800 border-sky-200 dark:bg-[#1C2541] dark:text-slate-100 dark:border-[#3A506B]',
  qualified:
    'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-[#1C2541] dark:text-[#91DFD3] dark:border-[#7CD5C7]/55',
  proposal_sent:
    'bg-amber-50 text-amber-900 border-amber-200 dark:bg-[#1C2541] dark:text-amber-300 dark:border-amber-400/40',
  converted:
    'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-500/40',
  won: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-500/40',
  active:
    'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-500/40',
  verified_delivered:
    'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-500/40',
  sent: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-500/40',
  lost: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-500/40',
  failed:
    'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-500/40',
  dead_letter:
    'bg-rose-50 text-rose-900 border-rose-300 dark:bg-rose-950/70 dark:text-rose-200 dark:border-rose-400/50',
  bounced:
    'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-500/40',
  simulated_only:
    'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/45 dark:text-amber-300 dark:border-amber-500/40',
  simulated:
    'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/45 dark:text-amber-300 dark:border-amber-500/40',
  pending:
    'bg-slate-100 text-slate-700 border-slate-300 dark:bg-[#1C2541] dark:text-slate-300 dark:border-[#3A506B]',
  pending_verification:
    'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/45 dark:text-amber-300 dark:border-amber-500/40',
  processing:
    'bg-sky-50 text-sky-800 border-sky-200 dark:bg-[#1C2541] dark:text-[#7CD5C7] dark:border-[#7CD5C7]/45',
  unsubscribed:
    'bg-slate-100 text-slate-700 border-slate-300 dark:bg-[#1C2541] dark:text-slate-400 dark:border-[#3A506B]',
  archived:
    'bg-slate-100 text-slate-600 border-slate-200 dark:bg-[#1C2541] dark:text-slate-400 dark:border-[#3A506B]',
  spam: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-500/40',
  urgent:
    'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-500/40',
  high: 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/45 dark:text-amber-300 dark:border-amber-500/40',
  normal:
    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-[#1C2541] dark:text-slate-300 dark:border-[#3A506B]',
  low: 'bg-slate-50 text-slate-500 border-slate-200 dark:bg-[#1C2541] dark:text-slate-400 dark:border-[#3A506B]',
}

const STATUS_LABELS: Record<string, string> = {
  new: 'New',
  contacted: 'Contacted',
  qualified: 'Qualified',
  proposal_sent: 'Proposal Sent',
  converted: 'Converted',
  lost: 'Lost',
  reviewing: 'Reviewing',
  won: 'Won (Legacy)',
  archived: 'Archived',
  spam: 'Spam',
  pending_verification: 'Pending Confirmation',
  active: 'Confirmed Active',
  unsubscribed: 'Unsubscribed',
  bounced: 'Bounced',
  verified_delivered: 'Delivered (Verified)',
  simulated_only: 'Simulated (Stub)',
  pending: 'Queued',
  processing: 'Processing',
  failed: 'Failed',
  dead_letter: 'Dead Letter',
  sent: 'Delivered',
  simulated: 'Simulated',
}

export function formatAdminStatusLabel(value: string): string {
  return STATUS_LABELS[value] ?? value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

export function formatAdminDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export const AdminStatusBadge: React.FC<{ value: string; label?: string }> = ({ value, label }) => {
  const classes =
    BADGE_VARIANTS[value] ??
    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-[#1C2541] dark:text-slate-200 dark:border-[#3A506B]'
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[0.7rem] font-semibold tracking-wide whitespace-nowrap ${classes}`}
    >
      {label ?? formatAdminStatusLabel(value)}
    </span>
  )
}

export const AdminKpiCard: React.FC<{
  label: string
  value: string | number
  sublabel?: string
  loading?: boolean
  accent?: 'default' | 'primary' | 'success' | 'warning' | 'danger'
  onClick?: () => void
}> = ({ label, value, sublabel, loading = false, accent = 'default', onClick }) => {
  const valueColor =
    accent === 'primary'
      ? 'text-[#0052cb] dark:text-[#7CD5C7]'
      : accent === 'success'
        ? 'text-emerald-700 dark:text-emerald-300'
        : accent === 'warning'
          ? 'text-amber-700 dark:text-amber-300'
          : accent === 'danger'
            ? 'text-rose-700 dark:text-rose-300'
            : 'text-[#0A1628] dark:text-white'

  const baseClass =
    'rounded-2xl border border-slate-200/90 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-4 sm:p-5 text-left transition-colors shadow-[0_1px_2px_rgba(10,22,40,0.03)]'
  const interactiveClass = onClick
    ? 'hover:border-[#0052cb]/60 dark:hover:border-[#7CD5C7]/70 cursor-pointer focus-visible:outline-2'
    : ''

  const content = (
    <>
      <div className="text-[0.72rem] font-mono uppercase tracking-[0.14em] text-slate-500 dark:text-slate-300">
        {label}
      </div>
      {loading ? (
        <div className="mt-2 h-8 w-20 rounded-lg bg-slate-200/80 dark:bg-[#3A506B]/50 animate-pulse" />
      ) : (
        <div className={`mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight ${valueColor}`}>
          {value}
        </div>
      )}
      {sublabel ? (
        <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-300/85">{sublabel}</div>
      ) : null}
    </>
  )

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${baseClass} ${interactiveClass}`}>
        {content}
      </button>
    )
  }
  return <div className={baseClass}>{content}</div>
}

export const AdminFeedbackBanner: React.FC<{
  tone: 'success' | 'error' | 'warning'
  message: string
  onDismiss?: () => void
}> = ({ tone, message, onDismiss }) => {
  const styles =
    tone === 'success'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/45 dark:text-emerald-200'
      : tone === 'warning'
        ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/45 dark:text-amber-200'
        : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-500/40 dark:bg-rose-950/45 dark:text-rose-200'

  const Icon = tone === 'success' ? CheckCircle2 : AlertCircle

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${styles}`}
    >
      <div className="flex items-start gap-2.5">
        <Icon className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="p-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  )
}

export const AdminFilterToolbar: React.FC<{
  searchValue: string
  onSearchChange: (val: string) => void
  searchPlaceholder: string
  dateFrom?: string
  dateTo?: string
  onDateFromChange?: (val: string) => void
  onDateToChange?: (val: string) => void
  onResetFilters?: () => void
  children?: React.ReactNode
  actions?: React.ReactNode
}> = ({
  searchValue,
  onSearchChange,
  searchPlaceholder,
  dateFrom,
  dateTo,
  onDateFromChange,
  onDateToChange,
  onResetFilters,
  children,
  actions,
}) => {
  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-4 space-y-3">
      <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            className="size-4 text-slate-400 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-sm text-[#0A1628] dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0052cb] dark:focus:border-[#7CD5C7] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onDateFromChange && onDateToChange ? (
            <>
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                <span>From</span>
                <input
                  type="date"
                  value={dateFrom ?? ''}
                  onChange={(e) => onDateFromChange(e.target.value)}
                  className="h-10 px-2.5 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs text-[#0A1628] dark:text-slate-100"
                />
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                <span>To</span>
                <input
                  type="date"
                  value={dateTo ?? ''}
                  onChange={(e) => onDateToChange(e.target.value)}
                  className="h-10 px-2.5 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs text-[#0A1628] dark:text-slate-100"
                />
              </label>
            </>
          ) : null}

          {onResetFilters ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="h-10 px-3 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-white dark:bg-[#0B132B] text-xs font-medium text-slate-600 dark:text-slate-200 hover:border-[#0052cb] dark:hover:border-[#7CD5C7] cursor-pointer"
            >
              Reset Filters
            </button>
          ) : null}

          {actions}
        </div>
      </div>

      {children ? <div className="flex flex-wrap items-center gap-2.5 pt-1">{children}</div> : null}
    </div>
  )
}

export interface AdminColumn<T> {
  key: string
  header: string
  align?: 'left' | 'right'
  render: (row: T) => React.ReactNode
}

export function AdminDataTable<T>({
  columns,
  rows,
  getRowKey,
  loading,
  error,
  onRetry,
  emptyTitle,
  emptyDescription,
  onRowClick,
  ariaLabel,
}: {
  columns: AdminColumn<T>[]
  rows: T[]
  getRowKey: (row: T) => string
  loading: boolean
  error: string | null
  onRetry?: () => void
  emptyTitle: string
  emptyDescription: string
  onRowClick?: (row: T) => void
  ariaLabel: string
}) {
  if (error) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-rose-200 dark:border-rose-500/40 bg-rose-50/70 dark:bg-rose-950/35 p-6 text-center space-y-3"
      >
        <AlertCircle className="size-6 mx-auto text-rose-600 dark:text-rose-300" aria-hidden="true" />
        <div className="text-sm font-semibold text-rose-900 dark:text-rose-200">{error}</div>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-300 dark:border-rose-500/50 bg-white dark:bg-[#1C2541] text-xs font-semibold text-rose-800 dark:text-rose-200 hover:bg-rose-100/70 cursor-pointer"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            <span>Retry Query</span>
          </button>
        ) : null}
      </div>
    )
  }

  if (loading && rows.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200/90 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-5 space-y-3">
        {[0, 1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className="h-11 w-full rounded-xl bg-slate-100 dark:bg-[#3A506B]/35 animate-pulse"
          />
        ))}
      </div>
    )
  }

  if (!loading && rows.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200/90 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-10 text-center space-y-2">
        <Inbox className="size-8 mx-auto text-slate-400 dark:text-slate-400" aria-hidden="true" />
        <h3 className="text-sm font-semibold text-[#0A1628] dark:text-white">{emptyTitle}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-300 max-w-md mx-auto">
          {emptyDescription}
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] overflow-hidden">
      <div className="overflow-x-auto">
        <table aria-label={ariaLabel} className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-slate-200/90 dark:border-[#3A506B]/80 bg-[#F8FAFC] dark:bg-[#0B132B]/70">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-4 py-3 text-[0.7rem] font-mono uppercase tracking-[0.12em] text-slate-500 dark:text-slate-300 whitespace-nowrap ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  }`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/75 dark:divide-[#3A506B]/55 text-sm">
            {rows.map((row) => {
              const key = getRowKey(row)
              return (
                <tr
                  key={key}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`transition-colors ${
                    onRowClick
                      ? 'hover:bg-slate-50/90 dark:hover:bg-[#0B132B]/50 cursor-pointer'
                      : ''
                  }`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3.5 align-middle text-[#0A1628] dark:text-slate-100 ${
                        col.align === 'right' ? 'text-right' : 'text-left'
                      }`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export const AdminPaginationBar: React.FC<{
  page: number
  pageSize: number
  total: number
  totalPages: number
  onPageChange: (page: number) => void
}> = ({ page, pageSize, total, totalPages, onPageChange }) => {
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1
  const end = Math.min(total, page * pageSize)

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-1 pt-1 text-xs text-slate-600 dark:text-slate-300">
      <div>
        Showing <span className="font-semibold text-[#0A1628] dark:text-white">{start}</span>–
        <span className="font-semibold text-[#0A1628] dark:text-white">{end}</span> of{' '}
        <span className="font-semibold text-[#0A1628] dark:text-white">{total}</span> records
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#3A506B] bg-white dark:bg-[#1C2541] text-xs font-medium disabled:opacity-45 disabled:cursor-not-allowed hover:border-[#0052cb] dark:hover:border-[#7CD5C7] cursor-pointer"
        >
          <ChevronLeft className="size-3.5" aria-hidden="true" />
          <span>Prev</span>
        </button>
        <span className="font-mono px-2">
          Page {page} / {Math.max(1, totalPages)}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#3A506B] bg-white dark:bg-[#1C2541] text-xs font-medium disabled:opacity-45 disabled:cursor-not-allowed hover:border-[#0052cb] dark:hover:border-[#7CD5C7] cursor-pointer"
        >
          <span>Next</span>
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

export const AdminDetailDialog: React.FC<{
  open: boolean
  title: string
  subtitle?: string
  onClose: () => void
  children: React.ReactNode
}> = ({ open, title, subtitle, onClose, children }) => {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return
    previousFocusRef.current = document.activeElement as HTMLElement | null
    closeButtonRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      previousFocusRef.current?.focus?.()
    }
  }, [open])

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-dialog-title"
      className="fixed inset-0 z-[110] flex justify-end bg-slate-950/55 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="relative w-full max-w-2xl h-full overflow-y-auto bg-white dark:bg-[#0B132B] border-l border-slate-200 dark:border-[#3A506B] shadow-2xl p-5 sm:p-7 space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-[#3A506B]/80 pb-4">
          <div className="space-y-1">
            <h2
              id="admin-dialog-title"
              className="text-lg sm:text-xl font-bold tracking-tight text-[#0A1628] dark:text-white"
            >
              {title}
            </h2>
            {subtitle ? (
              <p className="text-xs font-mono text-slate-500 dark:text-slate-300">{subtitle}</p>
            ) : null}
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close detail panel"
            className="size-9 inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#1C2541] text-slate-600 dark:text-slate-200 hover:border-[#0052cb] dark:hover:border-[#7CD5C7] cursor-pointer"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
