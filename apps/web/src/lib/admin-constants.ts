import type {
  AdminRole,
  LeadPriority,
  LeadStatus,
  NewsletterStatus,
  OutboxStatus,
} from '../server/db/schema'

export const CLIENT_ADMIN_ROLES: readonly AdminRole[] = [
  'super_admin',
  'admin',
  'sales_manager',
  'marketing_admin',
  'editor',
  'viewer',
] as const

export const CLIENT_CRM_LIFECYCLE_STATUSES: readonly LeadStatus[] = [
  'new',
  'contacted',
  'qualified',
  'proposal_sent',
  'converted',
  'lost',
] as const

export const CLIENT_ALL_LEAD_STATUSES: readonly LeadStatus[] = [
  'new',
  'contacted',
  'qualified',
  'proposal_sent',
  'converted',
  'lost',
  'reviewing',
  'won',
  'archived',
  'spam',
] as const

export const CLIENT_LEAD_PRIORITIES: readonly LeadPriority[] = [
  'low',
  'normal',
  'high',
  'urgent',
] as const

export const CLIENT_NEWSLETTER_STATUSES: readonly NewsletterStatus[] = [
  'pending_verification',
  'active',
  'unsubscribed',
  'bounced',
] as const

export const CLIENT_OUTBOX_STATUSES: readonly OutboxStatus[] = [
  'pending',
  'processing',
  'sent',
  'failed',
  'dead_letter',
] as const
