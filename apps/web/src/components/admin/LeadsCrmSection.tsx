import React, { useCallback, useEffect, useState } from 'react'
import { CalendarClock, MessageSquarePlus, RefreshCw } from 'lucide-react'
import {
  addAdminLeadNote,
  AdminApiError,
  fetchAdminLeadDetail,
  fetchAdminLeads,
  updateAdminLead,
  type LeadsQueryResult,
} from '../../lib/admin-api'
import type { LeadDetailView, LeadListItemView, LeadSortField } from '../../server/admin/leads-crm-service'
import {
  CLIENT_ALL_LEAD_STATUSES,
  CLIENT_CRM_LIFECYCLE_STATUSES,
  CLIENT_LEAD_PRIORITIES,
} from '../../lib/admin-constants'
import {
  AdminDataTable,
  AdminDetailDialog,
  AdminFeedbackBanner,
  AdminFilterToolbar,
  AdminPaginationBar,
  AdminStatusBadge,
  formatAdminDateTime,
  formatAdminStatusLabel,
  type AdminColumn,
} from './AdminUiPrimitives'

function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const tzOffsetMs = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - tzOffsetMs).toISOString().slice(0, 16)
}

export const LeadsCrmSection: React.FC<{
  canWriteLeads: boolean
  initialSelectedLeadId?: string | null
  onClearInitialSelectedLead?: () => void
}> = ({ canWriteLeads, initialSelectedLeadId, onClearInitialSelectedLead }) => {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [priority, setPriority] = useState('all')
  const [assignedAdminId, setAssignedAdminId] = useState('all')
  const [followUp, setFollowUp] = useState<'all' | 'scheduled' | 'overdue'>('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [sortBy, setSortBy] = useState<LeadSortField>('created_at')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)

  const [result, setResult] = useState<LeadsQueryResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [selectedLead, setSelectedLead] = useState<LeadDetailView | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null,
  )

  const [editStatus, setEditStatus] = useState('')
  const [editPriority, setEditPriority] = useState('')
  const [editAssignee, setEditAssignee] = useState('')
  const [editFollowUp, setEditFollowUp] = useState('')
  const [statusNote, setStatusNote] = useState('')
  const [savingWorkflow, setSavingWorkflow] = useState(false)

  const [newNote, setNewNote] = useState('')
  const [savingNote, setSavingNote] = useState(false)

  const loadList = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchAdminLeads({
        search: search || undefined,
        status,
        priority,
        assignedAdminId,
        followUp,
        from: fromDate || undefined,
        to: toDate || undefined,
        sortBy,
        sortDir,
        page,
        pageSize: 15,
      })
      setResult(data)
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : 'Unable to load leads.')
    } finally {
      setLoading(false)
    }
  }, [
    assignedAdminId,
    followUp,
    fromDate,
    page,
    priority,
    search,
    sortBy,
    sortDir,
    status,
    toDate,
  ])

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      void loadList()
    })
    return () => window.cancelAnimationFrame(raf)
  }, [loadList])

  const openLeadDetail = useCallback(async (leadId: string) => {
    setDetailLoading(true)
    setDetailError(null)
    setFeedback(null)
    try {
      const detail = await fetchAdminLeadDetail(leadId)
      setSelectedLead(detail)
      setEditStatus(detail.status)
      setEditPriority(detail.priority)
      setEditAssignee(detail.assignedAdminId ?? '')
      setEditFollowUp(toDatetimeLocalValue(detail.followUpAt))
      setStatusNote('')
    } catch (err) {
      setDetailError(err instanceof AdminApiError ? err.message : 'Unable to load lead details.')
    } finally {
      setDetailLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!initialSelectedLeadId) return
    const raf = window.requestAnimationFrame(() => {
      void openLeadDetail(initialSelectedLeadId)
      onClearInitialSelectedLead?.()
    })
    return () => window.cancelAnimationFrame(raf)
  }, [initialSelectedLeadId, onClearInitialSelectedLead, openLeadDetail])

  const handleSaveWorkflow = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedLead || !canWriteLeads) return
    setSavingWorkflow(true)
    setFeedback(null)
    try {
      const updated = await updateAdminLead(selectedLead.id, {
        status: editStatus,
        priority: editPriority,
        assignedAdminId: editAssignee || null,
        followUpAt: editFollowUp ? new Date(editFollowUp).toISOString() : null,
        statusNote: statusNote.trim() || undefined,
      })
      setSelectedLead(updated)
      setEditStatus(updated.status)
      setEditPriority(updated.priority)
      setEditAssignee(updated.assignedAdminId ?? '')
      setEditFollowUp(toDatetimeLocalValue(updated.followUpAt))
      setStatusNote('')
      setFeedback({ tone: 'success', message: 'Lead workflow & status history updated.' })
      void loadList()
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof AdminApiError ? err.message : 'Unable to update lead.',
      })
    } finally {
      setSavingWorkflow(false)
    }
  }

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedLead || !canWriteLeads || !newNote.trim()) return
    setSavingNote(true)
    setFeedback(null)
    try {
      await addAdminLeadNote(selectedLead.id, newNote.trim())
      setNewNote('')
      const refreshed = await fetchAdminLeadDetail(selectedLead.id)
      setSelectedLead(refreshed)
      setFeedback({ tone: 'success', message: 'Internal note added.' })
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof AdminApiError ? err.message : 'Unable to save note.',
      })
    } finally {
      setSavingNote(false)
    }
  }

  const columns: AdminColumn<LeadListItemView>[] = [
    {
      key: 'ref',
      header: 'Lead / Created',
      render: (row) => (
        <div>
          <div className="font-mono text-xs font-semibold text-[#0052cb] dark:text-[#7CD5C7]">
            {row.referenceCode}
          </div>
          <div className="text-[0.72rem] text-slate-500 dark:text-slate-300">
            {formatAdminDateTime(row.createdAt)}
          </div>
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Contact & Company',
      render: (row) => (
        <div>
          <div className="font-semibold text-[#0A1628] dark:text-white">{row.fullName}</div>
          <div className="text-xs text-slate-500 dark:text-slate-300">
            {row.workEmail}
            {row.company ? ` • ${row.company}` : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'interest',
      header: 'Enquiry & Source',
      render: (row) => (
        <div>
          <div className="text-xs font-medium text-[#0A1628] dark:text-slate-100">
            {row.serviceInterest || 'General Enquiry'}
          </div>
          <div className="text-[0.72rem] text-slate-500 dark:text-slate-300">
            {row.sourcePath}
            {row.utmSource ? ` • utm:${row.utmSource}` : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Stage / Priority',
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
          <AdminStatusBadge value={row.status} />
          <AdminStatusBadge value={row.priority} />
        </div>
      ),
    },
    {
      key: 'owner',
      header: 'Owner & Follow-Up',
      render: (row) => (
        <div className="text-xs">
          <div className="font-medium text-[#0A1628] dark:text-slate-100">
            {row.assigneeName || 'Unassigned'}
          </div>
          <div className="text-[0.72rem] text-slate-500 dark:text-slate-300">
            {row.followUpAt ? formatAdminDateTime(row.followUpAt) : 'No follow-up set'}
          </div>
        </div>
      ),
    },
  ]

  const resetFilters = () => {
    setSearch('')
    setStatus('all')
    setPriority('all')
    setAssignedAdminId('all')
    setFollowUp('all')
    setFromDate('')
    setToDate('')
    setSortBy('created_at')
    setSortDir('desc')
    setPage(1)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setStatus('all')
            setPage(1)
          }}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
            status === 'all'
              ? 'bg-[#0052cb] text-white border-[#0052cb] dark:bg-[#7CD5C7] dark:text-[#0B132B] dark:border-[#7CD5C7]'
              : 'bg-white dark:bg-[#1C2541] text-slate-600 dark:text-slate-200 border-slate-200 dark:border-[#3A506B]'
          }`}
        >
          All ({result?.total ?? 0})
        </button>
        {CLIENT_CRM_LIFECYCLE_STATUSES.map((st) => {
          const count = result?.statusCounts[st] ?? 0
          const active = status === st
          return (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatus(st)
                setPage(1)
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0052cb] text-white border-[#0052cb] dark:bg-[#7CD5C7] dark:text-[#0B132B] dark:border-[#7CD5C7]'
                  : 'bg-white dark:bg-[#1C2541] text-slate-600 dark:text-slate-200 border-slate-200 dark:border-[#3A506B]'
              }`}
            >
              {formatAdminStatusLabel(st)} ({count})
            </button>
          )
        })}
      </div>

      <AdminFilterToolbar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val)
          setPage(1)
        }}
        searchPlaceholder="Search name, email, company, reference code..."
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
        onResetFilters={resetFilters}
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
          aria-label="Filter by status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
          }}
          className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs text-[#0A1628] dark:text-slate-100"
        >
          <option value="all">All Statuses</option>
          {CLIENT_ALL_LEAD_STATUSES.map((st) => (
            <option key={st} value={st}>
              {formatAdminStatusLabel(st)}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by priority"
          value={priority}
          onChange={(e) => {
            setPriority(e.target.value)
            setPage(1)
          }}
          className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs text-[#0A1628] dark:text-slate-100"
        >
          <option value="all">All Priorities</option>
          {CLIENT_LEAD_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {formatAdminStatusLabel(p)}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by assignee"
          value={assignedAdminId}
          onChange={(e) => {
            setAssignedAdminId(e.target.value)
            setPage(1)
          }}
          className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs text-[#0A1628] dark:text-slate-100"
        >
          <option value="all">All Team Members</option>
          <option value="unassigned">Unassigned</option>
          {(result?.assignableAdmins ?? []).map((admin) => (
            <option key={admin.id} value={admin.id}>
              {admin.displayName} ({admin.roleLabel})
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by follow-up"
          value={followUp}
          onChange={(e) => {
            setFollowUp(e.target.value as 'all' | 'scheduled' | 'overdue')
            setPage(1)
          }}
          className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs text-[#0A1628] dark:text-slate-100"
        >
          <option value="all">Follow-up: Any</option>
          <option value="scheduled">Scheduled Follow-up</option>
          <option value="overdue">Overdue Follow-up</option>
        </select>

        <select
          aria-label="Sort field"
          value={`${sortBy}:${sortDir}`}
          onChange={(e) => {
            const [f, d] = e.target.value.split(':') as [LeadSortField, 'asc' | 'desc']
            setSortBy(f)
            setSortDir(d)
            setPage(1)
          }}
          className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs text-[#0A1628] dark:text-slate-100"
        >
          <option value="created_at:desc">Newest First</option>
          <option value="created_at:asc">Oldest First</option>
          <option value="updated_at:desc">Recently Updated</option>
          <option value="follow_up_at:asc">Soonest Follow-Up</option>
          <option value="full_name:asc">Name (A–Z)</option>
          <option value="status:asc">Status</option>
        </select>
      </AdminFilterToolbar>

      <AdminDataTable
        ariaLabel="Leads CRM directory"
        columns={columns}
        rows={result?.items ?? []}
        getRowKey={(row) => row.id}
        loading={loading}
        error={error}
        onRetry={() => void loadList()}
        emptyTitle="No matching leads found"
        emptyDescription="Adjust your search query or filters, or wait for new contact enquiries."
        onRowClick={(row) => void openLeadDetail(row.id)}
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
        open={Boolean(selectedLead || detailLoading || detailError)}
        title={selectedLead ? `${selectedLead.fullName} (${selectedLead.referenceCode})` : 'Lead Record'}
        subtitle={
          selectedLead
            ? `${selectedLead.workEmail}${selectedLead.company ? ` • ${selectedLead.company}` : ''}`
            : undefined
        }
        onClose={() => {
          setDetailLoading(false)
          setSelectedLead(null)
          setDetailError(null)
          setFeedback(null)
        }}
      >
        {detailLoading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-16 rounded-xl bg-slate-100 dark:bg-[#1C2541] animate-pulse"
              />
            ))}
          </div>
        ) : detailError ? (
          <AdminFeedbackBanner tone="error" message={detailError} />
        ) : selectedLead ? (
          <div className="space-y-6">
            {feedback ? (
              <AdminFeedbackBanner
                tone={feedback.tone}
                message={feedback.message}
                onDismiss={() => setFeedback(null)}
              />
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#1C2541] p-4 text-xs">
              <div>
                <div className="text-slate-500 dark:text-slate-400">Phone</div>
                <div className="font-semibold text-[#0A1628] dark:text-white mt-0.5">
                  {selectedLead.phone || 'Not provided'}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Service / Budget</div>
                <div className="font-semibold text-[#0A1628] dark:text-white mt-0.5">
                  {selectedLead.serviceInterest || 'General'}{' '}
                  {selectedLead.budgetRange ? `(${selectedLead.budgetRange})` : ''}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Source Path</div>
                <div className="font-mono text-[#0A1628] dark:text-white mt-0.5">
                  {selectedLead.sourcePath}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">UTM Attribution</div>
                <div className="text-[#0A1628] dark:text-white mt-0.5">
                  {[selectedLead.utmSource, selectedLead.utmMedium, selectedLead.utmCampaign]
                    .filter(Boolean)
                    .join(' / ') || 'Direct / None'}
                </div>
              </div>
              <div className="sm:col-span-2 pt-2 border-t border-slate-200 dark:border-[#3A506B]">
                <div className="text-slate-500 dark:text-slate-400 mb-1">Enquiry Message</div>
                <p className="text-sm text-[#0A1628] dark:text-slate-100 whitespace-pre-wrap leading-relaxed">
                  {selectedLead.message}
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSaveWorkflow}
              className="rounded-2xl border border-slate-200 dark:border-[#3A506B] bg-white dark:bg-[#1C2541] p-4 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0A1628] dark:text-white">
                  Workflow Stage & Ownership
                </h3>
                <AdminStatusBadge value={selectedLead.status} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Lifecycle Status
                  </span>
                  <select
                    disabled={!canWriteLeads}
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs text-[#0A1628] dark:text-slate-100 disabled:opacity-60"
                  >
                    {CLIENT_ALL_LEAD_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {formatAdminStatusLabel(st)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">Priority</span>
                  <select
                    disabled={!canWriteLeads}
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs text-[#0A1628] dark:text-slate-100 disabled:opacity-60"
                  >
                    {CLIENT_LEAD_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {formatAdminStatusLabel(p)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Assigned Team Member
                  </span>
                  <select
                    disabled={!canWriteLeads}
                    value={editAssignee}
                    onChange={(e) => setEditAssignee(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs text-[#0A1628] dark:text-slate-100 disabled:opacity-60"
                  >
                    <option value="">Unassigned</option>
                    {(result?.assignableAdmins ?? []).map((admin) => (
                      <option key={admin.id} value={admin.id}>
                        {admin.displayName} ({admin.roleLabel})
                      </option>
                    ))}
                  </select>
                </label>

                <div className="space-y-1 text-xs">
                  <label
                    htmlFor="lead-followup-input"
                    className="font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1"
                  >
                    <CalendarClock className="size-3.5" aria-hidden="true" />
                    <span>Follow-Up Date</span>
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      id="lead-followup-input"
                      type="datetime-local"
                      disabled={!canWriteLeads}
                      value={editFollowUp}
                      onChange={(e) => setEditFollowUp(e.target.value)}
                      className="flex-1 h-10 px-2.5 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs text-[#0A1628] dark:text-slate-100 disabled:opacity-60"
                    />
                    {canWriteLeads && editFollowUp ? (
                      <button
                        type="button"
                        onClick={() => setEditFollowUp('')}
                        className="px-2.5 rounded-xl border border-slate-200 dark:border-[#3A506B] text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        Clear
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>

              {canWriteLeads ? (
                <>
                  <label className="block space-y-1 text-xs">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      Status History Note (optional)
                    </span>
                    <input
                      type="text"
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="e.g. Initial discovery call completed; proposal scheduled."
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs text-[#0A1628] dark:text-slate-100"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={savingWorkflow}
                    className="h-10 px-4 rounded-xl bg-[#0052cb] hover:bg-[#003da8] dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] text-white dark:text-[#0B132B] text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {savingWorkflow ? 'Saving changes...' : 'Save Workflow Update'}
                  </button>
                </>
              ) : (
                <div className="text-xs text-slate-500 dark:text-slate-300 italic">
                  Read-only role: lead workflow mutations are disabled.
                </div>
              )}
            </form>

            <div className="rounded-2xl border border-slate-200 dark:border-[#3A506B] bg-white dark:bg-[#1C2541] p-4 space-y-3">
              <h3 className="text-sm font-bold text-[#0A1628] dark:text-white">Internal Notes</h3>
              {canWriteLeads ? (
                <form onSubmit={handleAddNote} className="space-y-2">
                  <textarea
                    rows={3}
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Add internal sales or engineering scoping note..."
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs text-[#0A1628] dark:text-slate-100"
                  />
                  <button
                    type="submit"
                    disabled={savingNote || !newNote.trim()}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs font-semibold text-[#0A1628] dark:text-white hover:border-[#0052cb] dark:hover:border-[#7CD5C7] disabled:opacity-50 cursor-pointer"
                  >
                    <MessageSquarePlus className="size-3.5" aria-hidden="true" />
                    <span>{savingNote ? 'Posting note...' : 'Add Internal Note'}</span>
                  </button>
                </form>
              ) : null}

              {selectedLead.notes.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No internal notes recorded for this lead yet.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {selectedLead.notes.map((n) => (
                    <li
                      key={n.id}
                      className="rounded-xl border border-slate-200/80 dark:border-[#3A506B]/70 bg-[#F8FAFC] dark:bg-[#0B132B] p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between text-[0.7rem] text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-[#0A1628] dark:text-slate-200">
                          {n.authorName || 'Team Member'}
                        </span>
                        <span>{formatAdminDateTime(n.createdAt)}</span>
                      </div>
                      <p className="text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
                        {n.note}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-[#3A506B] bg-white dark:bg-[#1C2541] p-4 space-y-3">
              <h3 className="text-sm font-bold text-[#0A1628] dark:text-white">
                Status History Timeline
              </h3>
              {selectedLead.statusHistory.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No status transitions logged yet.
                </p>
              ) : (
                <ol className="space-y-2.5">
                  {selectedLead.statusHistory.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-xl border border-slate-200/80 dark:border-[#3A506B]/70 bg-[#F8FAFC] dark:bg-[#0B132B] p-3 text-xs space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {item.previousStatus ? (
                            <>
                              <AdminStatusBadge value={item.previousStatus} />
                              <span className="text-slate-400">→</span>
                            </>
                          ) : null}
                          <AdminStatusBadge value={item.newStatus} />
                        </div>
                        <span className="text-[0.7rem] text-slate-500 dark:text-slate-400">
                          {formatAdminDateTime(item.createdAt)}
                        </span>
                      </div>
                      <div className="text-[0.72rem] text-slate-500 dark:text-slate-300">
                        Changed by: {item.changedByName || 'System'}
                      </div>
                      {item.note ? (
                        <p className="text-slate-700 dark:text-slate-200 pt-0.5">{item.note}</p>
                      ) : null}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        ) : null}
      </AdminDetailDialog>
    </div>
  )
}
