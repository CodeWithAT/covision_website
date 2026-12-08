import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'

function loadEnvPoc() {
  const raw = fs.readFileSync('.env.poc', 'utf8')
  const map = {}
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const idx = trimmed.indexOf('=')
    if (idx > 0) {
      map[trimmed.slice(0, idx)] = trimmed.slice(idx + 1)
    }
  }
  return map
}

async function run() {
  const env = loadEnvPoc()
  const WEB_URL = 'http://localhost:8080'
  const CMS_URL = 'http://localhost:8081'

  // 1. Draft preview authentication check on non-article collection (saas-products/datapulse-bi)
  const unauthPreview = await fetch(`${WEB_URL}/preview/saas-products/datapulse-bi`)
  assert.equal(unauthPreview.status, 401, `Expected HTTP 401 on unauthenticated draft preview, got ${unauthPreview.status}`)

  const loginRes = await fetch(`${CMS_URL}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: env.CMS_ADMIN_EMAIL,
      password: env.CMS_ADMIN_PASSWORD,
    }),
  })
  assert.equal(loginRes.status, 200, 'Expected CMS admin login status 200')
  const loginJson = await loginRes.json()
  assert.ok(loginJson.token, 'Expected JWT token on CMS admin login')

  const grantRes = await fetch(`${CMS_URL}/preview-auth/launch?collection=saas-products&slug=datapulse-bi`, {
    headers: { Authorization: `JWT ${loginJson.token}` },
  })
  assert.equal(grantRes.status, 200, `Expected HTTP 200 HTML auto-POST launcher from preview-auth/launch, got ${grantRes.status}`)
  const grantHtml = await grantRes.text()
  const codeMatch = grantHtml.match(/name="code"\s+value="([^"]+)"/)
  assert.ok(codeMatch && codeMatch[1], 'Expected one-time grant code inside preview-auth launcher HTML')

  const formBody = new URLSearchParams({ code: codeMatch[1] })
  const exchangeRes = await fetch(`${WEB_URL}/api/preview/exchange`, {
    method: 'POST',
    headers: {
      Origin: CMS_URL,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: formBody.toString(),
    redirect: 'manual',
  })
  assert.ok([302, 303, 307].includes(exchangeRes.status), `Expected redirect from /api/preview/exchange, got ${exchangeRes.status}`)
  const previewCookies = (exchangeRes.headers.getSetCookie?.() || [])
    .map((c) => c.split(';')[0])
    .join('; ')
  assert.ok(previewCookies.includes('covision_preview_sid='), 'Expected HttpOnly covision_preview_sid cookie')

  const authPreviewRes = await fetch(`${WEB_URL}/preview/saas-products/datapulse-bi`, {
    headers: { Cookie: previewCookies },
  })
  assert.equal(authPreviewRes.status, 200, `Expected HTTP 200 on authenticated draft preview, got ${authPreviewRes.status}`)
  const authPreviewHtml = await authPreviewRes.text()
  assert.ok(authPreviewHtml.includes('AUTHORIZED DRAFT PREVIEW'), 'Expected preview session banner')
  assert.ok(authPreviewHtml.includes('saas-products'), 'Expected collection label in preview')
  assert.ok(authPreviewHtml.includes('DataPulse BI'), 'Expected draft SaaS product name in authenticated preview')
  assert.ok(
    authPreviewRes.headers.get('x-robots-tag')?.includes('noindex'),
    'Expected X-Robots-Tag: noindex on draft preview',
  )
  console.log('[PASS] Universal Draft Preview Auth + Draft Rendering (saas-products/datapulse-bi)')

  // 2. Signed Webhook Cache Revalidation across new Phase 5 collections
  const payload = JSON.stringify({
    event: 'global_update',
    collection: 'globals',
    slug: 'homepage',
  })
  const ts = String(Math.floor(Date.now() / 1000))
  const sig = crypto
    .createHmac('sha256', env.CMS_WEBHOOK_SECRET)
    .update(`${ts}.${payload}`)
    .digest('hex')

  const whRes = await fetch(`${WEB_URL}/api/webhooks/cms-revalidate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-covision-timestamp': ts,
      'x-covision-signature': sig,
    },
    body: payload,
  })
  assert.equal(whRes.status, 200, `Expected HTTP 200 from signed webhook revalidate, got ${whRes.status}`)
  console.log('[PASS] Signed Webhook Revalidation Across Phase 5 Caches')
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
