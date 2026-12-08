import crypto from 'node:crypto'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { Pool } = require('../../apps/web/node_modules/pg')

const WEB_URL = process.env.POC_WEB_URL || 'http://localhost:8080'
const CMS_URL = process.env.POC_CMS_URL || 'http://localhost:8081'
const APP_DB_URL =
  process.env.APP_DATABASE_URL ||
  'postgresql://app_role:app_poc_dev_password_2026@127.0.0.1:54322/covision_app'
const ADMIN_EMAIL = process.env.CMS_ADMIN_EMAIL || 'admin@covisioninfotech.local'
const ADMIN_PASSWORD = process.env.CMS_ADMIN_PASSWORD || 'CoVisionPocAdmin!2026'

const results = []
function record(name, pass, detail) {
  results.push({ name, pass, detail })
  console.log(`[${pass ? 'PASS' : 'FAIL'}] ${name}: ${detail}`)
  if (!pass) process.exitCode = 1
}

function hashScrypt(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `scrypt$${salt}$${derived}`
}

async function run() {
  const pool = new Pool({ connectionString: APP_DB_URL, max: 3 })
  const corr = `phase3d-test-${Date.now()}`
  const superEmail = `phase3d-super-${Date.now()}@covisioninfotech.local`
  const viewerEmail = `phase3d-viewer-${Date.now()}@covisioninfotech.local`
  const testPass = 'Phase3DTestPass!2026'

  let createdLeadId = null
  let createdSubId = null
  let createdRedirectId = null
  let cmsAdminCookie = ''

  try {
    // Isolate local runner IP bucket before executing deterministic API boundary tests
    await pool.query(`DELETE FROM rate_limit_buckets`).catch(() => {})

    // 1. Readiness, Health & Correlation ID Propagation
    const readyRes = await fetch(`${WEB_URL}/api/ready`, {
      headers: { 'x-correlation-id': corr },
    })
    const readyJson = await readyRes.json()
    record(
      'Readiness Probe & Correlation ID',
      readyRes.status === 200 &&
        readyJson.ok === true &&
        readyJson.checks?.covision_app?.schemaMigrated === true &&
        readyJson.checks?.covision_app?.tableCount >= 10 &&
        readyJson.checks?.cms?.up === true &&
        readyRes.headers.get('x-correlation-id') === corr,
      `status=${readyRes.status} tables=${readyJson.checks?.covision_app?.tableCount} cmsUp=${readyJson.checks?.cms?.up} corr=${readyRes.headers.get('x-correlation-id')}`,
    )

    // 2. Public Lead API: 405 on GET, 400 validation, 201 create, 200 idempotent replay, 409 conflict
    const getLeadsUnauthPublic = await fetch(`${WEB_URL}/api/leads`)
    const badLead = await fetch(`${WEB_URL}/api/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName: 'X', workEmail: 'bad', consentAccepted: false }),
    })

    const idemKey = `api-lead-idem-${Date.now()}`
    const validLeadBody = {
      fullName: 'Vikram Singh',
      workEmail: 'vikram.singh@example.com',
      company: 'TestCo Systems',
      serviceInterest: 'Cloud Engineering',
      message: 'Phase 3D API boundary verification enquiry payload.',
      sourcePath: '/contact',
      consentAccepted: true,
    }

    const leadRes1 = await fetch(`${WEB_URL}/api/leads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': idemKey,
        'x-correlation-id': `${corr}-lead`,
      },
      body: JSON.stringify(validLeadBody),
    })
    const leadJson1 = await leadRes1.json()
    createdLeadId = leadJson1.lead?.id ?? null

    const leadRes2 = await fetch(`${WEB_URL}/api/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idemKey },
      body: JSON.stringify(validLeadBody),
    })
    const leadJson2 = await leadRes2.json()

    const leadConflict = await fetch(`${WEB_URL}/api/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idemKey },
      body: JSON.stringify({ ...validLeadBody, fullName: 'Mutated Name' }),
    })

    record(
      'Public Lead API Validation & Idempotency',
      getLeadsUnauthPublic.status === 405 &&
        badLead.status === 400 &&
        leadRes1.status === 201 &&
        leadRes2.status === 200 &&
        leadJson2.replayed === true &&
        leadJson2.lead?.referenceCode === leadJson1.lead?.referenceCode &&
        leadConflict.status === 409,
      `get=${getLeadsUnauthPublic.status} bad=${badLead.status} create=${leadRes1.status} replay=${leadRes2.status} conflict=${leadConflict.status} ref=${leadJson1.lead?.referenceCode}`,
    )

    // 3. Newsletter Subscribe API hides sensitive confirmation token from public HTTP response
    const subEmail = `newsletter-${Date.now()}@example.com`
    const newsRes = await fetch(`${WEB_URL}/api/newsletter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: subEmail,
        fullName: 'Newsletter Tester',
        sourcePath: '/blog',
        topics: ['architecture'],
        consentAccepted: true,
      }),
    })
    const newsJson = await newsRes.json()
    createdSubId = newsJson.subscription?.id ?? null
    const leakedTokens =
      JSON.stringify(newsJson).includes('confirmationToken') ||
      JSON.stringify(newsJson).includes('unsubscribeToken')
    record(
      'Newsletter API Redacts Verification Tokens',
      newsRes.status === 202 && newsJson.subscription?.status === 'pending_verification' && !leakedTokens,
      `status=${newsRes.status} subStatus=${newsJson.subscription?.status} leakedTokens=${leakedTokens}`,
    )

    // 4. Unauthenticated admin endpoints strictly blocked (401)
    const unauthLeads = await fetch(`${WEB_URL}/api/admin/leads`)
    const unauthOutbox = await fetch(`${WEB_URL}/api/admin/outbox`, { method: 'POST', body: '{}' })
    const unauthMe = await fetch(`${WEB_URL}/api/admin/auth/me`)
    record(
      'Admin Endpoints Block Unauthenticated Requests',
      unauthLeads.status === 401 && unauthOutbox.status === 401 && unauthMe.status === 401,
      `leads=${unauthLeads.status} outbox=${unauthOutbox.status} me=${unauthMe.status}`,
    )

    // Seed super_admin and viewer directly in covision_app for RBAC + outbox API boundary check
    await pool.query(
      `INSERT INTO admin_users (email, display_name, role, password_hash) VALUES ($1, $2, 'super_admin', $3), ($4, $5, 'viewer', $6)`,
      [
        superEmail,
        'Phase 3D Super Admin',
        hashScrypt(testPass),
        viewerEmail,
        'Phase 3D Viewer',
        hashScrypt(testPass),
      ],
    )

    // 5. Viewer RBAC enforcement: can read leads (200), blocked from mutating leads (403) or outbox (403)
    const viewerLogin = await fetch(`${WEB_URL}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: viewerEmail, password: testPass }),
    })
    const viewerCookie = (viewerLogin.headers.get('set-cookie') || '').split(';')[0]
    const viewerRead = await fetch(`${WEB_URL}/api/admin/leads`, {
      headers: { Cookie: viewerCookie },
    })
    const viewerMutate = await fetch(`${WEB_URL}/api/admin/leads`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: viewerCookie },
      body: JSON.stringify({ leadId: createdLeadId, status: 'qualified' }),
    })
    const viewerOutbox = await fetch(`${WEB_URL}/api/admin/outbox`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: viewerCookie },
      body: JSON.stringify({ limit: 5 }),
    })
    record(
      'Admin RBAC Enforces Read-Only vs Write Permissions',
      viewerLogin.ok && viewerRead.status === 200 && viewerMutate.status === 403 && viewerOutbox.status === 403,
      `login=${viewerLogin.status} read=${viewerRead.status} mutate=${viewerMutate.status} outbox=${viewerOutbox.status}`,
    )

    // 6. Super Admin Workflow: Login -> List/Patch Lead -> Process Outbox -> Logout Revocation
    const superLogin = await fetch(`${WEB_URL}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: superEmail, password: testPass }),
    })
    const superCookie = (superLogin.headers.get('set-cookie') || '').split(';')[0]

    const leadPatch = await fetch(`${WEB_URL}/api/admin/leads`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: superCookie },
      body: JSON.stringify({
        leadId: createdLeadId,
        status: 'qualified',
        priority: 'high',
        note: 'Phase 3D API test update.',
      }),
    })
    const leadPatchJson = await leadPatch.json()

    const outboxRun = await fetch(`${WEB_URL}/api/admin/outbox`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: superCookie },
      body: JSON.stringify({ limit: 10 }),
    })
    const outboxRunJson = await outboxRun.json()

    const logoutRes = await fetch(`${WEB_URL}/api/admin/auth/logout`, {
      method: 'POST',
      headers: { Cookie: superCookie },
    })
    const meAfterLogout = await fetch(`${WEB_URL}/api/admin/auth/me`, {
      headers: { Cookie: superCookie },
    })

    record(
      'Super Admin Lead Mutation, Outbox Dispatch & Session Revocation',
      superLogin.ok &&
        superCookie.includes('covision_admin_sid=') &&
        leadPatch.status === 200 &&
        leadPatchJson.lead?.status === 'qualified' &&
        outboxRun.status === 200 &&
        outboxRunJson.summary?.sent >= 1 &&
        logoutRes.ok &&
        meAfterLogout.status === 401,
      `patch=${leadPatchJson.lead?.status} outboxSent=${outboxRunJson.summary?.sent} afterLogout=${meAfterLogout.status}`,
    )

    // 7. Redirects API + CMS Revalidate Webhook Cache Bust
    const cmsLogin = await fetch(`${CMS_URL}/api/users/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: CMS_URL },
      body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
    })
    cmsAdminCookie = (cmsLogin.headers.get('set-cookie') || '').split(';')[0]
    const redirectSrc = `/legacy-phase3d-${Date.now()}`
    const cmsRedirect = await fetch(`${CMS_URL}/api/redirects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cmsAdminCookie, Origin: CMS_URL },
      body: JSON.stringify({
        sourcePath: redirectSrc,
        destinationUrl: '/blog/living-technology-tanstack-start-poc',
        statusCode: '301',
        isActive: true,
      }),
    }).then((r) => r.json())
    createdRedirectId = cmsRedirect.doc?.id ?? null

    await new Promise((r) => setTimeout(r, 300))
    const redirLookup = await fetch(
      `${WEB_URL}/api/redirects?path=${encodeURIComponent(redirectSrc)}`,
    ).then((r) => r.json())

    record(
      'CMS Redirect Lookup & Webhook Cache Invalidation',
      redirLookup.matched === true &&
        redirLookup.redirect?.statusCode === 301 &&
        redirLookup.redirect?.destinationUrl === '/blog/living-technology-tanstack-start-poc',
      `matched=${redirLookup.matched} dest=${redirLookup.redirect?.destinationUrl} code=${redirLookup.redirect?.statusCode}`,
    )
  } finally {
    if (createdRedirectId && cmsAdminCookie) {
      await fetch(`${CMS_URL}/api/redirects/${createdRedirectId}`, {
        method: 'DELETE',
        headers: { Cookie: cmsAdminCookie, Origin: CMS_URL },
      }).catch(() => {})
    }
    if (createdLeadId) {
      await pool.query(`DELETE FROM notification_outbox WHERE aggregate_id = $1`, [createdLeadId]).catch(() => {})
      await pool.query(`DELETE FROM leads WHERE id = $1`, [createdLeadId]).catch(() => {})
    }
    if (createdSubId) {
      await pool.query(`DELETE FROM notification_outbox WHERE aggregate_id = $1`, [createdSubId]).catch(() => {})
      await pool.query(`DELETE FROM newsletter_subscriptions WHERE id = $1`, [createdSubId]).catch(() => {})
    }
    await pool.query(`DELETE FROM admin_users WHERE email IN ($1, $2)`, [superEmail, viewerEmail]).catch(() => {})
    await pool.query(`DELETE FROM audit_logs WHERE correlation_id LIKE $1`, [`${corr}%`]).catch(() => {})
    await pool.query(`DELETE FROM idempotency_records WHERE scope = 'lead_submit' AND idempotency_key LIKE 'api-lead-idem-%'`).catch(() => {})
    await pool.query(`DELETE FROM rate_limit_buckets`).catch(() => {})
    await pool.end()
  }
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
