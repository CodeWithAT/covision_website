import React, { useState } from 'react'
import { ExternalLink, Lock, ShieldCheck } from 'lucide-react'
import { AdminApiError, loginAdmin, type AuthenticatedAdminSession } from '../../lib/admin-api'
import { AdminFeedbackBanner } from './AdminUiPrimitives'
import { ThemeToggleButton } from '../ui/ThemeToggleButton'

export const AdminLoginView: React.FC<{
  sessionNotice?: string | null
  onAuthenticated: (session: AuthenticatedAdminSession) => void
}> = ({ sessionNotice, onAuthenticated }) => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const session = await loginAdmin({ email: email.trim(), password })
      onAuthenticated(session)
    } catch (err) {
      if (err instanceof AdminApiError) {
        setError(err.message)
      } else {
        setError('Unable to sign in right now. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B132B] flex flex-col justify-between px-4 py-6 sm:px-6 lg:px-8">
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <a
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#0A1628] dark:text-white hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors"
        >
          <span className="inline-flex size-7 items-center justify-center rounded-lg bg-[#0052cb] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B] font-bold text-xs">
            CV
          </span>
          <span>CoVision Infotech</span>
        </a>
        <div className="flex items-center gap-2">
          <a
            href="/"
            className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] px-2.5 py-1.5"
          >
            Back to Public Site
          </a>
          <ThemeToggleButton variant="icon" className="size-9" />
        </div>
      </div>

      <div className="max-w-md w-full mx-auto my-8 space-y-5">
        <div className="rounded-3xl border border-slate-200/90 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] px-3 py-1 text-[0.7rem] font-mono uppercase tracking-[0.14em] text-[#0052cb] dark:text-[#7CD5C7]">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              <span>Enterprise Operations Console</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#0A1628] dark:text-white">
              Sign in to CRM & Operations
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Manage leads, newsletter subscribers, notification delivery health, and immutable
              security audit logs.
            </p>
          </div>

          {sessionNotice ? (
            <AdminFeedbackBanner tone="warning" message={sessionNotice} />
          ) : null}

          {error ? <AdminFeedbackBanner tone="error" message={error} /> : null}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-login-email"
                className="block text-xs font-semibold text-[#0A1628] dark:text-slate-200"
              >
                Operations Email
              </label>
              <input
                id="admin-login-email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ops@covisioninfotech.com"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-sm text-[#0A1628] dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0052cb] dark:focus:border-[#7CD5C7] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-login-password"
                className="block text-xs font-semibold text-[#0A1628] dark:text-slate-200"
              >
                Password
              </label>
              <input
                id="admin-login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter operations password"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] text-sm text-[#0A1628] dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0052cb] dark:focus:border-[#7CD5C7] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0052cb] hover:bg-[#003da8] dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] text-white dark:text-[#0B132B] text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Lock className="size-4" aria-hidden="true" />
              <span>{submitting ? 'Verifying session...' : 'Sign in to Operations'}</span>
            </button>
          </form>

          <div className="pt-3 border-t border-slate-200/80 dark:border-[#3A506B]/70 space-y-2 text-xs text-slate-500 dark:text-slate-300">
            <p className="leading-relaxed">
              <strong className="text-[#0A1628] dark:text-white">Separate Identity Boundary:</strong>{' '}
              Website content editing lives in Payload CMS with its own separate login session (no
              shared SSO token with CRM Operations).
            </p>
            {import.meta.env?.VITE_CMS_PUBLIC_URL ? (
              <a
                href={`${import.meta.env.VITE_CMS_PUBLIC_URL.replace(/\/+$/, '')}/admin`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-[#0052cb] dark:text-[#7CD5C7] hover:underline"
              >
                <span>Open Payload CMS Studio</span>
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </div>
      </div>

      <div className="text-center text-[0.7rem] font-mono text-slate-400 dark:text-slate-400">
        Strict HttpOnly + SameSite=Strict session • Anti-CSRF enforced • No indexing
      </div>
    </div>
  )
}
