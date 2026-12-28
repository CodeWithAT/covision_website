import { useCallback, useEffect, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import {
  Activity,
  BarChart3,
  ExternalLink,
  FileSearch,
  LayoutDashboard,
  LogOut,
  Mail,
  ShieldCheck,
  Users,
  Briefcase,
} from 'lucide-react'
import { AdminLoginView } from '../components/admin/AdminLoginView'
import { AdminUsersSection } from '../components/admin/AdminUsersSection'
import { AnalyticsSearchSection } from '../components/admin/AnalyticsSearchSection'
import { AuditLogsSection } from '../components/admin/AuditLogsSection'
import { LeadsCrmSection } from '../components/admin/LeadsCrmSection'
import { NewsletterSection } from '../components/admin/NewsletterSection'
import { NotificationsSection } from '../components/admin/NotificationsSection'
import { OverviewSection } from '../components/admin/OverviewSection'
import { ThemeToggleButton } from '../components/ui/ThemeToggleButton'
import {
  AdminApiError,
  fetchAdminSession,
  logoutAdmin,
  setAdminUnauthorizedHandler,
  type AuthenticatedAdminSession,
} from '../lib/admin-api'
import type { AdminPermission } from '../server/admin/permissions'

export const Route = createFileRoute('/admin')({
  head: () => ({
    meta: [
      { title: 'Operations & CRM Console | CoVision Infotech' },
      { name: 'robots', content: 'noindex, nofollow, noarchive' },
    ],
  }),
  component: AdminDashboardPage,
})

type AdminTabId =
  | 'overview'
  | 'leads'
  | 'newsletter'
  | 'notifications'
  | 'analytics'
  | 'audit'
  | 'users'

interface NavItem {
  id: AdminTabId
  label: string
  requiredPermission: AdminPermission
  icon: typeof LayoutDashboard
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', requiredPermission: 'dashboard:view', icon: LayoutDashboard },
  { id: 'leads', label: 'Lead CRM', requiredPermission: 'leads:read', icon: Briefcase },
  { id: 'newsletter', label: 'Newsletter', requiredPermission: 'newsletter:read', icon: Mail },
  {
    id: 'notifications',
    label: 'Notifications',
    requiredPermission: 'notifications:read',
    icon: Activity,
  },
  {
    id: 'analytics',
    label: 'Search & Analytics',
    requiredPermission: 'dashboard:view',
    icon: BarChart3,
  },
  { id: 'audit', label: 'Audit Logs', requiredPermission: 'audit:read', icon: FileSearch },
  { id: 'users', label: 'Team & Roles', requiredPermission: 'users:read', icon: Users },
]

function AdminDashboardPage() {
  const [session, setSession] = useState<AuthenticatedAdminSession | null>(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [sessionNotice, setSessionNotice] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<AdminTabId>('overview')
  const [selectedLeadFromOverview, setSelectedLeadFromOverview] = useState<string | null>(null)
  const [signingOut, setSigningOut] = useState(false)

  const checkSession = useCallback(async () => {
    setCheckingSession(true)
    try {
      const current = await fetchAdminSession()
      setSession(current)
      setSessionNotice(null)
    } catch (err) {
      setSession(null)
      if (err instanceof AdminApiError && err.status !== 401) {
        setSessionNotice(err.message)
      }
    } finally {
      setCheckingSession(false)
    }
  }, [])

  useEffect(() => {
    setAdminUnauthorizedHandler(() => {
      setSession(null)
      setSessionNotice('Your operations session expired or was revoked. Please sign in again.')
    })
    const raf = window.requestAnimationFrame(() => {
      void checkSession()
    })
    return () => {
      window.cancelAnimationFrame(raf)
      setAdminUnauthorizedHandler(null)
    }
  }, [checkSession])

  const permissions = new Set(session?.user.permissions ?? [])
  const visibleNavItems = NAV_ITEMS.filter((item) => permissions.has(item.requiredPermission))
  const resolvedActiveTab: AdminTabId = visibleNavItems.some((item) => item.id === activeTab)
    ? activeTab
    : (visibleNavItems[0]?.id ?? 'overview')

  const handleLogout = async () => {
    setSigningOut(true)
    try {
      await logoutAdmin()
    } catch {
      // Clear local client state regardless
    } finally {
      setSession(null)
      setSigningOut(false)
      setActiveTab('overview')
    }
  }

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B132B] flex items-center justify-center p-6">
        <div className="rounded-2xl border border-slate-200 dark:border-[#3A506B] bg-white dark:bg-[#1C2541] px-6 py-5 text-sm font-medium text-[#0A1628] dark:text-slate-200 shadow-sm">
          Verifying CoVision Operations session...
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <AdminLoginView
        sessionNotice={sessionNotice}
        onAuthenticated={(newSession) => {
          setSession(newSession)
          setSessionNotice(null)
          setActiveTab('overview')
        }}
      />
    )
  }

  const currentTabMeta =
    visibleNavItems.find((t) => t.id === resolvedActiveTab) ?? visibleNavItems[0]

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B132B] text-[#0A1628] dark:text-slate-100 flex flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200/90 dark:border-[#3A506B]/85 bg-white/95 dark:bg-[#0B132B]/95 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <a
              href="/"
              className="inline-flex items-center gap-2 shrink-0 text-sm font-bold text-[#0A1628] dark:text-white hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors"
            >
              <span className="inline-flex size-8 items-center justify-center rounded-xl bg-[#0052cb] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B] font-bold text-xs">
                CV
              </span>
              <span className="hidden sm:inline">CoVision Operations</span>
            </a>
            <span className="hidden sm:inline text-slate-300 dark:text-[#3A506B]">/</span>
            <span className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 truncate">
              {currentTabMeta?.label ?? 'Dashboard'}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <a
              href={session.cmsAdminUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open Payload CMS content dashboard in a new tab (separate login)"
              className="hidden md:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#1C2541] text-xs font-semibold text-[#0052cb] dark:text-[#7CD5C7] hover:border-[#0052cb] dark:hover:border-[#7CD5C7]"
            >
              <span>Payload CMS</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>

            <div className="hidden sm:flex items-center gap-2 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#1C2541] px-3 py-1.5 text-xs">
              <ShieldCheck className="size-3.5 text-[#0052cb] dark:text-[#7CD5C7]" aria-hidden="true" />
              <span className="font-semibold text-[#0A1628] dark:text-white">
                {session.user.displayName}
              </span>
              <span className="font-mono text-[0.68rem] text-slate-500 dark:text-slate-300">
                {session.user.roleLabel}
              </span>
            </div>

            <ThemeToggleButton variant="icon" className="size-9" />

            <button
              type="button"
              disabled={signingOut}
              onClick={() => void handleLogout()}
              aria-label="Sign out"
              className="h-9 inline-flex items-center gap-1.5 px-3 rounded-xl border border-slate-200 dark:border-[#3A506B] bg-white dark:bg-[#1C2541] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-rose-300 dark:hover:border-rose-400/60 hover:text-rose-700 dark:hover:text-rose-300 cursor-pointer"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{signingOut ? 'Signing out...' : 'Sign Out'}</span>
            </button>
          </div>
        </div>

        <nav
          aria-label="Operations navigation"
          className="lg:hidden border-t border-slate-200/80 dark:border-[#3A506B]/70 px-4 py-2 flex items-center gap-2 overflow-x-auto"
          role="tablist"
        >
          {visibleNavItems.map((item) => {
            const Icon = item.icon
            const active = resolvedActiveTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(item.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0052cb] text-white dark:bg-[#7CD5C7] dark:text-[#0B132B]'
                    : 'bg-[#F8FAFC] dark:bg-[#1C2541] text-slate-600 dark:text-slate-200 border border-slate-200 dark:border-[#3A506B]'
                }`}
              >
                <Icon className="size-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            )
          })}
          <a
            href={session.cmsAdminUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-[#3A506B] text-[#0052cb] dark:text-[#7CD5C7]"
          >
            <span>CMS Studio</span>
            <ExternalLink className="size-3" aria-hidden="true" />
          </a>
        </nav>
      </header>

      <div className="max-w-[1440px] w-full mx-auto flex-1 px-4 sm:px-6 py-6 flex gap-6">
        <aside className="hidden lg:flex flex-col w-60 shrink-0 gap-2">
          <nav
            aria-label="Operations sections"
            role="tablist"
            className="rounded-2xl border border-slate-200/90 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-2.5 space-y-1 sticky top-22"
          >
            {visibleNavItems.map((item) => {
              const Icon = item.icon
              const active = resolvedActiveTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0052cb] text-white dark:bg-[#7CD5C7] dark:text-[#0B132B]'
                      : 'text-slate-600 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-[#0B132B]/70'
                  }`}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              )
            })}

            <div className="pt-2 mt-2 border-t border-slate-200/80 dark:border-[#3A506B]/70 space-y-1.5 px-1">
              <a
                href={session.cmsAdminUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between px-2.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B132B] border border-slate-200 dark:border-[#3A506B] text-xs font-semibold text-[#0052cb] dark:text-[#7CD5C7] hover:border-[#0052cb] dark:hover:border-[#7CD5C7]"
              >
                <span>Payload CMS Admin</span>
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
              <p className="text-[0.68rem] text-slate-500 dark:text-slate-400 px-1 leading-snug">
                Separate CMS login for website content; CRM operations stay in this console.
              </p>
            </div>
          </nav>
        </aside>

        <section className="flex-1 min-w-0 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0A1628] dark:text-white">
                {currentTabMeta?.label ?? 'Operations Overview'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5">
                Signed in as {session.user.email} ({session.user.roleLabel})
              </p>
            </div>
          </div>

          {resolvedActiveTab === 'overview' && permissions.has('dashboard:view') ? (
            <OverviewSection
              onOpenLead={(leadId) => {
                if (permissions.has('leads:read')) {
                  setSelectedLeadFromOverview(leadId)
                  setActiveTab('leads')
                }
              }}
              onNavigateTab={(tab) => {
                const target = visibleNavItems.find((item) => item.id === tab)
                if (target) setActiveTab(target.id)
              }}
            />
          ) : null}

          {resolvedActiveTab === 'leads' && permissions.has('leads:read') ? (
            <LeadsCrmSection
              canWriteLeads={permissions.has('leads:write')}
              initialSelectedLeadId={selectedLeadFromOverview}
              onClearInitialSelectedLead={() => setSelectedLeadFromOverview(null)}
            />
          ) : null}

          {resolvedActiveTab === 'newsletter' && permissions.has('newsletter:read') ? (
            <NewsletterSection
              canWrite={permissions.has('newsletter:write')}
              canExport={permissions.has('newsletter:export')}
            />
          ) : null}

          {resolvedActiveTab === 'notifications' && permissions.has('notifications:read') ? (
            <NotificationsSection canRetry={permissions.has('notifications:retry')} />
          ) : null}

          {resolvedActiveTab === 'analytics' && permissions.has('dashboard:view') ? (
            <AnalyticsSearchSection />
          ) : null}

          {resolvedActiveTab === 'audit' && permissions.has('audit:read') ? <AuditLogsSection /> : null}

          {resolvedActiveTab === 'users' && permissions.has('users:read') ? (
            <AdminUsersSection
              currentAdminId={session.user.id}
              canManageUsers={permissions.has('users:manage')}
              cmsAdminUrl={session.cmsAdminUrl}
            />
          ) : null}
        </section>
      </div>
    </div>
  )
}
