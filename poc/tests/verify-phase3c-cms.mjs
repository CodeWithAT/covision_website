import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { Pool } = require('../../apps/web/node_modules/pg')

const CMS_URL = process.env.POC_CMS_URL || 'http://localhost:8081'
const APP_DB_URL =
  process.env.APP_DATABASE_URL ||
  'postgresql://app_role:app_poc_dev_password_2026@127.0.0.1:54322/covision_app'
const ADMIN_EMAIL = process.env.CMS_ADMIN_EMAIL || 'admin@covisioninfotech.local'
const ADMIN_PASSWORD = process.env.CMS_ADMIN_PASSWORD || 'CoVisionPocAdmin!2026'

const REQUIRED_COLLECTIONS = [
  'pages',
  'services',
  'solutions',
  'saas-products',
  'industries',
  'case-studies',
  'clients',
  'testimonials',
  'faqs',
  'technologies',
  'statistics',
  'blog-posts',
  'video-posts',
  'authors',
  'categories',
  'tags',
  'resources',
  'media',
  'redirects',
]

const REQUIRED_GLOBALS = [
  'website-settings',
  'homepage',
  'navigation',
  'footer',
  'company-information',
  'global-seo-settings',
]

const results = []
function record(name, pass, detail) {
  results.push({ name, pass, detail })
  console.log(`[${pass ? 'PASS' : 'FAIL'}] ${name}: ${detail}`)
  if (!pass) process.exitCode = 1
}

async function run() {
  // Login as CMS Admin
  const loginRes = await fetch(`${CMS_URL}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: CMS_URL },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  })
  const adminCookie = (loginRes.headers.get('set-cookie') || '').split(';')[0]
  record('CMS Admin Auth', loginRes.ok && Boolean(adminCookie), `status=${loginRes.status}`)

  // 1. Check all 19 Collections respond
  const collectionFailures = []
  for (const slug of REQUIRED_COLLECTIONS) {
    const res = await fetch(`${CMS_URL}/api/${slug}?limit=1`, {
      headers: { Cookie: adminCookie },
    })
    if (!res.ok) collectionFailures.push(`${slug}:${res.status}`)
  }
  record(
    '19 Required Collections Reachable',
    collectionFailures.length === 0,
    collectionFailures.length === 0
      ? `All ${REQUIRED_COLLECTIONS.length} collection endpoints returned HTTP 200`
      : `Failures: ${collectionFailures.join(', ')}`,
  )

  // 2. Check all 6 Globals respond
  const globalFailures = []
  for (const slug of REQUIRED_GLOBALS) {
    const res = await fetch(`${CMS_URL}/api/globals/${slug}`, {
      headers: { Cookie: adminCookie },
    })
    if (!res.ok) globalFailures.push(`${slug}:${res.status}`)
  }
  record(
    '6 Required Globals Reachable',
    globalFailures.length === 0,
    globalFailures.length === 0
      ? `All ${REQUIRED_GLOBALS.length} globals returned HTTP 200`
      : `Failures: ${globalFailures.join(', ')}`,
  )

  // 3. Anonymous write blocked + invalid javascript: URL rejected
  const anonCreate = await fetch(`${CMS_URL}/api/blog-posts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Unauthorized Create', slug: 'unauth-create' }),
  })
  const badRedirect = await fetch(`${CMS_URL}/api/redirects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie, Origin: CMS_URL },
    body: JSON.stringify({
      sourcePath: '/bad-js-redirect',
      destinationUrl: 'javascript:alert(1)',
      statusCode: '301',
    }),
  })
  record(
    'CMS Access & URL Validation Guards',
    (anonCreate.status === 401 || anonCreate.status === 403) && badRedirect.status === 400,
    `anonCreate=${anonCreate.status} badRedirectUrl=${badRedirect.status}`,
  )

  // 4. Create relational entities -> Draft BlogPost -> Page Builder Blocks -> Publish -> Webhook Audit -> Cleanup
  const createdIds = []
  async function cmsPost(collection, payload) {
    const res = await fetch(`${CMS_URL}/api/${collection}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie, Origin: CMS_URL },
      body: JSON.stringify(payload),
    })
    const json = await res.json().catch(() => ({}))
    const docId = json.doc?.id
    if (docId) createdIds.push({ collection, id: docId })
    return { status: res.status, doc: json.doc, json }
  }

  const ts = Date.now()
  const author = await cmsPost('authors', {
    fullName: `[POC PHASE 3C] Author ${ts}`,
    slug: `poc-3c-author-${ts}`,
    roleTitle: 'Principal Architect',
    verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
  })
  const category = await cmsPost('categories', {
    name: `[POC PHASE 3C] Architecture ${ts}`,
    slug: `poc-3c-cat-${ts}`,
  })
  const tech = await cmsPost('technologies', {
    name: `TanStack Start ${ts}`,
    slug: `tanstack-start-${ts}`,
    category: 'frontend',
  })
  const service = await cmsPost('services', {
    title: `[POC PHASE 3C] Full-Stack Engineering ${ts}`,
    slug: `poc-3c-service-${ts}`,
    summary: 'POC verification service record.',
    technologies: [tech.doc?.id],
    _status: 'published',
  })

  const draftSlug = `poc-3c-post-${ts}`
  const draftPost = await cmsPost('blog-posts', {
    title: `[POC PHASE 3C] Relational Blog Post`,
    slug: draftSlug,
    excerpt: 'Relational test excerpt.',
    author: author.doc?.id,
    categories: [category.doc?.id],
    readingMinutes: 4,
    content: {
      root: {
        type: 'root',
        version: 1,
        children: [
          {
            type: 'paragraph',
            version: 1,
            children: [{ type: 'text', text: 'Phase 3C relational post body.', version: 1 }],
          },
        ],
      },
    },
    _status: 'draft',
  })

  const pageSlug = `poc-3c-page-${ts}`
  const builderPage = await cmsPost('pages', {
    title: '[POC PHASE 3C] Modular Builder Page',
    slug: pageSlug,
    sections: [
      {
        blockType: 'hero',
        headline: 'Enterprise Engineering',
        primaryCtaLabel: 'Contact Us',
        primaryCtaHref: '/contact',
      },
      {
        blockType: 'services-grid',
        heading: 'Core Services',
        services: [service.doc?.id],
      },
    ],
    _status: 'published',
  })

  // Check draft isolation before publish
  const anonDraftList = await fetch(
    `${CMS_URL}/api/blog-posts?where[slug][equals]=${encodeURIComponent(draftSlug)}&draft=true`,
  ).then((r) => r.json())
  const leaked = (anonDraftList.docs || []).length

  // Publish blog post
  const pubRes = await fetch(`${CMS_URL}/api/blog-posts/${draftPost.doc?.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie, Origin: CMS_URL },
    body: JSON.stringify({ _status: 'published' }),
  })
  const anonPubRead = await fetch(
    `${CMS_URL}/api/blog-posts?where[slug][equals]=${encodeURIComponent(draftSlug)}&depth=2`,
  ).then((r) => r.json())
  const pubDoc = anonPubRead.docs?.[0]

  // Verify Page Builder relationships populated
  const anonPageRead = await fetch(
    `${CMS_URL}/api/pages?where[slug][equals]=${encodeURIComponent(pageSlug)}&depth=2`,
  ).then((r) => r.json())
  const pageDoc = anonPageRead.docs?.[0]

  record(
    'CMS Relations, Page Builder Blocks & Publish Isolation',
    author.status === 201 &&
      draftPost.status === 201 &&
      builderPage.status === 201 &&
      leaked === 0 &&
      pubRes.ok &&
      pubDoc?.author?.slug === `poc-3c-author-${ts}` &&
      pageDoc?.sections?.[1]?.services?.[0]?.slug === `poc-3c-service-${ts}`,
    `draftLeaked=${leaked} populatedAuthor=${pubDoc?.author?.slug} populatedBlockService=${pageDoc?.sections?.[1]?.services?.[0]?.slug}`,
  )

  // 5. Verify signed webhook fired & recorded in covision_app.audit_logs
  const pool = new Pool({ connectionString: APP_DB_URL, max: 2 })
  let auditHitCount = 0
  try {
    await new Promise((r) => setTimeout(r, 500))
    const auditRes = await pool.query(
      `SELECT COUNT(*)::int AS cnt FROM audit_logs WHERE resource_id = $1 AND action = 'cms.publish'`,
      [draftSlug],
    )
    auditHitCount = auditRes.rows[0]?.cnt ?? 0
  } finally {
    await pool.end()
  }
  record(
    'CMS Publish Webhook Logged to audit_logs',
    auditHitCount >= 1,
    `auditRowsForSlug=${auditHitCount}`,
  )

  // Cleanup test docs in reverse dependency order
  for (const item of createdIds.reverse()) {
    await fetch(`${CMS_URL}/api/${item.collection}/${item.id}`, {
      method: 'DELETE',
      headers: { Cookie: adminCookie, Origin: CMS_URL },
    })
  }
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
