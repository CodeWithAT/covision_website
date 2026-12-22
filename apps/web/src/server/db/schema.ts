import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'

export const ADMIN_ROLES = [
  'super_admin',
  'admin',
  'sales_manager',
  'marketing_admin',
  'editor',
  'viewer',
] as const
export type AdminRole = (typeof ADMIN_ROLES)[number]

export const LEAD_STATUSES = [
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
export type LeadStatus = (typeof LEAD_STATUSES)[number]

export const LEAD_PRIORITIES = ['low', 'normal', 'high', 'urgent'] as const
export type LeadPriority = (typeof LEAD_PRIORITIES)[number]

export const NEWSLETTER_STATUSES = [
  'pending_verification',
  'active',
  'unsubscribed',
  'bounced',
] as const
export type NewsletterStatus = (typeof NEWSLETTER_STATUSES)[number]

export const OUTBOX_STATUSES = [
  'pending',
  'processing',
  'sent',
  'failed',
  'dead_letter',
] as const
export type OutboxStatus = (typeof OUTBOX_STATUSES)[number]

export const DELIVERY_STATUSES = ['sent', 'failed', 'simulated'] as const
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number]

export const adminUsers = pgTable(
  'admin_users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    email: varchar('email', { length: 320 }).notNull(),
    displayName: varchar('display_name', { length: 160 }).notNull(),
    role: varchar('role', { length: 32 }).notNull().default('viewer'),
    passwordHash: text('password_hash').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('admin_users_email_uidx').on(table.email),
    index('admin_users_role_active_idx').on(table.role, table.isActive),
    check(
      'admin_users_role_chk',
      sql`${table.role} IN ('super_admin', 'admin', 'sales_manager', 'marketing_admin', 'editor', 'viewer')`,
    ),
  ],
)

export const adminSessions = pgTable(
  'admin_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    adminUserId: uuid('admin_user_id')
      .notNull()
      .references(() => adminUsers.id, { onDelete: 'cascade' }),
    tokenHash: varchar('token_hash', { length: 64 }).notNull(),
    ipHash: varchar('ip_hash', { length: 64 }),
    userAgent: varchar('user_agent', { length: 512 }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('admin_sessions_token_hash_uidx').on(table.tokenHash),
    index('admin_sessions_user_expires_idx').on(table.adminUserId, table.expiresAt),
  ],
)

export const leads = pgTable(
  'leads',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    referenceCode: varchar('reference_code', { length: 32 }).notNull(),
    fullName: varchar('full_name', { length: 160 }).notNull(),
    workEmail: varchar('work_email', { length: 320 }).notNull(),
    phone: varchar('phone', { length: 40 }),
    company: varchar('company', { length: 200 }),
    serviceInterest: varchar('service_interest', { length: 160 }),
    budgetRange: varchar('budget_range', { length: 80 }),
    message: text('message').notNull(),
    status: varchar('status', { length: 32 }).notNull().default('new'),
    priority: varchar('priority', { length: 16 }).notNull().default('normal'),
    assignedAdminId: uuid('assigned_admin_id').references(() => adminUsers.id, {
      onDelete: 'set null',
    }),
    followUpAt: timestamp('follow_up_at', { withTimezone: true }),
    sourcePath: varchar('source_path', { length: 512 }).notNull().default('/'),
    referrerUrl: varchar('referrer_url', { length: 1024 }),
    utmSource: varchar('utm_source', { length: 120 }),
    utmMedium: varchar('utm_medium', { length: 120 }),
    utmCampaign: varchar('utm_campaign', { length: 120 }),
    ipHash: varchar('ip_hash', { length: 64 }).notNull(),
    userAgentHash: varchar('user_agent_hash', { length: 64 }),
    consentAccepted: boolean('consent_accepted').notNull().default(false),
    consentRecordedAt: timestamp('consent_recorded_at', { withTimezone: true }),
    idempotencyKey: varchar('idempotency_key', { length: 160 }),
    retentionExpiresAt: timestamp('retention_expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('leads_reference_code_uidx').on(table.referenceCode),
    uniqueIndex('leads_idempotency_key_uidx').on(table.idempotencyKey),
    index('leads_status_created_idx').on(table.status, table.createdAt),
    index('leads_email_created_idx').on(table.workEmail, table.createdAt),
    index('leads_retention_idx').on(table.retentionExpiresAt),
    index('leads_follow_up_idx').on(table.followUpAt),
    index('leads_assigned_idx').on(table.assignedAdminId),
    check(
      'leads_status_chk',
      sql`${table.status} IN ('new', 'contacted', 'qualified', 'proposal_sent', 'converted', 'lost', 'reviewing', 'won', 'archived', 'spam')`,
    ),
    check('leads_priority_chk', sql`${table.priority} IN ('low', 'normal', 'high', 'urgent')`),
  ],
)

export const leadStatusHistory = pgTable(
  'lead_status_history',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    leadId: uuid('lead_id')
      .notNull()
      .references(() => leads.id, { onDelete: 'cascade' }),
    previousStatus: varchar('previous_status', { length: 32 }),
    newStatus: varchar('new_status', { length: 32 }).notNull(),
    changedByAdminId: uuid('changed_by_admin_id').references(() => adminUsers.id, {
      onDelete: 'set null',
    }),
    note: text('note'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('lead_status_history_lead_created_idx').on(table.leadId, table.createdAt),
    check(
      'lead_status_history_new_status_chk',
      sql`${table.newStatus} IN ('new', 'contacted', 'qualified', 'proposal_sent', 'converted', 'lost', 'reviewing', 'won', 'archived', 'spam')`,
    ),
  ],
)

export const leadNotes = pgTable(
  'lead_notes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    leadId: uuid('lead_id')
      .notNull()
      .references(() => leads.id, { onDelete: 'cascade' }),
    authorAdminId: uuid('author_admin_id').references(() => adminUsers.id, {
      onDelete: 'set null',
    }),
    note: text('note').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('lead_notes_lead_created_idx').on(table.leadId, table.createdAt)],
)

export const newsletterSubscriptions = pgTable(
  'newsletter_subscriptions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    email: varchar('email', { length: 320 }).notNull(),
    fullName: varchar('full_name', { length: 160 }),
    status: varchar('status', { length: 32 }).notNull().default('pending_verification'),
    sourcePath: varchar('source_path', { length: 512 }).notNull().default('/'),
    topics: jsonb('topics').$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    confirmationTokenHash: varchar('confirmation_token_hash', { length: 64 }),
    unsubscribeTokenHash: varchar('unsubscribe_token_hash', { length: 64 }),
    consentAccepted: boolean('consent_accepted').notNull().default(false),
    consentIpHash: varchar('consent_ip_hash', { length: 64 }).notNull(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    unsubscribedAt: timestamp('unsubscribed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('newsletter_email_uidx').on(table.email),
    uniqueIndex('newsletter_confirm_token_uidx').on(table.confirmationTokenHash),
    uniqueIndex('newsletter_unsub_token_uidx').on(table.unsubscribeTokenHash),
    index('newsletter_status_created_idx').on(table.status, table.createdAt),
    check(
      'newsletter_status_chk',
      sql`${table.status} IN ('pending_verification', 'active', 'unsubscribed', 'bounced')`,
    ),
  ],
)

export const notificationOutbox = pgTable(
  'notification_outbox',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    eventType: varchar('event_type', { length: 80 }).notNull(),
    aggregateType: varchar('aggregate_type', { length: 64 }).notNull(),
    aggregateId: uuid('aggregate_id').notNull(),
    recipientEmail: varchar('recipient_email', { length: 320 }).notNull(),
    templateKey: varchar('template_key', { length: 80 }).notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    status: varchar('status', { length: 24 }).notNull().default('pending'),
    attemptCount: integer('attempt_count').notNull().default(0),
    maxAttempts: integer('max_attempts').notNull().default(5),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).defaultNow().notNull(),
    lastError: text('last_error'),
    correlationId: varchar('correlation_id', { length: 64 }),
    processedAt: timestamp('processed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('notification_outbox_poll_idx').on(table.status, table.nextAttemptAt),
    index('notification_outbox_processing_idx').on(table.status, table.updatedAt),
    index('notification_outbox_aggregate_idx').on(table.aggregateType, table.aggregateId),
    check(
      'notification_outbox_status_chk',
      sql`${table.status} IN ('pending', 'processing', 'sent', 'failed', 'dead_letter')`,
    ),
    check('notification_outbox_attempts_chk', sql`${table.attemptCount} >= 0 AND ${table.maxAttempts} > 0`),
  ],
)

export const notificationLogs = pgTable(
  'notification_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    outboxId: uuid('outbox_id').references(() => notificationOutbox.id, { onDelete: 'set null' }),
    channel: varchar('channel', { length: 24 }).notNull().default('email'),
    provider: varchar('provider', { length: 64 }).notNull(),
    recipientEmail: varchar('recipient_email', { length: 320 }).notNull(),
    subject: varchar('subject', { length: 240 }).notNull(),
    attemptNumber: integer('attempt_number').notNull().default(1),
    deliveryStatus: varchar('delivery_status', { length: 24 }).notNull(),
    providerMessageId: varchar('provider_message_id', { length: 160 }),
    errorMessage: text('error_message'),
    correlationId: varchar('correlation_id', { length: 64 }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('notification_logs_outbox_idx').on(table.outboxId, table.createdAt),
    index('notification_logs_status_idx').on(table.deliveryStatus, table.createdAt),
    check('notification_logs_channel_chk', sql`${table.channel} IN ('email', 'webhook')`),
    check(
      'notification_logs_delivery_status_chk',
      sql`${table.deliveryStatus} IN ('sent', 'failed', 'simulated')`,
    ),
  ],
)

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    actorType: varchar('actor_type', { length: 32 }).notNull(),
    actorId: varchar('actor_id', { length: 128 }),
    action: varchar('action', { length: 100 }).notNull(),
    resourceType: varchar('resource_type', { length: 64 }).notNull(),
    resourceId: varchar('resource_id', { length: 128 }),
    correlationId: varchar('correlation_id', { length: 64 }),
    ipHash: varchar('ip_hash', { length: 64 }),
    metadata: jsonb('metadata')
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('audit_logs_action_created_idx').on(table.action, table.createdAt),
    index('audit_logs_resource_idx').on(table.resourceType, table.resourceId),
    index('audit_logs_corr_idx').on(table.correlationId),
  ],
)

export const idempotencyRecords = pgTable(
  'idempotency_records',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    scope: varchar('scope', { length: 64 }).notNull(),
    idempotencyKey: varchar('idempotency_key', { length: 160 }).notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    responseStatus: integer('response_status'),
    responseBody: jsonb('response_body').$type<Record<string, unknown>>(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('idempotency_scope_key_uidx').on(table.scope, table.idempotencyKey),
    index('idempotency_expires_idx').on(table.expiresAt),
  ],
)

export const rateLimitBuckets = pgTable(
  'rate_limit_buckets',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bucketKey: varchar('bucket_key', { length: 180 }).notNull(),
    windowStart: timestamp('window_start', { withTimezone: true }).notNull(),
    windowEnd: timestamp('window_end', { withTimezone: true }).notNull(),
    requestCount: integer('request_count').notNull().default(1),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('rate_limit_bucket_window_uidx').on(table.bucketKey, table.windowStart),
    index('rate_limit_window_end_idx').on(table.windowEnd),
    check('rate_limit_count_chk', sql`${table.requestCount} >= 1`),
  ],
)

export const workerHeartbeats = pgTable(
  'worker_heartbeats',
  {
    workerId: varchar('worker_id', { length: 120 }).primaryKey(),
    hostname: varchar('hostname', { length: 160 }).notNull(),
    pid: integer('pid').notNull(),
    status: varchar('status', { length: 24 }).notNull().default('running'),
    providerMode: varchar('provider_mode', { length: 48 }).notNull(),
    pollIntervalMs: integer('poll_interval_ms').notNull(),
    batchSize: integer('batch_size').notNull(),
    lastPollAt: timestamp('last_poll_at', { withTimezone: true }),
    lastSuccessAt: timestamp('last_success_at', { withTimezone: true }),
    batchesProcessed: integer('batches_processed').notNull().default(0),
    claimedTotal: integer('claimed_total').notNull().default(0),
    sentTotal: integer('sent_total').notNull().default(0),
    retriedTotal: integer('retried_total').notNull().default(0),
    deadLetteredTotal: integer('dead_lettered_total').notNull().default(0),
    consecutiveErrors: integer('consecutive_errors').notNull().default(0),
    lastError: text('last_error'),
    startedAt: timestamp('started_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('worker_heartbeats_updated_idx').on(table.updatedAt),
    check('worker_heartbeats_status_chk', sql`${table.status} IN ('running', 'degraded', 'stopped')`),
  ],
)

export const analyticsEvents = pgTable(
  'analytics_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    eventName: varchar('event_name', { length: 64 }).notNull(),
    pagePath: varchar('page_path', { length: 160 }).notNull().default('/'),
    intent: varchar('intent', { length: 48 }),
    productSlug: varchar('product_slug', { length: 96 }),
    serviceSlug: varchar('service_slug', { length: 96 }),
    category: varchar('category', { length: 64 }),
    metricName: varchar('metric_name', { length: 16 }),
    metricValue: doublePrecision('metric_value'),
    metricRating: varchar('metric_rating', { length: 24 }),
    ctaLocation: varchar('cta_location', { length: 80 }),
    replayed: boolean('replayed').default(false).notNull(),
    dedupeKey: varchar('dedupe_key', { length: 120 }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('analytics_events_name_created_idx').on(table.eventName, table.createdAt),
    index('analytics_events_path_created_idx').on(table.pagePath, table.createdAt),
    uniqueIndex('analytics_events_name_dedupe_uidx')
      .on(table.eventName, table.dedupeKey)
      .where(sql`${table.dedupeKey} IS NOT NULL`),
  ],
)

export type AdminUser = typeof adminUsers.$inferSelect
export type NewAdminUser = typeof adminUsers.$inferInsert
export type AdminSession = typeof adminSessions.$inferSelect
export type LeadRecord = typeof leads.$inferSelect
export type NewLeadRecord = typeof leads.$inferInsert
export type LeadStatusHistoryRecord = typeof leadStatusHistory.$inferSelect
export type LeadNoteRecord = typeof leadNotes.$inferSelect
export type NewLeadNoteRecord = typeof leadNotes.$inferInsert
export type NewsletterSubscriptionRecord = typeof newsletterSubscriptions.$inferSelect
export type WorkerHeartbeatRecord = typeof workerHeartbeats.$inferSelect
export type NotificationOutboxRecord = typeof notificationOutbox.$inferSelect
export type NotificationLogRecord = typeof notificationLogs.$inferSelect
export type AuditLogRecord = typeof auditLogs.$inferSelect
export type IdempotencyRecord = typeof idempotencyRecords.$inferSelect
export type RateLimitBucketRecord = typeof rateLimitBuckets.$inferSelect
export type AnalyticsEventRecord = typeof analyticsEvents.$inferSelect
export type NewAnalyticsEventRecord = typeof analyticsEvents.$inferInsert
