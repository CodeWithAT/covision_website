import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import * as schema from '../src/server/db/schema'
import {
  auditLogs,
  idempotencyRecords,
  leads,
  leadStatusHistory,
  newsletterSubscriptions,
  notificationLogs,
  notificationOutbox,
} from '../src/server/db/schema'
import { migrateUp, rollbackLastMigration } from '../src/server/db/migrate'
import {
  hashIpAddress,
  hashPassword,
  verifyPassword,
} from '../src/server/db/security-helpers'
import { PostgresPreviewReplayStore } from '../src/server/db/preview-store'
import {
  authenticateAdminUser,
  revokeAdminSession,
  validateAdminSessionFromRequest,
} from '../src/server/admin/auth-service'
import {
  LeadSubmissionSchema,
  listLeads,
  submitLeadWithOutbox,
  updateLeadStatus,
} from '../src/server/leads/service'
import {
  confirmNewsletterSubscription,
  subscribeNewsletter,
  unsubscribeNewsletterSubscription,
} from '../src/server/newsletter/service'
import type { MailTransport } from '../src/server/notifications/mailer'
import {
  computeNextRetryDate,
  processNotificationOutboxBatch,
} from '../src/server/notifications/outbox-worker'

const EXPECTED_TABLES = [
  'admin_sessions',
  'admin_users',
  'analytics_events',
  'audit_logs',
  'idempotency_records',
  'lead_notes',
  'lead_status_history',
  'leads',
  'newsletter_subscriptions',
  'notification_logs',
  'notification_outbox',
  'rate_limit_buckets',
  'worker_heartbeats',
] as const

describe('Phase 3B Unit Tests: Security Helpers, Schemas & Backoff', () => {
  it('hashes IPs cleanly without exposing raw address and hashes/verifies scrypt passwords', () => {
    const rawIp = '198.51.100.77'
    const digestA = hashIpAddress(rawIp)
    const digestB = hashIpAddress(rawIp)
    const digestOther = hashIpAddress('203.0.113.10')

    expect(digestA).toMatch(/^[a-f0-9]{64}$/)
    expect(digestA).toBe(digestB)
    expect(digestA).not.toBe(digestOther)
    expect(digestA).not.toContain('198.51')

    const pwHash = hashPassword('CoVisionStrongPass!2026')
    expect(pwHash.startsWith('scrypt$')).toBe(true)
    expect(verifyPassword('CoVisionStrongPass!2026', pwHash)).toBe(true)
    expect(verifyPassword('WrongPassword', pwHash)).toBe(false)
    expect(verifyPassword('CoVisionStrongPass!2026', 'malformed')).toBe(false)
  })

  it('enforces exponential outbox retry delays capped at 3600s and strict consent validation', () => {
    const t0 = 1_700_000_000_000
    expect(computeNextRetryDate(1, t0).getTime() - t0).toBe(15_000)
    expect(computeNextRetryDate(2, t0).getTime() - t0).toBe(30_000)
    expect(computeNextRetryDate(3, t0).getTime() - t0).toBe(60_000)
    expect(computeNextRetryDate(15, t0).getTime() - t0).toBe(3_600_000)

    const badLead = LeadSubmissionSchema.safeParse({
      fullName: 'A',
      workEmail: 'not-an-email',
      message: 'short',
      consentAccepted: false,
    })
    expect(badLead.success).toBe(false)
  })
})

const testDbUrl = process.env.TEST_DATABASE_URL

describe.runIf(Boolean(testDbUrl))(
  'Phase 3B PostgreSQL Integration Tests: Migrations, Rollback, Outbox & Persistence',
  () => {
    const TEST_DB_NAME = 'covision_app_phase3b_test'
    let adminPool: Pool
    let testPool: Pool
    let testDb: ReturnType<typeof drizzle<typeof schema>>
    let isolatedConnectionString: string

    beforeAll(async () => {
      const baseUrl = new URL(testDbUrl!)
      adminPool = new Pool({ connectionString: baseUrl.toString(), max: 2 })
      await adminPool.query(`DROP DATABASE IF EXISTS "${TEST_DB_NAME}" WITH (FORCE)`)
      await adminPool.query(`CREATE DATABASE "${TEST_DB_NAME}"`)

      baseUrl.pathname = `/${TEST_DB_NAME}`
      isolatedConnectionString = baseUrl.toString()
      testPool = new Pool({ connectionString: isolatedConnectionString, max: 5 })
      testDb = drizzle(testPool, { schema })
    }, 30_000)

    afterAll(async () => {
      await testPool?.end()
      if (adminPool) {
        await adminPool.query(`DROP DATABASE IF EXISTS "${TEST_DB_NAME}" WITH (FORCE)`)
        await adminPool.end()
      }
    }, 30_000)

    async function listPublicTables(): Promise<string[]> {
      const res = await testPool.query<{ table_name: string }>(
        `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name`,
      )
      return res.rows.map((r) => r.table_name)
    }

    it('runs migration up, reversible rollback, and clean idempotent re-application for all 13 tables', async () => {
      const firstUp = await migrateUp({ connectionString: isolatedConnectionString })
      expect(firstUp.appliedCount).toBe(4)
      expect(await listPublicTables()).toEqual([...EXPECTED_TABLES])

      const rolledBackAnalytics = await rollbackLastMigration({ connectionString: isolatedConnectionString })
      expect(rolledBackAnalytics.rolledBackTag).toBe('0003_phase7_analytics_events')
      expect(await listPublicTables()).not.toContain('analytics_events')

      const rolledBackWorker = await rollbackLastMigration({ connectionString: isolatedConnectionString })
      expect(rolledBackWorker.rolledBackTag).toBe('0002_phase6_1_worker_and_grants')
      expect(await listPublicTables()).not.toContain('worker_heartbeats')

      const rolledBackPhase6 = await rollbackLastMigration({ connectionString: isolatedConnectionString })
      expect(rolledBackPhase6.rolledBackTag).toBe('0001_phase6_crm_operations')
      expect(await listPublicTables()).not.toContain('lead_notes')

      const rolledBackInitial = await rollbackLastMigration({ connectionString: isolatedConnectionString })
      expect(rolledBackInitial.rolledBackTag).toBe('0000_initial_covision_app_schema')
      expect(await listPublicTables()).toEqual([])

      const secondUp = await migrateUp({ connectionString: isolatedConnectionString })
      expect(secondUp.appliedCount).toBe(4)
      expect(await listPublicTables()).toEqual([...EXPECTED_TABLES])
    }, 30_000)

    it('persists lead + status history + outbox + audit atomically with idempotency, IP hashing, and rate limiting', async () => {
      const rawIp = '203.0.113.88'
      const firstSubmit = await submitLeadWithOutbox(
        {
          fullName: 'Ananya Verma',
          workEmail: 'ananya.verma@enterprise.example',
          phone: '+91-9876543210',
          company: 'Meridian Logistics',
          serviceInterest: 'Custom Cloud Platform',
          budgetRange: '$50k-$100k',
          message: 'Looking to architect a multi-tenant web & ERP platform cleanly.',
          sourcePath: '/contact',
          consentAccepted: true,
        },
        {
          rawIp,
          idempotencyKey: 'lead-idem-key-001',
          correlationId: 'corr-lead-001',
          rateLimitMax: 2,
          db: testDb,
        },
      )

      expect(firstSubmit.ok).toBe(true)
      if (!firstSubmit.ok) return
      expect(firstSubmit.status).toBe(201)
      expect(firstSubmit.replayed).toBe(false)

      // Replay with identical payload + same idempotency key (also verifies rate limit didn't corrupt idempotency state)
      const replaySubmit = await submitLeadWithOutbox(
        {
          fullName: 'Ananya Verma',
          workEmail: 'ANANYA.VERMA@enterprise.example',
          phone: '+91-9876543210',
          company: 'Meridian Logistics',
          serviceInterest: 'Custom Cloud Platform',
          budgetRange: '$50k-$100k',
          message: 'Looking to architect a multi-tenant web & ERP platform cleanly.',
          sourcePath: '/contact',
          consentAccepted: true,
        },
        {
          rawIp: '203.0.113.89',
          idempotencyKey: 'lead-idem-key-001',
          correlationId: 'corr-lead-001-retry',
          db: testDb,
        },
      )
      expect(replaySubmit).toMatchObject({
        ok: true,
        replayed: true,
        status: 200,
        lead: { id: firstSubmit.lead.id, referenceCode: firstSubmit.lead.referenceCode },
      })

      // Same idempotency key with tampered payload -> 409 conflict
      const conflictSubmit = await submitLeadWithOutbox(
        {
          fullName: 'Different Name',
          workEmail: 'ananya.verma@enterprise.example',
          message: 'Tampered payload sharing same idempotency key.',
          sourcePath: '/contact',
          consentAccepted: true,
        },
        {
          rawIp: '203.0.113.89',
          idempotencyKey: 'lead-idem-key-001',
          db: testDb,
        },
      )
      expect(conflictSubmit).toMatchObject({ ok: false, status: 409 })

      // Verify all relational records exist in one atomic commit & IP is hashed
      const [leadRow] = await testDb
        .select()
        .from(leads)
        .where(eq(leads.id, firstSubmit.lead.id))
      expect(leadRow.ipHash).toMatch(/^[a-f0-9]{64}$/)
      expect(leadRow.ipHash).not.toContain('203.0.113')

      const historyRows = await testDb
        .select()
        .from(leadStatusHistory)
        .where(eq(leadStatusHistory.leadId, firstSubmit.lead.id))
      expect(historyRows).toHaveLength(1)
      expect(historyRows[0]?.newStatus).toBe('new')

      const outboxRows = await testDb
        .select()
        .from(notificationOutbox)
        .where(eq(notificationOutbox.aggregateId, firstSubmit.lead.id))
      expect(outboxRows).toHaveLength(1)
      expect(outboxRows[0]?.status).toBe('pending')

      const auditRows = await testDb
        .select()
        .from(auditLogs)
        .where(eq(auditLogs.resourceId, firstSubmit.lead.id))
      expect(auditRows.some((a) => a.action === 'lead.submitted')).toBe(true)

      // Burst rate limit enforcement from same IP
      const burstSecond = await submitLeadWithOutbox(
        {
          fullName: 'Second Caller',
          workEmail: 'second@enterprise.example',
          message: 'Second lead enquiry within the allowed threshold.',
          sourcePath: '/contact',
          consentAccepted: true,
        },
        { rawIp, rateLimitMax: 2, db: testDb },
      )
      expect(burstSecond.ok).toBe(true)

      const burstBlocked = await submitLeadWithOutbox(
        {
          fullName: 'Third Caller Blocked',
          workEmail: 'third@enterprise.example',
          message: 'Third lead enquiry exceeding rate limit threshold.',
          sourcePath: '/contact',
          consentAccepted: true,
        },
        { rawIp, rateLimitMax: 2, db: testDb },
      )
      expect(burstBlocked).toMatchObject({ ok: false, status: 429 })
    })

    it('handles notification outbox delivery failures, exponential backoff retries, dead-lettering, and recovery', async () => {
      const failingTransport: MailTransport = {
        name: 'failing-test-smtp',
        async sendMail() {
          throw new Error('SMTP connection timeout simulated')
        },
      }

      // Reduce max_attempts on queued jobs for deterministic failure -> dead_letter test
      const [dlqJob] = await testDb
        .insert(notificationOutbox)
        .values({
          eventType: 'lead.created',
          aggregateType: 'lead',
          aggregateId: '00000000-0000-0000-0000-000000000999',
          recipientEmail: 'ops@covisioninfotech.local',
          templateKey: 'lead_internal_alert',
          payload: { referenceCode: 'COV-TEST-DLQ' },
          status: 'pending',
          maxAttempts: 2,
          nextAttemptAt: new Date(Date.now() - 1000),
          correlationId: 'corr-dlq-test',
        })
        .returning()

      // Clear any earlier unrelated jobs so assertions isolate this flow
      await testDb
        .update(notificationOutbox)
        .set({ status: 'sent' })
        .where(eq(notificationOutbox.status, 'pending'))

      await testDb
        .update(notificationOutbox)
        .set({ status: 'pending', attemptCount: 0 })
        .where(eq(notificationOutbox.id, dlqJob.id))

      const fail1 = await processNotificationOutboxBatch({
        transport: failingTransport,
        db: testDb,
        correlationId: 'corr-dlq-1',
      })
      expect(fail1.retried).toBe(1)

      const [afterFail1] = await testDb
        .select()
        .from(notificationOutbox)
        .where(eq(notificationOutbox.id, dlqJob.id))
      expect(afterFail1.status).toBe('failed')
      expect(afterFail1.attemptCount).toBe(1)
      expect(afterFail1.nextAttemptAt.getTime()).toBeGreaterThan(Date.now())

      // Make due immediately and fail second attempt -> dead_letter
      await testDb
        .update(notificationOutbox)
        .set({ nextAttemptAt: new Date(Date.now() - 1000) })
        .where(eq(notificationOutbox.id, dlqJob.id))

      const fail2 = await processNotificationOutboxBatch({
        transport: failingTransport,
        db: testDb,
        correlationId: 'corr-dlq-2',
      })
      expect(fail2.deadLettered).toBe(1)

      const [afterFail2] = await testDb
        .select()
        .from(notificationOutbox)
        .where(eq(notificationOutbox.id, dlqJob.id))
      expect(afterFail2.status).toBe('dead_letter')
      expect(afterFail2.attemptCount).toBe(2)

      // Queue fresh job and deliver via healthy transport
      const [okJob] = await testDb
        .insert(notificationOutbox)
        .values({
          eventType: 'lead.created',
          aggregateType: 'lead',
          aggregateId: '00000000-0000-0000-0000-000000000888',
          recipientEmail: 'sales@covisioninfotech.local',
          templateKey: 'lead_internal_alert',
          payload: { referenceCode: 'COV-TEST-OK', fullName: 'Healthy Lead' },
          status: 'pending',
          nextAttemptAt: new Date(Date.now() - 1000),
        })
        .returning()

      const okRun = await processNotificationOutboxBatch({ db: testDb })
      expect(okRun.sent).toBe(1)

      const [afterOk] = await testDb
        .select()
        .from(notificationOutbox)
        .where(eq(notificationOutbox.id, okJob.id))
      expect(afterOk.status).toBe('sent')

      const logs = await testDb
        .select()
        .from(notificationLogs)
        .where(eq(notificationLogs.outboxId, dlqJob.id))
      expect(logs).toHaveLength(2)
      expect(logs.every((l) => l.deliveryStatus === 'failed')).toBe(true)
    })

    it('handles newsletter double opt-in, admin sessions, lead workflow updates, and Postgres preview replay store', async () => {
      // Newsletter lifecycle
      const sub = await subscribeNewsletter(
        {
          email: 'reader@clientcorp.example',
          fullName: 'Rohan Mehta',
          sourcePath: '/blog',
          topics: ['engineering', 'ai'],
          consentAccepted: true,
        },
        { rawIp: '198.51.100.12', db: testDb },
      )
      expect(sub.ok).toBe(true)
      if (!sub.ok) return

      const confirmed = await confirmNewsletterSubscription(sub.confirmationToken, { db: testDb })
      expect(confirmed).toBe(true)
      const [subRowAfterConfirm] = await testDb
        .select()
        .from(newsletterSubscriptions)
        .where(eq(newsletterSubscriptions.id, sub.id))
      expect(subRowAfterConfirm.status).toBe('active')
      expect(subRowAfterConfirm.confirmationTokenHash).toBeNull()

      const unsubOk = await unsubscribeNewsletterSubscription(sub.unsubscribeToken, { db: testDb })
      expect(unsubOk).toBe(true)

      // Admin user, session auth, lead update
      const [adminUser] = await testDb
        .insert(schema.adminUsers)
        .values({
          email: 'sales.lead@covisioninfotech.local',
          displayName: 'Sales Manager',
          role: 'sales_manager',
          passwordHash: hashPassword('ManagerPass!2026'),
          isActive: true,
        })
        .returning()

      const authRes = await authenticateAdminUser({
        email: 'sales.lead@covisioninfotech.local',
        password: 'ManagerPass!2026',
        rawIp: '198.51.100.55',
        userAgent: 'Vitest-Suite',
        db: testDb,
      })
      expect(authRes.ok).toBe(true)
      if (!authRes.ok) return

      const req = new Request('http://localhost/api/admin/leads', {
        headers: { Authorization: `Bearer ${authRes.token}` },
      })
      const sessionCtx = await validateAdminSessionFromRequest(req, { db: testDb })
      expect(sessionCtx?.user.id).toBe(adminUser.id)
      expect(sessionCtx?.user.role).toBe('sales_manager')

      const allLeads = await listLeads({ db: testDb })
      expect(allLeads.length).toBeGreaterThanOrEqual(1)
      const targetLead = allLeads[0]!
      const updatedLead = await updateLeadStatus({
        leadId: targetLead.id,
        newStatus: 'qualified',
        priority: 'high',
        adminUserId: adminUser.id,
        note: 'Verified enterprise scope.',
        db: testDb,
      })
      expect(updatedLead?.status).toBe('qualified')
      expect(updatedLead?.priority).toBe('high')

      expect(await revokeAdminSession(authRes.token, { db: testDb })).toBe(true)
      expect(await validateAdminSessionFromRequest(req, { db: testDb })).toBeNull()

      // PostgresPreviewReplayStore persistence across fresh store instances
      const storeA = new PostgresPreviewReplayStore(() => testDb)
      const storeB = new PostgresPreviewReplayStore(() => testDb)
      expect(await storeA.consumeJti('jti-pg-001', Date.now() + 60_000)).toBe(true)
      expect(await storeB.consumeJti('jti-pg-001', Date.now() + 60_000)).toBe(false)

      await storeA.saveSession({
        sidHash: 'sidhash-pg-001',
        userId: '1',
        role: 'admin',
        collection: 'articles',
        slug: 'internal-zero-trust-draft',
        createdAt: Date.now(),
        expiresAt: Date.now() + 60_000,
      })
      const loadedSession = await storeB.getSession('sidhash-pg-001')
      expect(loadedSession?.slug).toBe('internal-zero-trust-draft')
      await storeB.deleteSession('sidhash-pg-001')
      expect(await storeA.getSession('sidhash-pg-001')).toBeNull()

      const storedJti = await testDb
        .select()
        .from(idempotencyRecords)
        .where(eq(idempotencyRecords.idempotencyKey, 'jti-pg-001'))
      expect(storedJti).toHaveLength(1)
    })
  },
)
