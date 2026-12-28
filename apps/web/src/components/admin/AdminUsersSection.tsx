import React, { useCallback, useEffect, useState } from 'react'
import { ExternalLink, RefreshCw, Shield, UserPlus } from 'lucide-react'
import {
  AdminApiError,
  createAdminUser,
  fetchAdminUsers,
  updateAdminUser,
} from '../../lib/admin-api'
import { CLIENT_ADMIN_ROLES } from '../../lib/admin-constants'
import type { SafeAdminUserSummary } from '../../server/admin/user-service'
import type { AdminRole } from '../../server/db/schema'
import {
  AdminDataTable,
  AdminDetailDialog,
  AdminFeedbackBanner,
  AdminStatusBadge,
  formatAdminDateTime,
  type AdminColumn,
} from './AdminUiPrimitives'

export const AdminUsersSection: React.FC<{
  currentAdminId: string
  canManageUsers: boolean
  cmsAdminUrl: string
}> = ({ currentAdminId, canManageUsers, cmsAdminUrl }) => {
  const [users, setUsers] = useState<SafeAdminUserSummary[]>([])
  const [roleLabels, setRoleLabels] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null,
  )

  const [showCreate, setShowCreate] = useState(false)
  const [createEmail, setCreateEmail] = useState('')
  const [createName, setCreateName] = useState('')
  const [createRole, setCreateRole] = useState<AdminRole>('sales_manager')
  const [createPassword, setCreatePassword] = useState('')
  const [creating, setCreating] = useState(false)

  const [editingUser, setEditingUser] = useState<SafeAdminUserSummary | null>(null)
  const [editName, setEditName] = useState('')
  const [editRole, setEditRole] = useState<AdminRole>('viewer')
  const [editActive, setEditActive] = useState(true)
  const [editPassword, setEditPassword] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetchAdminUsers()
      setUsers(res.users)
      setRoleLabels(res.roleLabels)
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : 'Unable to load admin team.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      void loadUsers()
    })
    return () => window.cancelAnimationFrame(raf)
  }, [loadUsers])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!canManageUsers) return
    setCreating(true)
    setFeedback(null)
    try {
      await createAdminUser({
        email: createEmail.trim(),
        displayName: createName.trim(),
        role: createRole,
        password: createPassword,
      })
      setShowCreate(false)
      setCreateEmail('')
      setCreateName('')
      setCreateRole('sales_manager')
      setCreatePassword('')
      setFeedback({ tone: 'success', message: 'Operations admin account created cleanly.' })
      await loadUsers()
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof AdminApiError ? err.message : 'Unable to create admin account.',
      })
    } finally {
      setCreating(false)
    }
  }

  const openEdit = (user: SafeAdminUserSummary) => {
    if (!canManageUsers) return
    setEditingUser(user)
    setEditName(user.displayName)
    setEditRole(user.role)
    setEditActive(user.isActive)
    setEditPassword('')
    setFeedback(null)
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingUser || !canManageUsers) return
    setSavingEdit(true)
    setFeedback(null)
    try {
      await updateAdminUser({
        adminUserId: editingUser.id,
        displayName: editName.trim(),
        role: editRole,
        isActive: editActive,
        ...(editPassword ? { password: editPassword } : {}),
      })
      setEditingUser(null)
      setFeedback({
        tone: 'success',
        message: 'Account permissions updated and active sessions reconciled.',
      })
      await loadUsers()
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof AdminApiError ? err.message : 'Unable to update admin user.',
      })
    } finally {
      setSavingEdit(false)
    }
  }

  const columns: AdminColumn<SafeAdminUserSummary>[] = [
    {
      key: 'member',
      header: 'Team Member',
      render: (row) => (
        <div>
          <div className="font-semibold text-[#0A1628] dark:text-white">
            {row.displayName}{' '}
            {row.id === currentAdminId ? (
              <span className="text-[0.68rem] font-mono text-[#0052cb] dark:text-[#7CD5C7]">
                (You)
              </span>
            ) : null}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-300">{row.email}</div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Operations Role',
      render: (row) => (
        <span className="text-xs font-semibold text-[#0A1628] dark:text-slate-100">
          {roleLabels[row.role] ?? row.roleLabel}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <AdminStatusBadge
          value={row.isActive ? 'active' : 'archived'}
          label={row.isActive ? 'Active' : 'Suspended'}
        />
      ),
    },
    {
      key: 'lastLogin',
      header: 'Last Login',
      render: (row) => (
        <span className="text-xs text-slate-600 dark:text-slate-300">
          {formatAdminDateTime(row.lastLoginAt)}
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200/90 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Shield className="size-5 text-[#0052cb] dark:text-[#7CD5C7] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-[#0A1628] dark:text-white">
                CRM Operations RBAC & CMS Identity Boundary
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5 leading-relaxed">
                This console uses <code className="font-mono">covision_app.admin_users</code> with{' '}
                <code className="font-mono">covision_admin_sid</code> sessions. Payload CMS uses a
                separate <code className="font-mono">users</code> collection (no shared SSO).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={cmsAdminUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 inline-flex items-center gap-1.5 px-3 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs font-semibold text-[#0052cb] dark:text-[#7CD5C7] hover:underline"
            >
              <span>Payload CMS Admin</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>

            {canManageUsers ? (
              <button
                type="button"
                onClick={() => {
                  setFeedback(null)
                  setShowCreate(true)
                }}
                className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-[#0052cb] hover:bg-[#003da8] dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] text-white dark:text-[#0B132B] text-xs font-semibold cursor-pointer"
              >
                <UserPlus className="size-3.5" aria-hidden="true" />
                <span>Add Operations Admin</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => void loadUsers()}
              className="h-9 inline-flex items-center gap-1.5 px-3 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 text-xs">
          <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#0B132B] p-3 border border-slate-200/75 dark:border-[#3A506B]/70">
            <div className="font-bold text-[#0A1628] dark:text-white">Super Admin</div>
            <p className="text-slate-500 dark:text-slate-300 mt-1">
              Full CRM, Newsletter + CSV export, Outbox retries, Audit logs, User/Role provisioning.
            </p>
          </div>
          <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#0B132B] p-3 border border-slate-200/75 dark:border-[#3A506B]/70">
            <div className="font-bold text-[#0A1628] dark:text-white">Sales / Lead Manager</div>
            <p className="text-slate-500 dark:text-slate-300 mt-1">
              Lead pipeline, notes, follow-ups & notification status. Blocked from Subscriber PII & Audit logs.
            </p>
          </div>
          <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#0B132B] p-3 border border-slate-200/75 dark:border-[#3A506B]/70">
            <div className="font-bold text-[#0A1628] dark:text-white">Marketing Admin</div>
            <p className="text-slate-500 dark:text-slate-300 mt-1">
              Newsletter management & CSV export. Blocked from Lead mutations & Audit logs.
            </p>
          </div>
          <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#0B132B] p-3 border border-slate-200/75 dark:border-[#3A506B]/70">
            <div className="font-bold text-[#0A1628] dark:text-white">Read-Only Admin</div>
            <p className="text-slate-500 dark:text-slate-300 mt-1">
              Inspect aggregate KPIs, leads (read-only), and outbox counts. All mutations & exports blocked.
            </p>
          </div>
        </div>
      </div>

      {feedback ? (
        <AdminFeedbackBanner
          tone={feedback.tone}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      ) : null}

      <AdminDataTable
        ariaLabel="Operations admin accounts"
        columns={columns}
        rows={users}
        getRowKey={(row) => row.id}
        loading={loading}
        error={error}
        onRetry={() => void loadUsers()}
        emptyTitle="No admin users found"
        emptyDescription="Provision team members via the button above or scripts/admin-cli.mjs."
        onRowClick={canManageUsers ? openEdit : undefined}
      />

      <AdminDetailDialog
        open={showCreate}
        title="Provision Operations Admin"
        subtitle="Passwords require 12+ chars including uppercase, lowercase, and a number or symbol."
        onClose={() => setShowCreate(false)}
      >
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <label className="block space-y-1">
            <span className="font-semibold text-slate-600 dark:text-slate-300">Work Email</span>
            <input
              type="email"
              required
              value={createEmail}
              onChange={(e) => setCreateEmail(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold text-slate-600 dark:text-slate-300">Display Name</span>
            <input
              type="text"
              required
              minLength={2}
              value={createName}
              onChange={(e) => setCreateName(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold text-slate-600 dark:text-slate-300">Role</span>
            <select
              value={createRole}
              onChange={(e) => setCreateRole(e.target.value as AdminRole)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-sm"
            >
              {CLIENT_ADMIN_ROLES.map((r) => (
                <option key={r} value={r}>
                  {roleLabels[r] ?? r}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="font-semibold text-slate-600 dark:text-slate-300">
              Initial Password
            </span>
            <input
              type="password"
              required
              minLength={12}
              value={createPassword}
              onChange={(e) => setCreatePassword(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-sm"
            />
          </label>

          <button
            type="submit"
            disabled={creating}
            className="h-10 px-5 rounded-xl bg-[#0052cb] hover:bg-[#003da8] dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] text-white dark:text-[#0B132B] font-semibold cursor-pointer"
          >
            {creating ? 'Provisioning...' : 'Create Operations Admin'}
          </button>
        </form>
      </AdminDetailDialog>

      <AdminDetailDialog
        open={Boolean(editingUser)}
        title={editingUser ? `Edit ${editingUser.displayName}` : 'Edit Admin'}
        subtitle={editingUser ? editingUser.email : undefined}
        onClose={() => setEditingUser(null)}
      >
        {editingUser ? (
          <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
            <label className="block space-y-1">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Display Name</span>
              <input
                type="text"
                required
                minLength={2}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Role</span>
              <select
                value={editRole}
                onChange={(e) => setEditRole(e.target.value as AdminRole)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-sm"
              >
                {CLIENT_ADMIN_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {roleLabels[r] ?? r}
                  </option>
                ))}
              </select>
            </label>
            <label className="inline-flex items-center gap-2 font-semibold text-[#0A1628] dark:text-slate-200">
              <input
                type="checkbox"
                checked={editActive}
                onChange={(e) => setEditActive(e.target.checked)}
                className="size-4 accent-[#0052cb] dark:accent-[#7CD5C7]"
              />
              <span>Account Active (unchecking immediately revokes active sessions)</span>
            </label>
            <label className="block space-y-1">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                Reset Password (leave blank to keep current password)
              </span>
              <input
                type="password"
                minLength={12}
                value={editPassword}
                onChange={(e) => setEditPassword(e.target.value)}
                placeholder="Optional new password (12+ chars)"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-sm"
              />
            </label>

            <button
              type="submit"
              disabled={savingEdit}
              className="h-10 px-5 rounded-xl bg-[#0052cb] hover:bg-[#003da8] dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] text-white dark:text-[#0B132B] font-semibold cursor-pointer"
            >
              {savingEdit ? 'Saving changes...' : 'Save Account Changes'}
            </button>
          </form>
        ) : null}
      </AdminDetailDialog>
    </div>
  )
}
