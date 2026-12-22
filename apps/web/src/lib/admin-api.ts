import type { AdminPermission } from '../server/admin/permissions'
import type { AnalyticsAndSearchReport } from '../server/admin/analytics-service'
import type { AuditLogEntryView } from '../server/admin/audit-service'
import type { DashboardOverviewData } from '../server/admin/dashboard-service'
import type {
  LeadDetailView,
  LeadListItemView,
  LeadSortField,
} from '../server/admin/leads-crm-service'
import type {
  NewsletterSubscriberDetailView,
  NewsletterSubscriberView,
} from '../server/admin/newsletter-admin-service'
import type {
  DeliveryVerificationState,
  NotificationAdminItem,
  TransportRuntimeStatus,
  WorkerHeartbeatSummary,
} from '../server/admin/notifications-admin-service'
import type { SmtpVerificationResult } from '../server/notifications/mailer'
import type {
  PublicAdminAssignee,
  SafeAdminUserSummary,
} from '../server/admin/user-service'
import type { AdminRole } from '../server/db/schema'

export interface AuthenticatedAdminSession {
  user: {
    id: string
    email: string
    displayName: string
    role: AdminRole
    roleLabel: string
    permissions: AdminPermission[]
  }
  cmsAdminUrl: string
}

export class AdminApiError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'AdminApiError'
    this.status = status
    this.code = code
  }
}

let unauthorizedHandler: (() => void) | null = null

export function setAdminUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler
}

function buildQuery(params: Record<string, string | number | undefined | null>): string {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      qs.set(k, String(v))
    }
  }
  const encoded = qs.toString()
  return encoded ? `?${encoded}` : ''
}

async function adminRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('x-covision-csrf', '1')
  if (init.body && !headers.has('content-type')) {
    headers.set('content-type', 'application/json')
  }

  const response = await fetch(path, {
    ...init,
    credentials: 'same-origin',
    headers,
  })

  let body: Record<string, unknown> | null = null
  try {
    body = (await response.json()) as Record<string, unknown>
  } catch {
    body = null
  }

  if (!response.ok) {
    const errObj =
      body && typeof body.error === 'object' && body.error !== null
        ? (body.error as { code?: string; message?: string })
        : null
    const code = errObj?.code ?? `HTTP_${response.status}`
    const message = errObj?.message ?? response.statusText ?? 'Request failed.'
    if (response.status === 401 && !path.includes('/auth/login')) {
      unauthorizedHandler?.()
    }
    throw new AdminApiError(response.status, code, message)
  }

  return (body ?? {}) as T
}

export async function fetchAdminSession(): Promise<AuthenticatedAdminSession> {
  const res = await adminRequest<{
    user: AuthenticatedAdminSession['user']
    cmsAdminUrl: string
  }>('/api/admin/auth/me')
  return { user: res.user, cmsAdminUrl: res.cmsAdminUrl }
}

export async function loginAdmin(payload: {
  email: string
  password: string
}): Promise<AuthenticatedAdminSession> {
  const res = await adminRequest<{
    user: AuthenticatedAdminSession['user']
    cmsAdminUrl: string
  }>('/api/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return { user: res.user, cmsAdminUrl: res.cmsAdminUrl }
}

export async function logoutAdmin(): Promise<void> {
  await adminRequest('/api/admin/auth/logout', { method: 'POST' })
}

export async function fetchAdminOverview(filters: {
  from?: string
  to?: string
}): Promise<DashboardOverviewData> {
  const res = await adminRequest<{ overview: DashboardOverviewData }>(
    `/api/admin/overview${buildQuery(filters)}`,
  )
  return res.overview
}

export interface LeadsQueryResult {
  items: LeadListItemView[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  statusCounts: Record<string, number>
  assignableAdmins: PublicAdminAssignee[]
}

export async function fetchAdminLeads(params: {
  search?: string
  status?: string
  priority?: string
  assignedAdminId?: string
  followUp?: 'all' | 'scheduled' | 'overdue'
  from?: string
  to?: string
  sortBy?: LeadSortField
  sortDir?: 'asc' | 'desc'
  page?: number
  pageSize?: number
}): Promise<LeadsQueryResult> {
  return adminRequest<LeadsQueryResult>(`/api/admin/leads${buildQuery(params)}`)
}

export async function fetchAdminLeadDetail(id: string): Promise<LeadDetailView> {
  const res = await adminRequest<{ lead: LeadDetailView }>(
    `/api/admin/leads/${encodeURIComponent(id)}`,
  )
  return res.lead
}

export async function updateAdminLead(
  id: string,
  payload: {
    status?: string
    priority?: string
    assignedAdminId?: string | null
    followUpAt?: string | null
    statusNote?: string
  },
): Promise<LeadDetailView> {
  const res = await adminRequest<{ lead: LeadDetailView }>(
    `/api/admin/leads/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  )
  return res.lead
}

export async function addAdminLeadNote(
  id: string,
  note: string,
): Promise<LeadDetailView['notes'][number]> {
  const res = await adminRequest<{ note: LeadDetailView['notes'][number] }>(
    `/api/admin/leads/${encodeURIComponent(id)}/notes`,
    {
      method: 'POST',
      body: JSON.stringify({ note }),
    },
  )
  return res.note
}

export interface NewsletterQueryResult {
  items: NewsletterSubscriberView[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  counts: {
    total: number
    active: number
    pending_verification: number
    unsubscribed: number
    bounced: number
  }
}

export async function fetchAdminNewsletter(params: {
  search?: string
  status?: string
  confirmed?: 'all' | 'confirmed' | 'unconfirmed'
  from?: string
  to?: string
  sortDir?: 'asc' | 'desc'
  page?: number
  pageSize?: number
}): Promise<NewsletterQueryResult> {
  return adminRequest<NewsletterQueryResult>(`/api/admin/newsletter${buildQuery(params)}`)
}

export async function fetchAdminNewsletterDetail(
  id: string,
): Promise<NewsletterSubscriberDetailView> {
  const res = await adminRequest<{ subscriber: NewsletterSubscriberDetailView }>(
    `/api/admin/newsletter/${encodeURIComponent(id)}`,
  )
  return res.subscriber
}

export async function updateAdminNewsletterSubscriber(
  id: string,
  action: 'unsubscribe' | 'mark_bounced',
): Promise<NewsletterSubscriberView> {
  const res = await adminRequest<{ subscriber: NewsletterSubscriberView }>(
    `/api/admin/newsletter/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ action }),
    },
  )
  return res.subscriber
}

export function buildNewsletterExportUrl(params: {
  search?: string
  status?: string
  confirmed?: 'all' | 'confirmed' | 'unconfirmed'
  from?: string
  to?: string
}): string {
  return `/api/admin/newsletter/export${buildQuery(params)}`
}

export interface NotificationsQueryResult {
  items: NotificationAdminItem[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  summary: {
    total: number
    pending: number
    processing: number
    sentOutbox: number
    failed: number
    deadLetter: number
    verifiedDeliveredLogs: number
    simulatedLogs: number
    failedLogs: number
  }
  transport: TransportRuntimeStatus
  workers: WorkerHeartbeatSummary[]
}

export async function fetchAdminNotifications(params: {
  status?: string
  verificationState?: DeliveryVerificationState | 'all'
  search?: string
  from?: string
  to?: string
  page?: number
  pageSize?: number
}): Promise<NotificationsQueryResult> {
  return adminRequest<NotificationsQueryResult>(`/api/admin/notifications${buildQuery(params)}`)
}

export async function retryAdminNotification(outboxId: string): Promise<{
  verifiedDelivered: boolean
  outcome: DeliveryVerificationState
  attemptCount: number
  lastError: string | null
  message: string
}> {
  return adminRequest('/api/admin/notifications/retry', {
    method: 'POST',
    body: JSON.stringify({ outboxId }),
  })
}

export async function flushAdminOutbox(limit = 25): Promise<{
  summary: { claimed: number; sent: number; retried: number; deadLettered: number }
  verifiedLiveTransport: boolean
  transport: TransportRuntimeStatus
}> {
  return adminRequest('/api/admin/outbox', {
    method: 'POST',
    body: JSON.stringify({ limit }),
  })
}

export async function verifyAdminSmtp(): Promise<SmtpVerificationResult> {
  const res = await adminRequest<{ verification: SmtpVerificationResult }>(
    '/api/admin/notifications/verify-smtp',
    { method: 'POST' },
  )
  return res.verification
}

export interface AuditLogsQueryResult {
  items: AuditLogEntryView[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  distinctActions: string[]
  distinctResourceTypes: string[]
}

export async function fetchAdminAuditLogs(params: {
  action?: string
  resourceType?: string
  actorType?: string
  search?: string
  from?: string
  to?: string
  page?: number
  pageSize?: number
}): Promise<AuditLogsQueryResult> {
  return adminRequest<AuditLogsQueryResult>(`/api/admin/audit-logs${buildQuery(params)}`)
}

export async function fetchAdminUsers(): Promise<{
  users: SafeAdminUserSummary[]
  roleLabels: Record<AdminRole, string>
}> {
  return adminRequest('/api/admin/users')
}

export async function createAdminUser(payload: {
  email: string
  displayName: string
  role: AdminRole
  password: string
}): Promise<SafeAdminUserSummary> {
  const res = await adminRequest<{ user: SafeAdminUserSummary }>('/api/admin/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return res.user
}

export async function updateAdminUser(payload: {
  adminUserId: string
  displayName?: string
  role?: AdminRole
  isActive?: boolean
  password?: string
}): Promise<SafeAdminUserSummary> {
  const res = await adminRequest<{ user: SafeAdminUserSummary }>('/api/admin/users', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
  return res.user
}

export async function fetchAdminAnalyticsReport(filters: {
  from?: string
  to?: string
}): Promise<AnalyticsAndSearchReport> {
  const res = await adminRequest<{ report: AnalyticsAndSearchReport }>(
    `/api/admin/analytics${buildQuery(filters)}`,
  )
  return res.report
}
