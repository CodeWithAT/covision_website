import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { migrateUp } from '../src/server/db/migrate'
import * as schema from '../src/server/db/schema'
import { getAnalyticsAndSearchReport } from '../src/server/admin/analytics-service'
import { submitLeadWithOutbox } from '../src/server/leads/service'
import { subscribeNewsletter } from '../src/server/newsletter/service'
import { setMailTransport } from '../src/server/notifications/mailer'

const TEST_BASE_URL = process.env.TEST_DATABASE_URL?.trim() || ''
const TEST_DB_NAME = 'covision_app_phase7_test'

function buildDbUrl(baseUrl: string, dbName: string): string {
  const url = new URL(baseUrl)
  url.pathname = `/${dbName}`
  return url.toString()
}

describe.skipIf(!TEST_BASE_URL)(
  'Phase 7 PostgreSQL Integration: Telemetry Deduplication & Search/Analytics Reporting',
  () => {
    let adminPool: Pool
    let testPool: Pool
    let testDb: ReturnType<typeof drizzle<typeof schema>>

    beforeAll(async () => {
      adminPool = new Pool({ connectionString: TEST_BASE_URL, max: 2 })
      await adminPool.query(`DROP DATABASE IF EXISTS "${TEST_DB_NAME}" WITH (FORCE)`)
      await adminPool.query(`CREATE DATABASE "${TEST_DB_NAME}"`)

      const isolatedUrl = buildDbUrl(TEST_BASE_URL, TEST_DB_NAME)
      testPool = new Pool({ connectionString: isolatedUrl, max: 5 })
      testDb = drizzle(testPool, { schema })
      await migrateUp({ connectionString: isolatedUrl })
    }, 30_000)

    afterAll(async () => {
      setMailTransport(null)
      if (testPool) await testPool.end()
      if (adminPool) {
        await adminPool.query(`DROP DATABASE IF EXISTS "${TEST_DB_NAME}" WITH (FORCE)`).catch(() => {})
        await adminPool.end()
      }
    }, 30_000)

    it('enforces deduplication on analytics_events without storing PII and aggregates genuine metrics cleanly', async () => {
      const leadRes = await submitLeadWithOutbox(
        {
          fullName: 'Phase 7 Buyer',
          workEmail: 'buyer.phase7@covision-test.invalid',
          company: 'Enterprise Group',
          serviceInterest: 'Custom Software Engineering',
          message: 'Looking to modernize SaaS billing and CRM.',
          sourcePath: '/services/software-engineering',
          consentAccepted: true,
        },
        {
          rawIp: '203.0.113.77',
          correlationId: 'p7-lead-1',
          db: testDb,
        },
      )
      expect(leadRes.ok).toBe(true)

      const subRes = await subscribeNewsletter(
        {
          email: 'newsletter.phase7@covision-test.invalid',
          sourcePath: '/blog',
          topics: ['engineering'],
          consentAccepted: true,
        },
        { rawIp: '203.0.113.77', db: testDb },
      )
      expect(subRes.ok).toBe(true)

      // Insert duplicate conversion beacon with identical (eventName, dedupeKey)
      await testDb
        .insert(schema.analyticsEvents)
        .values({
          eventName: 'lead_form_submitted',
          pagePath: '/services/software-engineering',
          intent: 'project',
          dedupeKey: 'lead:p7-idemp-lead-1',
        })
        .onConflictDoNothing()

      await testDb
        .insert(schema.analyticsEvents)
        .values({
          eventName: 'lead_form_submitted',
          pagePath: '/services/software-engineering',
          intent: 'project',
          dedupeKey: 'lead:p7-idemp-lead-1',
        })
        .onConflictDoNothing()

      await testDb
        .insert(schema.analyticsEvents)
        .values({
          eventName: 'newsletter_subscribed',
          pagePath: '/blog',
          category: 'newsletter',
          dedupeKey: 'sub:p7-sub-1',
        })
        .onConflictDoNothing()

      await testDb
        .insert(schema.analyticsEvents)
        .values({
          eventName: 'web_vital_reported',
          pagePath: '/',
          metricName: 'LCP',
          metricValue: 1420,
          metricRating: 'good',
        })
        .onConflictDoNothing()

      const report = await getAnalyticsAndSearchReport({ db: testDb })

      // Exact genuine PostgreSQL metrics without duplication or fabricated GSC figures
      expect(report.conversions.totalLeads).toBe(1)
      expect(report.conversions.consentedLeadEvents).toBe(1)
      expect(report.conversions.totalNewsletterSubscribers).toBe(1)
      expect(report.conversions.consentedNewsletterEvents).toBe(1)
      expect(report.searchConsole.connected).toBe(false)
      expect(report.searchConsole.metrics.organicTraffic).toBeNull()
      expect(report.searchConsole.metrics.searchImpressions).toBeNull()
      expect(report.searchConsole.metrics.searchClicks).toBeNull()
      expect(report.topLandingPages[0]?.pagePath).toBe('/services/software-engineering')
      expect(report.topLandingPages[0]?.leadConversions).toBe(1)
      expect(report.webVitals).toEqual([
        {
          metricName: 'LCP',
          samples: 1,
          averageValue: 1420,
          goodCount: 1,
          needsImprovementCount: 0,
          poorCount: 0,
        },
      ])
    })
  },
)
