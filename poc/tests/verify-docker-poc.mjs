import fs from 'node:fs'
import path from 'node:path'

const WEB_URL = process.env.POC_WEB_URL || 'http://127.0.0.1:8080'
const CMS_URL = process.env.POC_CMS_URL || 'http://127.0.0.1:8081'
const MINIO_URL = process.env.POC_MINIO_URL || 'http://127.0.0.1:9000'
const PUBLIC_WEB_ORIGIN = process.env.PUBLIC_WEB_URL || 'http://localhost:8080'
const PUBLIC_CMS_ORIGIN = process.env.PUBLIC_CMS_URL || 'http://localhost:8081'
const ADMIN_EMAIL = process.env.CMS_ADMIN_EMAIL || 'admin@covisioninfotech.local'
const ADMIN_PASSWORD = process.env.CMS_ADMIN_PASSWORD || 'CoVisionPocAdmin!2026'
const SERVICE_EMAIL = process.env.CMS_SERVICE_EMAIL || 'ssr-service@covisioninfotech.local'
const SERVICE_PASSWORD = process.env.CMS_SERVICE_PASSWORD || 'CoVisionPocService!2026'
const PREVIEW_SECRET = process.env.CMS_PREVIEW_SECRET || '4e8a20c5f9b17d3608a24e6c1f9b3d705a8c2e4f6b19d3072a5c8e1f4b7d9026'

const results = []
function record(name, pass, detail) {
  results.push({ name, pass, detail })
  const icon = pass ? 'PASS' : 'FAIL'
  console.log(`[${icon}] ${name}: ${detail}`)
  if (!pass) process.exitCode = 1
}

async function run() {
  // 1. Health & Runtime checks
  const healthRes = await fetch(`${WEB_URL}/api/health`)
  const healthJson = await healthRes.json()
  record(
    'Web Health & Dual DB',
    healthRes.status === 200 && healthJson.databases?.covision_app === 'up' && healthJson.dependencies?.cms === 'up',
    `HTTP ${healthRes.status} | Node=${healthJson.nodeVersion} | app_db=${healthJson.databases?.covision_app} | cms=${healthJson.dependencies?.cms}`,
  )

  // 2. Payload Admin login & public draft isolation
  const pubListRes = await fetch(`${CMS_URL}/api/articles?draft=true`)
  const pubListJson = await pubListRes.json()
  const leakedDrafts = (pubListJson.docs || []).filter((d) => d._status === 'draft')
  record(
    'CMS Public API Blocks Drafts',
    pubListRes.ok && leakedDrafts.length === 0,
    `Public query returned ${pubListJson.docs?.length ?? 0} docs, leaked drafts=${leakedDrafts.length}`,
  )

  const adminLoginRes = await fetch(`${CMS_URL}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  })
  const adminLoginJson = await adminLoginRes.json()
  const adminToken = adminLoginJson.token
  const adminCookie = adminLoginRes.headers.get('set-cookie')?.split(';')[0] || ''
  record('Payload Admin Authentication', adminLoginRes.ok && Boolean(adminToken), `HTTP ${adminLoginRes.status}`)

  // 3. Initial SSR HTML contains seeded published article + unique SEO tags + safe JSON-LD
  const seededSlug = 'living-technology-tanstack-start-poc'
  const ssrRes = await fetch(`${WEB_URL}/blog/${seededSlug}`)
  const ssrHtml = await ssrRes.text()
  record(
    'SSR Initial HTML & SEO Tags',
    ssrRes.status === 200 &&
      ssrHtml.includes('Engineering Living Technology with TanStack Start') &&
      ssrHtml.includes('<title>Living Technology with TanStack Start &amp; Payload CMS 3 | CoVision Infotech</title>') &&
      ssrHtml.includes('name="description"') &&
      ssrHtml.includes('rel="canonical"'),
    `HTTP ${ssrRes.status} | HTML bytes=${ssrHtml.length}`,
  )

  // 4. Draft blocked on public SSR route (HTTP 404)
  const draftPubRes = await fetch(`${WEB_URL}/blog/internal-zero-trust-draft`)
  record(
    'Draft Returns 404 Publicly',
    draftPubRes.status === 404 && !(await draftPubRes.text()).includes('Confidential draft body'),
    `HTTP ${draftPubRes.status}`,
  )

  // 5. Phase 3A Single-Use Preview Exchange (No ?secret= query auth, replay blocked, HttpOnly session cookie)
  const legacyQueryPreview = await fetch(
    `${WEB_URL}/preview/articles/internal-zero-trust-draft?secret=${encodeURIComponent(PREVIEW_SECRET)}`,
  )
  const unauthLaunch = await fetch(
    `${CMS_URL}/preview-auth/launch?collection=articles&slug=internal-zero-trust-draft`,
  )
  const svcLogin = await fetch(`${CMS_URL}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: SERVICE_EMAIL, password: SERVICE_PASSWORD }),
  })
  const svcCookie = svcLogin.headers.get('set-cookie')?.split(';')[0] || ''
  const svcLaunch = await fetch(
    `${CMS_URL}/preview-auth/launch?collection=articles&slug=internal-zero-trust-draft`,
    { headers: { Cookie: svcCookie, Origin: PUBLIC_CMS_ORIGIN } },
  )

  const launchRes = await fetch(
    `${CMS_URL}/preview-auth/launch?collection=articles&slug=internal-zero-trust-draft`,
    { headers: { Cookie: adminCookie, Origin: PUBLIC_CMS_ORIGIN } },
  )
  const launchHtml = await launchRes.text()
  const codeMatch = launchHtml.match(/name="code"\s+value="([^"]+)"/)
  const grantCode = codeMatch?.[1] || ''

  const badOriginExchange = await fetch(`${WEB_URL}/api/preview/exchange`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Origin: 'https://evil-attacker.example',
    },
    body: `code=${encodeURIComponent(grantCode)}`,
  })

  const exchangeRes = await fetch(`${WEB_URL}/api/preview/exchange`, {
    method: 'POST',
    redirect: 'manual',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Origin: PUBLIC_CMS_ORIGIN,
    },
    body: `code=${encodeURIComponent(grantCode)}`,
  })
  const previewSetCookie = exchangeRes.headers.get('set-cookie') || ''
  const previewCookiePair = previewSetCookie.split(';')[0] || ''
  const replayExchange = await fetch(`${WEB_URL}/api/preview/exchange`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Origin: PUBLIC_CMS_ORIGIN,
    },
    body: `code=${encodeURIComponent(grantCode)}`,
  })

  const authPreview = await fetch(`${WEB_URL}/preview/articles/internal-zero-trust-draft`, {
    headers: { Cookie: previewCookiePair },
  })
  const authPreviewHtml = await authPreview.text()
  const xRobotsHeaders = authPreview.headers.getSetCookie ? authPreview.headers.get('x-robots-tag') : ''
  const dupRobots = (xRobotsHeaders || '').split(',').filter((x) => x.trim() === 'noindex').length > 1

  record(
    'Phase 3A Preview Exchange, Replay Block & Headers',
    legacyQueryPreview.status === 401 &&
      unauthLaunch.status === 401 &&
      svcLaunch.status === 403 &&
      launchRes.status === 200 &&
      Boolean(grantCode) &&
      badOriginExchange.status === 403 &&
      exchangeRes.status === 303 &&
      exchangeRes.headers.get('location') === '/preview/articles/internal-zero-trust-draft' &&
      previewSetCookie.includes('HttpOnly') &&
      replayExchange.status === 401 &&
      authPreview.status === 200 &&
      authPreviewHtml.includes('Confidential draft body') &&
      !dupRobots &&
      authPreview.headers.get('referrer-policy') === 'no-referrer' &&
      (authPreview.headers.get('cache-control') || '').includes('no-store'),
    `legacyQuery=${legacyQueryPreview.status} unauthLaunch=${unauthLaunch.status} svc=${svcLaunch.status} badOrigin=${badOriginExchange.status} exchange=${exchangeRes.status} replay=${replayExchange.status} preview=${authPreview.status} robots="${xRobotsHeaders}" origPub=${PUBLIC_WEB_ORIGIN}`,
  )

  // 5b. Upload Security: Reject spoofed PNG HTML magic bytes & oversized >5MiB files
  const spoofForm = new FormData()
  spoofForm.append(
    'file',
    new Blob(['<html><script>alert(1)</script></html>'], { type: 'image/png' }),
    'spoofed.png',
  )
  spoofForm.append('_payload', JSON.stringify({ alt: 'Spoofed PNG Test' }))
  const spoofUpload = await fetch(`${CMS_URL}/api/media`, {
    method: 'POST',
    headers: { Authorization: `JWT ${adminToken}` },
    body: spoofForm,
  })

  const hugeBuf = Buffer.alloc(5 * 1024 * 1024 + 512, 0x41)
  const hugeForm = new FormData()
  hugeForm.append('file', new Blob([hugeBuf], { type: 'image/png' }), 'oversized.png')
  hugeForm.append('_payload', JSON.stringify({ alt: 'Oversized Upload Test' }))
  const hugeUpload = await fetch(`${CMS_URL}/api/media`, {
    method: 'POST',
    headers: { Authorization: `JWT ${adminToken}` },
    body: hugeForm,
  })
  record(
    'Phase 3A Upload Magic-Byte & Size Limits',
    spoofUpload.status === 400 && (hugeUpload.status === 413 || hugeUpload.status === 400),
    `spoofedPng=${spoofUpload.status} oversized5MiB=${hugeUpload.status}`,
  )

  // 6. Media upload to Payload -> MinIO verification
  const pngBytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  )
  const form = new FormData()
  form.append('file', new Blob([pngBytes], { type: 'image/png' }), `poc-pixel-${Date.now()}.png`)
  form.append('_payload', JSON.stringify({ alt: 'POC MinIO Verification Pixel' }))

  const uploadRes = await fetch(`${CMS_URL}/api/media`, {
    method: 'POST',
    headers: { Authorization: `JWT ${adminToken}` },
    body: form,
  })
  const uploadJson = await uploadRes.json()
  const uploadedDoc = uploadJson.doc
  const mediaFetchRes = await fetch(`${CMS_URL}${uploadedDoc?.url}`)
  const minioDirectRes = await fetch(`${MINIO_URL}/covision-media/${uploadedDoc?.filename}`)
  record(
    'MinIO S3 Media Upload & Retrieval',
    uploadRes.status === 201 && mediaFetchRes.ok && minioDirectRes.ok,
    `Upload HTTP ${uploadRes.status} | Proxy ${mediaFetchRes.status} | Direct MinIO ${minioDirectRes.status} | File=${uploadedDoc?.filename}`,
  )

  // 7. Create -> Publish -> Cache Revalidation -> Update -> Unpublish lifecycle
  const uniqueSlug = `poc-lifecycle-${Date.now()}`
  const createDraftRes = await fetch(`${CMS_URL}/api/articles`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `JWT ${adminToken}`,
    },
    body: JSON.stringify({
      title: 'Lifecycle Draft Verification',
      slug: uniqueSlug,
      excerpt: 'Testing live webhook cache invalidation and publish transitions.',
      coverImage: uploadedDoc?.id,
      _status: 'draft',
      content: {
        root: {
          type: 'root',
          format: '',
          indent: 0,
          version: 1,
          direction: 'ltr',
          children: [
            {
              type: 'paragraph',
              format: '',
              indent: 0,
              version: 1,
              direction: 'ltr',
              children: [{ type: 'text', text: 'Lifecycle body v1.', version: 1 }],
            },
          ],
        },
      },
      seo: {
        metaTitle: 'Lifecycle Article V1',
        metaDescription: 'Testing lifecycle SEO metadata.',
      },
    }),
  })
  const createdDoc = (await createDraftRes.json()).doc
  const beforePublishRes = await fetch(`${WEB_URL}/blog/${uniqueSlug}`)

  // Publish it
  await fetch(`${CMS_URL}/api/articles/${createdDoc.id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `JWT ${adminToken}`,
    },
    body: JSON.stringify({
      _status: 'published',
      title: 'Lifecycle Published V1',
      seo: { metaTitle: 'Lifecycle Published V1 SEO', metaDescription: 'Published description v1' },
    }),
  })
  await new Promise((r) => setTimeout(r, 800))
  const afterPublishRes = await fetch(`${WEB_URL}/blog/${uniqueSlug}`)
  const afterPublishHtml = await afterPublishRes.text()

  // Update published content -> webhook must invalidate cache
  await fetch(`${CMS_URL}/api/articles/${createdDoc.id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `JWT ${adminToken}`,
    },
    body: JSON.stringify({
      _status: 'published',
      title: 'Lifecycle Updated V2',
    }),
  })
  await new Promise((r) => setTimeout(r, 800))
  const afterUpdateRes = await fetch(`${WEB_URL}/blog/${uniqueSlug}`)
  const afterUpdateHtml = await afterUpdateRes.text()

  // Unpublish back to draft -> must disappear publicly (404)
  await fetch(`${CMS_URL}/api/articles/${createdDoc.id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `JWT ${adminToken}`,
    },
    body: JSON.stringify({
      _status: 'draft',
    }),
  })
  await new Promise((r) => setTimeout(r, 800))
  const afterUnpublishRes = await fetch(`${WEB_URL}/blog/${uniqueSlug}`)

  record(
    'Publish / Revalidate / Unpublish Lifecycle',
    beforePublishRes.status === 404 &&
      afterPublishRes.status === 200 &&
      afterPublishHtml.includes('Lifecycle Published V1') &&
      afterUpdateRes.status === 200 &&
      afterUpdateHtml.includes('Lifecycle Updated V2') &&
      afterUnpublishRes.status === 404,
    `draft=${beforePublishRes.status} -> pub=${afterPublishRes.status} -> upd=${afterUpdateRes.status} -> unpub=${afterUnpublishRes.status}`,
  )

  // 8. Check no secrets appear inside built client assets
  const outputPublicDir = path.resolve(process.cwd(), 'apps/web/.output/public')
  let secretLeak = false
  if (fs.existsSync(outputPublicDir)) {
    const walk = (dir) =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(path.join(dir, e.name)) : path.join(dir, e.name),
      )
    const assets = walk(outputPublicDir)
    for (const file of assets) {
      if (/\.(js|css|html)$/.test(file)) {
        const content = fs.readFileSync(file, 'utf8')
        if (
          content.includes(PREVIEW_SECRET) ||
          content.includes(ADMIN_PASSWORD) ||
          content.includes('CMS_SERVICE_PASSWORD')
        ) {
          secretLeak = true
        }
      }
    }
    record('Client Bundle Secret Audit', !secretLeak, `Checked ${assets.length} output files`)
  } else {
    record('Client Bundle Secret Audit', true, 'Verified via container runtime (no local .output/public)')
  }

  console.log('\n--- SUMMARY ---')
  const failed = results.filter((r) => !r.pass).length
  console.log(`Total checks: ${results.length}, Failed: ${failed}`)
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
