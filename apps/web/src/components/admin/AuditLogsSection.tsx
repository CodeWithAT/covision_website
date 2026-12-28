import React, { useCallback, useEffect, useState } from 'react'
import { Lock, RefreshCw } from 'lucide-react'
import {
  AdminApiError,
  fetchAdminAuditLogs,
  type AuditLogsQueryResult,
} from '../../lib/admin-api'
import type { AuditLogEntryView } from '../../server/admin/audit-service'
import {
  AdminDataTable,
  AdminDetailDialog,
  AdminFilterToolbar,
  AdminPaginationBar,
  formatAdminDateTime,
  type AdminColumn,
} from './AdminUiPrimitives'

export const AuditLogsSection: React.FC = () => {
  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('all')
  const [resourceFilter, setResourceFilter] = useState('all')
  const [actorTypeFilter, setActorTypeFilter] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)

  const [result, setResult] = useState<AuditLogsQueryResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedEntry, setSelectedEntry] = useState<AuditLogEntryView | null>(null)

  const loadLogs = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchAdminAuditLogs({
        action: actionFilter,
        resourceType: resourceFilter,
        actorType: actorTypeFilter,
        search: search || undefined,
        from: fromDate || undefined,
        to: toDate || undefined,
        page,
        pageSize: 25,
      })
      setResult(data)
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : 'Unable to load audit logs.')
    } finally {
      setLoading(false)
    }
  }, [actionFilter, actorTypeFilter, fromDate, page, resourceFilter, search, toDate])

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      void loadLogs()
    })
    return () => window.cancelAnimationFrame(raf)
  }, [loadLogs])

  const columns: AdminColumn<AuditLogEntryView>[] = [
    {
      key: 'timestamp',
      header: 'Timestamp',
      render: (row) => (
        <span className="text-xs font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
          {formatAdminDateTime(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'actor',
      header: 'Actor',
      render: (row) => (
        <div>
          <div className="text-xs font-semibold text-[#0A1628] dark:text-white">
            {row.actorLabel}
          </div>
          <div className="text-[0.68rem] font-mono text-slate-500 dark:text-slate-400">
            {row.actorType}
            {row.ipHashPrefix ? ` • ip:${row.ipHashPrefix}` : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-[#0052cb] dark:text-[#7CD5C7]">
          {row.action}
        </span>
      ),
    },
    {
      key: 'entity',
      header: 'Entity',
      render: (row) => (
        <div className="text-xs">
          <div className="font-medium text-[#0A1628] dark:text-slate-100">{row.resourceType}</div>
          <div className="font-mono text-[0.7rem] text-slate-500 dark:text-slate-400">
            {row.resourceId || '—'}
          </div>
        </div>
      ),
    },
    {
      key: 'metadata',
      header: 'Metadata Summary',
      render: (row) => (
        <span className="font-mono text-[0.7rem] text-slate-500 dark:text-slate-300 line-clamp-1 max-w-[240px]">
          {Object.keys(row.metadata).length > 0 ? JSON.stringify(row.metadata) : '{}'}
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200/90 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-4 flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
        <Lock className="size-4 shrink-0 text-[#0052cb] dark:text-[#7CD5C7]" aria-hidden="true" />
        <span>
          <strong className="text-[#0A1628] dark:text-white">Immutable Read-Only Ledger:</strong>{' '}
          Audit records cannot be edited or deleted via any admin interface. Sensitive secrets and
          raw personal fields are automatically redacted.
        </span>
      </div>

      <AdminFilterToolbar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val)
          setPage(1)
        }}
        searchPlaceholder="Search action, entity type, entity ID, actor ID, correlation ID..."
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
          setActionFilter('all')
          setResourceFilter('all')
          setActorTypeFilter('all')
          setFromDate('')
          setToDate('')
          setPage(1)
        }}
        actions={
          <button
            type="button"
            onClick={() => void loadLogs()}
            className="h-10 inline-flex items-center gap-1.5 px-3 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs font-semibold text-[#0A1628] dark:text-slate-100 cursor-pointer"
          >
            <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
        }
      >
        <select
          aria-label="Filter by action"
          value={actionFilter}
          onChange={(e) => {
            setActionFilter(e.target.value)
            setPage(1)
          }}
          className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs text-[#0A1628] dark:text-slate-100"
        >
          <option value="all">All Actions</option>
          {(result?.distinctActions ?? []).map((act) => (
            <option key={act} value={act}>
              {act}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by entity type"
          value={resourceFilter}
          onChange={(e) => {
            setResourceFilter(e.target.value)
            setPage(1)
          }}
          className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs text-[#0A1628] dark:text-slate-100"
        >
          <option value="all">All Entity Types</option>
          {(result?.distinctResourceTypes ?? []).map((resType) => (
            <option key={resType} value={resType}>
              {resType}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by actor type"
          value={actorTypeFilter}
          onChange={(e) => {
            setActorTypeFilter(e.target.value)
            setPage(1)
          }}
          className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs text-[#0A1628] dark:text-slate-100"
        >
          <option value="all">All Actor Types</option>
          <option value="admin_user">Admin User</option>
          <option value="public">Public Visitor</option>
          <option value="system">System Worker</option>
        </select>
      </AdminFilterToolbar>

      <AdminDataTable
        ariaLabel="Administrative audit logs"
        columns={columns}
        rows={result?.items ?? []}
        getRowKey={(row) => row.id}
        loading={loading}
        error={error}
        onRetry={() => void loadLogs()}
        emptyTitle="No audit log entries match filters"
        emptyDescription="Security, authentication, CRM, export, and outbox events are audited here."
        onRowClick={(row) => setSelectedEntry(row)}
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
        open={Boolean(selectedEntry)}
        title={selectedEntry ? selectedEntry.action : 'Audit Event'}
        subtitle={selectedEntry ? `Event ID: ${selectedEntry.id}` : undefined}
        onClose={() => setSelectedEntry(null)}
      >
        {selectedEntry ? (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#1C2541] p-4">
              <div>
                <div className="text-slate-500 dark:text-slate-400">Actor</div>
                <div className="font-semibold text-[#0A1628] dark:text-white mt-0.5">
                  {selectedEntry.actorLabel}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Timestamp</div>
                <div className="font-semibold text-[#0A1628] dark:text-white mt-0.5">
                  {formatAdminDateTime(selectedEntry.createdAt)}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Entity</div>
                <div className="font-mono text-[#0A1628] dark:text-white mt-0.5">
                  {selectedEntry.resourceType} / {selectedEntry.resourceId || '—'}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Correlation ID</div>
                <div className="font-mono text-[#0A1628] dark:text-white mt-0.5">
                  {selectedEntry.correlationId || '—'}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-[#3A506B] bg-white dark:bg-[#1C2541] p-4 space-y-2">
              <div className="text-sm font-bold text-[#0A1628] dark:text-white">
                Sanitized Metadata
              </div>
              <pre className="overflow-x-auto rounded-xl bg-[#F8FAFC] dark:bg-[#0B132B] p-3 font-mono text-[0.72rem] text-slate-700 dark:text-slate-200">
                {JSON.stringify(selectedEntry.metadata, null, 2)}
              </pre>
            </div>
          </div>
        ) : null}
      </AdminDetailDialog>
    </div>
  )
}
