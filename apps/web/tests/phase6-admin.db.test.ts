import crypto from 'node:crypto'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { listAuditLogsAdmin } from '../src/server/admin/audit-service'
import {
  authenticateAdminUser,
  validateAdminSessionFromRequest,
} from '../src/server/admin/auth-service'
import { getDashboardOverview } from '../src/server/admin/dashboard-service'
import {
  addLeadInternalNote,
  getLeadDetailAdmin,
  listLeadsAdmin,
  updateLeadAdminWorkflow,
} from '../src/server/admin/leads-crm-service'
import {
  exportNewsletterSubscribersCsv,
  getNewsletterSubscriberDetailAdmin,
  listNewsletterSubscribersAdmin,
  updateNewsletterSubscriberStatusAdmin,
} from '../src/server/admin/newsletter-admin-service'
import {
  listNotificationsAdmin,
  retryOutboxJobAdmin,
} from '../src/server/admin/notifications-admin-service'
import { createAdminUserAccount, updateAdminUserAccount } from '../src/server/admin/user-service'
import { migrateUp } from '../src/server/db/migrate'
import * as schema from '../src/server/db/schema'
import { hashPassword } from '../src/server/db/security-helpers'
import { submitLeadWithOutbox } from '../src/server/leads/service'
import {
  confirmNewsletterSubscription,
  subscribeNewsletter,
} from '../src/server/newsletter/service'
import { setMailTransport, type MailTransport } from '../src/server/notifications/mailer'

const TEST_BASE_URL = process.env.TEST_DATABASE_URL?.trim() || ''
const TEST_DB_NAME = 'covision_app_phase6_test'

function buildDbUrl(baseUrl: string, dbName: string): string {
  const url = new URL(baseUrl)
  url.pathname = `/${dbName}`
  return url.toString()
}

describe.skipIf(!TEST_BASE_URL)(
  'Phase 6 PostgreSQL Integration: Admin Overview, Leads CRM, Newsletter, Notifications, RBAC & Audit',
  () => {
    let adminPool: Pool
    let testPool: Pool
    let testDb: ReturnType<typeof drizzle<typeof schema>>
    let superAdminId = ''
    let salesAdminId = ''

    beforeAll(async () => {
      adminPool = new Pool({ connectionString: TEST_BASE_URL, max: 2 })
      await adminPool.query(`DROP DATABASE IF EXISTS "${TEST_DB_NAME}" WITH (FORCE)`)
      await adminPool.query(`CREATE DATABASE "${TEST_DB_NAME}"`)

      const isolatedUrl = buildDbUrl(TEST_BASE_URL, TEST_DB_NAME)
      testPool = new Pool({ connectionString: isolatedUrl, max: 5 })
      testDb = drizzle(testPool, { schema })
      await migrateUp({ connectionString: isolatedUrl })

      const superRes = await testDb
        .insert(schema.adminUsers)
        .values({
          email: 'super@covision.test',
          displayName: 'Super Ops Lead',
          role: 'super_admin',
          passwordHash: hashPassword('SuperStrong!123'),
          isActive: true,
        })
        .returning()
      superAdminId = superRes[0].id

      const salesCreated = await createAdminUserAccount(
        {
          email: 'sales@covision.test',
          displayName: 'Priya Sales',
          role: 'sales_manager',
          password: 'SalesStrong!123',
        },
        { adminUserId: superAdminId, rawIp: '127.0.0.1', correlationId: 'p6-init' },
        testDb,
      )
      if (salesCreated.status !== 'created') {
        throw new Error('Failed to create test sales_manager')
      }
      salesAdminId = salesCreated.user.id
    })

    afterAll(async () => {
      setMailTransport(null)
      await testPool?.end()
      await adminPool?.query(`DROP DATABASE IF EXISTS "${TEST_DB_NAME}" WITH (FORCE)`)
      await adminPool?.end()
    })

    it('returns genuine zero counts on empty database without mock metrics', async () => {
      const overview = await getDashboardOverview({ canReadLeads: true, db: testDb })
      expect(overview.leadsSummary.totalLeads).toBe(0)
      expect(overview.leadsSummary.conversionRatePercent).toBe(0)
      expect(overview.newsletterSummary.totalSubscribers).toBe(0)
      expect(overview.recentEnquiries).toEqual([])
      expect(overview.recentEnquiriesRestricted).toBe(false)
    })

    it('tracks complete Lead CRM workflow: search, filters, sorting, assignment, follow-up, status history, notes, and dashboard KPIs', async () => {
      const firstLead = await submitLeadWithOutbox(
        {
          fullName: 'Aarav Mehta',
          workEmail: 'aarav@fintech.example',
          phone: '+91 9820012345',
          company: 'Mehta Capital',
          serviceInterest: 'Wealthfound Architecture',
          budgetRange: '$50k-$100k',
          message: 'Looking for high-throughput portfolio infrastructure.',
          sourcePath: '/saas/wealthfound',
          utmSource: 'linkedin',
          utmMedium: 'organic',
          utmCampaign: 'q4-fintech',
          consentAccepted: true,
        },
        {
          rawIp: '198.51.100.10',
          userAgent: 'Vitest/1.0',
          correlationId: 'lead-corr-1',
          db: testDb,
        },
      )
      if (!firstLead.ok) {
        throw new Error(`Expected firstLead ok, got ${firstLead.error}`)
      }

      const secondLead = await submitLeadWithOutbox(
        {
          fullName: 'Neha Verma',
          workEmail: 'neha@enterprise.example',
          company: 'Verma Logistics',
          serviceInterest: 'Custom AI Workflow',
          message: 'Need RAG automation for compliance documents.',
          sourcePath: '/ai',
          consentAccepted: true,
        },
        {
          rawIp: '198.51.100.11',
          userAgent: 'Vitest/1.0',
          correlationId: 'lead-corr-2',
          db: testDb,
        },
      )
      if (!secondLead.ok) {
        throw new Error(`Expected secondLead ok, got ${secondLead.error}`)
      }

      // Move lead 1 through CRM lifecycle stages + assign owner + overdue follow-up
      const pastFollowUp = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
      const step1 = await updateLeadAdminWorkflow(
        firstLead.lead.id,
        {
          status: 'contacted',
          priority: 'high',
          assignedAdminId: salesAdminId,
          followUpAt: pastFollowUp,
          statusNote: 'Discovery call completed.',
        },
        { adminUserId: salesAdminId, rawIp: '127.0.0.1', correlationId: 'wf-1' },
        testDb,
      )
      expect(step1.status).toBe('updated')

      const step2 = await updateLeadAdminWorkflow(
        firstLead.lead.id,
        {
          status: 'converted',
          statusNote: 'Signed MSA.',
        },
        { adminUserId: salesAdminId, rawIp: '127.0.0.1', correlationId: 'wf-2' },
        testDb,
      )
      expect(step2.status).toBe('updated')

      const noteRes = await addLeadInternalNote(
        firstLead.lead.id,
        { note: 'Architecture kick-off booked for Monday.' },
        { adminUserId: salesAdminId, rawIp: '127.0.0.1', correlationId: 'note-1' },
        testDb,
      )
      expect(noteRes.status).toBe('created')

      // Search & filter verification
      const searchRes = await listLeadsAdmin(
        { search: 'Mehta Capital', status: 'converted' },
        testDb,
      )
      expect(searchRes.total).toBe(1)
      expect(searchRes.items[0].assigneeName).toBe('Priya Sales')

      const overdueRes = await listLeadsAdmin({ followUpFilter: 'overdue' }, testDb)
      expect(overdueRes.total).toBe(1)
      expect(overdueRes.items[0].id).toBe(firstLead.lead.id)

      const unassignedRes = await listLeadsAdmin({ assignedAdminId: 'unassigned' }, testDb)
      expect(unassignedRes.total).toBe(1)
      expect(unassignedRes.items[0].id).toBe(secondLead.lead.id)

      // Detail timeline check
      const detail = await getLeadDetailAdmin(firstLead.lead.id, testDb)
      expect(detail).not.toBeNull()
      expect(detail?.notes.length).toBe(1)
      expect(detail?.notes[0].note).toContain('Architecture kick-off')
      expect(detail?.statusHistory.length).toBe(3) // initial new -> contacted -> converted
      expect(detail?.statusHistory[0].newStatus).toBe('converted')
      expect(detail?.statusHistory[0].previousStatus).toBe('contacted')

      // Dashboard overview KPIs & role PII restriction check
      const overviewFull = await getDashboardOverview({ canReadLeads: true, db: testDb })
      expect(overviewFull.leadsSummary.totalLeads).toBe(2)
      expect(overviewFull.leadsSummary.newLeads).toBe(1)
      expect(overviewFull.leadsSummary.convertedLeads).toBe(1)
      expect(overviewFull.leadsSummary.conversionRatePercent).toBe(50)
      expect(overviewFull.recentEnquiries.length).toBe(2)

      const overviewRestricted = await getDashboardOverview({ canReadLeads: false, db: testDb })
      expect(overviewRestricted.recentEnquiriesRestricted).toBe(true)
      expect(overviewRestricted.recentEnquiries).toEqual([])
    })

    it('manages newsletter double opt-in, admin unsubscribe honoring, and formula-safe CSV export', async () => {
      const sub1 = await subscribeNewsletter(
        {
          email: 'subscriber.one@company.example',
          fullName: '=HYPERLINK("http://evil.example","Click")',
          sourcePath: '/contact',
          topics: ['engineering', 'ai'],
          consentAccepted: true,
        },
        { rawIp: '198.51.100.30', db: testDb },
      )
      if (!sub1.ok) {
        throw new Error(`Expected sub1 ok, got ${sub1.error}`)
      }
      expect(sub1.confirmationToken).toBeTruthy()

      const sub2 = await subscribeNewsletter(
        {
          email: 'pending.user@company.example',
          fullName: 'Pending Reader',
          sourcePath: '/insights',
          topics: ['saas'],
          consentAccepted: true,
        },
        { rawIp: '198.51.100.31', db: testDb },
      )
      if (!sub2.ok) {
        throw new Error(`Expected sub2 ok, got ${sub2.error}`)
      }
      expect(sub2.status).toBe('pending_verification')

      // Confirm first subscriber via double opt-in token
      const confirmed = await confirmNewsletterSubscription(sub1.confirmationToken, {
        db: testDb,
      })
      expect(confirmed).toBe(true)

      const listConfirmed = await listNewsletterSubscribersAdmin(
        { confirmed: 'confirmed' },
        testDb,
      )
      expect(listConfirmed.total).toBe(1)
      expect(listConfirmed.items[0].email).toBe('subscriber.one@company.example')

      const detail = await getNewsletterSubscriberDetailAdmin(sub1.id, testDb)
      expect(detail?.isConfirmed).toBe(true)
      expect(detail?.isUnsubscribed).toBe(false)

      // Formula-safe CSV export check + audit trail
      const exported = await exportNewsletterSubscribersCsv(
        {},
        { adminUserId: superAdminId, rawIp: '127.0.0.1', correlationId: 'csv-1' },
        testDb,
      )
      expect(exported.exportedCount).toBe(2)
      expect(exported.csv).toContain("'=HYPERLINK(")

      // Admin honors unsubscribe
      const unsubRes = await updateNewsletterSubscriberStatusAdmin(
        sub1.id,
        { action: 'unsubscribe' },
        { adminUserId: superAdminId, rawIp: '127.0.0.1', correlationId: 'unsub-1' },
        testDb,
      )
      expect(unsubRes.status).toBe('updated')
      if (unsubRes.status === 'updated') {
        expect(unsubRes.subscriber.status).toBe('unsubscribed')
        expect(unsubRes.subscriber.isUnsubscribed).toBe(true)
      }
    })

    it('distinguishes simulated stub vs verified live delivery and prevents duplicate email retries', async () => {
      // 1) Seed outbox failure then recover using verified relay transport
      const outboxId = crypto.randomUUID()
      const aggregateId = crypto.randomUUID()
      await testDb.insert(schema.notificationOutbox).values({
        id: outboxId,
        eventType: 'lead.created',
        aggregateType: 'lead',
        aggregateId,
        recipientEmail: 'alerts@covision.example',
        templateKey: 'lead_internal_alert',
        payload: {
          referenceCode: 'COV-RETRY-01',
          fullName: 'Test Retry Lead',
          confirmUrl: 'https://covision.example/secret-token-should-redact',
        },
        status: 'failed',
        attemptCount: 1,
        maxAttempts: 5,
        lastError: 'Simulated 502 upstream SMTP failure',
      })

      const listBefore = await listNotificationsAdmin({ search: 'alerts@covision.example' }, testDb)
      expect(listBefore.total).toBe(1)
      expect(listBefore.items[0].isRetryEligible).toBe(true)
      expect(listBefore.items[0].verifiedDelivered).toBe(false)
      expect(listBefore.items[0].payloadSummary.confirmUrl).toBe('[REDACTED_TOKEN_URL]')

      // Retry failed job using default logging-stub transport -> must classify as simulated_only (NEVER verifiedDelivered)
      const simulatedRetry = await retryOutboxJobAdmin(
        outboxId,
        { adminUserId: superAdminId, rawIp: '127.0.0.1', correlationId: 'retry-sim' },
        testDb,
      )
      expect(simulatedRetry.status).toBe('retried')
      if (simulatedRetry.status === 'retried') {
        expect(simulatedRetry.outcome).toBe('simulated_only')
        expect(simulatedRetry.verifiedDelivered).toBe(false)
      }

      // Inspecting listNotificationsAdmin confirms simulated_only state & not retry-eligible
      const listAfterStub = await listNotificationsAdmin(
        { search: 'alerts@covision.example' },
        testDb,
      )
      expect(listAfterStub.items[0].deliveryVerificationState).toBe('simulated_only')
      expect(listAfterStub.items[0].verifiedDelivered).toBe(false)

      // Now test a real failing -> verified provider retry & duplicate protection
      const verifiedJobId = crypto.randomUUID()
      await testDb.insert(schema.notificationOutbox).values({
        id: verifiedJobId,
        eventType: 'lead.created',
        aggregateType: 'lead',
        aggregateId,
        recipientEmail: 'verified@covision.example',
        templateKey: 'lead_internal_alert',
        payload: { referenceCode: 'COV-VERIF-01', fullName: 'Verified Delivery Lead' },
        status: 'dead_letter',
        attemptCount: 5,
        maxAttempts: 5,
        lastError: 'Dead-lettered previously',
      })

      let relayCalls = 0
      const verifiedMockTransport: MailTransport = {
        name: 'mock-verified-relay',
        async sendMail() {
          relayCalls += 1
          return {
            deliveryStatus: 'sent',
            provider: 'mock-verified-relay',
            providerMessageId: `msg_${relayCalls}`,
          }
        },
      }
      setMailTransport(verifiedMockTransport)

      const firstRetry = await retryOutboxJobAdmin(
        verifiedJobId,
        { adminUserId: superAdminId, rawIp: '127.0.0.1', correlationId: 'retry-ok' },
        testDb,
      )
      expect(firstRetry.status).toBe('retried')
      if (firstRetry.status === 'retried') {
        expect(firstRetry.verifiedDelivered).toBe(true)
        expect(firstRetry.outcome).toBe('verified_delivered')
      }

      // Duplicate retry on verified job MUST be blocked!
      const duplicateRetry = await retryOutboxJobAdmin(
        verifiedJobId,
        { adminUserId: superAdminId, rawIp: '127.0.0.1', correlationId: 'retry-dup' },
        testDb,
      )
      expect(duplicateRetry.status).toBe('duplicate_prevented')
      setMailTransport(null)
    })

    it('immediately revokes admin sessions on deactivation and records redacted immutable audit logs', async () => {
      const loginRes = await authenticateAdminUser({
        email: 'sales@covision.test',
        password: 'SalesStrong!123',
        rawIp: '127.0.0.1',
        userAgent: 'Vitest',
        correlationId: 'sess-test-1',
        db: testDb,
      })
      expect(loginRes.ok).toBe(true)
      if (!loginRes.ok) return

      const authReq = new Request('http://localhost:3000/api/admin/leads', {
        headers: { cookie: `covision_admin_sid=${loginRes.token}` },
      })
      const validSession = await validateAdminSessionFromRequest(authReq, { db: testDb })
      expect(validSession?.user.email).toBe('sales@covision.test')

      // Super admin prevents self-deactivation
      const selfBlock = await updateAdminUserAccount(
        { adminUserId: superAdminId, isActive: false },
        { adminUserId: superAdminId, rawIp: '127.0.0.1', correlationId: 'self-lock' },
        testDb,
      )
      expect(selfBlock.status).toBe('forbidden_self_lockout')

      // Deactivate sales manager -> session must immediately fail validation
      const deactivated = await updateAdminUserAccount(
        { adminUserId: salesAdminId, isActive: false },
        { adminUserId: superAdminId, rawIp: '127.0.0.1', correlationId: 'deact-1' },
        testDb,
      )
      expect(deactivated.status).toBe('updated')

      const expiredAfterRevoke = await validateAdminSessionFromRequest(authReq, { db: testDb })
      expect(expiredAfterRevoke).toBeNull()

      const logs = await listAuditLogsAdmin({ pageSize: 25 }, testDb)
      expect(logs.total).toBeGreaterThanOrEqual(5)
      const serialized = JSON.stringify(logs.items)
      expect(serialized).not.toContain('SalesStrong!123')
      expect(serialized).not.toContain('SuperStrong!123')
    })
  },
)
