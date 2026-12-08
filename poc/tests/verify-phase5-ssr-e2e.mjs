import { createRequire } from 'node:module'
import assert from 'node:assert/strict'

const require = createRequire(import.meta.url)
const { chromium } = require('C:/Users/This pc/AppData/Roaming/npm/node_modules/playwright')

const WEB_URL = process.env.PUBLIC_WEB_URL || 'http://localhost:8080'

async function verifySsrHtml() {
  const ssrRoutes = [
    { path: '/', mustInclude: ['Living Technology', 'CoVision Infotech', 'application/ld+json'] },
    { path: '/services', mustInclude: ['Empowering a Better Tomorrow.', 'Software Engineering'] },
    { path: '/services/software-engineering', mustInclude: ['Software Engineering', '"@type":"Service"'] },
    { path: '/services/application-development', mustInclude: ['Application Development and Management'] },
    { path: '/saas', mustInclude: ['Proprietary Platforms. Built for Scale.'] },
    { path: '/ai', mustInclude: ['Transform Intelligence into Business Impact.', 'Autonomous'] },
    { path: '/living-tech', mustInclude: ['Living Technology', 'Technology Stack Matrix'] },
    { path: '/clients', mustInclude: ['Verified Enterprise Case Studies'] },
    { path: '/case-studies', mustInclude: ['Real Solutions. Measurable Business Impact.'] },
    { path: '/careers', mustInclude: ['Careers at CoVision Infotech', 'Open Positions Across Our Practices.'] },
    { path: '/about', mustInclude: ['About CoVision Infotech', 'FAQPage'] },
    { path: '/contact', mustInclude: ['Consult with Lead Enterprise Architects', 'Submit Engineering Inquiry'] },
    { path: '/insights', mustInclude: ['Insights, Engineering Briefings', 'Technical Articles'] },
    { path: '/blog', mustInclude: ['Engineering Blog'] },
    { path: '/blog/living-technology-tanstack-start-poc', mustInclude: ['Engineering Living Technology with TanStack Start', '"@type":"BlogPosting"'] },
    { path: '/videos', mustInclude: ['Video Briefings'] },
    { path: '/resources', mustInclude: ['Engineering Resources'] },
    { path: '/authors/covision-editorial-team', mustInclude: ['CoVision Editorial Team'] },
    { path: '/categories/corporate-governance', mustInclude: ['Corporate &amp; Governance'] },
    { path: '/security', mustInclude: ['Security &amp; Trust', 'Responsible Disclosure'] },
    { path: '/legal/privacy-policy', mustInclude: ['Privacy Policy', 'CoVision Infotech Private Limited'] },
    { path: '/legal/cookie-notice', mustInclude: ['Cookie Notice', 'Global Privacy Control'] },
    { path: '/legal/terms-of-use', mustInclude: ['Terms of Use', 'Written Agreements Govern'] },
    { path: '/legal/accessibility-statement', mustInclude: ['Accessibility Statement', '(WCAG) 2.1 Level AA'] },
  ]

  for (const route of ssrRoutes) {
    const res = await fetch(`${WEB_URL}${route.path}`)
    assert.equal(res.status, 200, `Expected HTTP 200 on ${route.path}, got ${res.status}`)
    const html = await res.text()
    for (const token of route.mustInclude) {
      assert.ok(html.includes(token), `SSR HTML for ${route.path} missing "${token}"`)
    }
    assert.ok(!html.includes('+1 (415) 890-4820'), `Unverified phone leaked on ${route.path}`)
    assert.ok(!html.includes('cogni-media-web.vercel.app'), `Vercel sister URL leaked on ${route.path}`)
  }
  console.log(`[PASS] SSR HTML Check (${ssrRoutes.length} routes HTTP 200 + semantic SEO verified)`)
}

async function verifyNotFoundAndFeeds() {
  const notFoundPaths = [
    '/services/does-not-exist-service',
    '/case-studies/unpublished-or-missing-slug',
    '/saas/unpublished-or-missing-slug',
    '/blog/non-existent-post-999',
    '/legal/non-existent-policy-999',
  ]
  for (const p of notFoundPaths) {
    const res = await fetch(`${WEB_URL}${p}`)
    assert.equal(res.status, 404, `Expected HTTP 404 on ${p}, got ${res.status}`)
  }

  const sitemapRes = await fetch(`${WEB_URL}/sitemap.xml`)
  assert.equal(sitemapRes.status, 200)
  const sitemapXml = await sitemapRes.text()
  assert.ok(sitemapXml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'))
  assert.ok(sitemapXml.includes('/services/software-engineering'))
  assert.ok(sitemapXml.includes('/security'))
  assert.ok(!sitemapXml.includes('/legal/privacy-policy'), 'Draft legal route must stay out of sitemap')
  assert.ok(!sitemapXml.includes('/saas/unpublished-or-missing-slug'), 'Draft SaaS item must stay out of sitemap')
  assert.ok(!sitemapXml.includes('#services'), 'Hash URLs must stay out of sitemap')

  const robotsRes = await fetch(`${WEB_URL}/robots.txt`)
  assert.equal(robotsRes.status, 200)
  const robotsTxt = await robotsRes.text()
  for (const bot of ['GPTBot', 'PerplexityBot', 'ClaudeBot', 'Google-Extended', 'Sitemap:']) {
    assert.ok(robotsTxt.includes(bot), `robots.txt missing ${bot}`)
  }
  console.log('[PASS] 404 Isolation + Dynamic Sitemap.xml & AI-friendly Robots.txt')
}

async function verifyBrowserInteractions() {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()
    const hydrationErrors = []
    page.on('console', (m) => {
      if (m.type() === 'error' && /hydrat|did not match/i.test(m.text())) {
        hydrationErrors.push(m.text())
      }
    })
    page.on('pageerror', (e) => hydrationErrors.push(e.message))

    // 1. Legacy Hash Redirect + Non-Blocking Bottom Cookie Bar Acceptance
    await page.goto(`${WEB_URL}/#services`, { waitUntil: 'networkidle' })
    await page.waitForURL('**/services', { timeout: 5000 })
    assert.equal(new URL(page.url()).pathname, '/services', 'Legacy #services must redirect to /services')
    const acceptCookiesBtn = page.getByRole('button', { name: 'Accept All' })
    if (await acceptCookiesBtn.isVisible().catch(() => false)) {
      const overflowUnlocked = await page.evaluate(() => document.body.style.overflow !== 'hidden')
      assert.equal(overflowUnlocked, true, 'Bottom cookie bar must never block page access or scroll')
      await acceptCookiesBtn.click()
      await page.waitForFunction(
        () =>
          !document.querySelector('[aria-label="Cookie consent notice"]') &&
          !document.querySelector('[aria-labelledby="cookie-preferences-title"]'),
      )
    }

    await page.goto(`${WEB_URL}/about#section-anchor`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(300)
    assert.equal(new URL(page.url()).pathname, '/about', 'Genuine in-page #section-anchor must remain on /about')

    // 2. Global Search Modal open + Escape keyboard close & Practice Card Navigation on /services
    await page.goto(`${WEB_URL}/services`, { waitUntil: 'networkidle' })
    await page.locator('header button:has-text("Search")').click()
    await page.waitForSelector('[role="dialog"]')
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.querySelector('[role="dialog"]'))
    await page.locator('#capabilities-grid a[href="/services/software-engineering"]').first().click()
    await page.waitForURL('**/services/software-engineering')

    // 3. Direct Navigation, Refresh & Back/Forward History
    await page.goto(`${WEB_URL}/`, { waitUntil: 'networkidle' })
    await page.getByRole('link', { name: 'AI & Automation' }).first().click()
    await page.waitForURL('**/ai')
    await page.reload({ waitUntil: 'networkidle' })
    assert.equal(new URL(page.url()).pathname, '/ai')
    await page.goBack({ waitUntil: 'networkidle' })
    assert.equal(new URL(page.url()).pathname, '/')

    // 4. Real Contact Lead Submission & Newsletter Subscription
    const uniq = Date.now()
    await page.goto(`${WEB_URL}/contact`, { waitUntil: 'networkidle' })
    await page.fill('#lead-fullName', `Phase 5 E2E Verifier ${uniq}`)
    await page.fill('#lead-workEmail', `e2e-${uniq}@covision-test.example`)
    await page.fill('#lead-company', 'CoVision QA Harness')
    await page.fill('#lead-message', 'Automated Playwright verification of real Postgres lead persistence.')
    await page.locator('form input[type="checkbox"]').first().check()
    await page.getByRole('button', { name: /Submit Engineering Inquiry/i }).click()
    await page.waitForSelector('text=/Inquiry Persisted — Reference COV-/', { timeout: 10000 })

    const newsForm = page.locator('form').filter({
      has: page.getByRole('button', { name: /Subscribe to Briefings/i }),
    })
    await newsForm.locator('input[name="email"]').fill(`news-${uniq}@covision-test.example`)
    await newsForm.locator('input[type="checkbox"]').check()
    await newsForm.getByRole('button', { name: /Subscribe to Briefings/i }).click()
    await page.waitForSelector('text=/Subscription queued cleanly/', { timeout: 10000 })

    // 5. Broken Image Fallback Resilience (simulate media endpoint failure)
    await page.route('**/api/media/file/**', (route) => route.abort())
    await page.goto(`${WEB_URL}/`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(500)
    const visualPendingCount = await page.locator('text=Visual Pending').count()
    assert.ok(visualPendingCount >= 1, 'Expected accessible image fallback UI when hero media fails')

    // 6. Verify ZERO undefined/NaN/[object Object] text anywhere on primary routes
    for (const checkPath of ['/', '/services', '/ai', '/living-tech', '/about', '/contact']) {
      await page.goto(`${WEB_URL}${checkPath}`, { waitUntil: 'networkidle' })
      const bodyText = await page.evaluate(() => document.body.innerText || '')
      assert.equal(
        /\bundefined\b|\bNaN\b|\[object Object\]/.test(bodyText),
        false,
        `Malformed serialization string rendered in DOM on ${checkPath}`,
      )
    }

    assert.equal(hydrationErrors.length, 0, `Hydration/runtime errors: ${hydrationErrors.join('; ')}`)
    console.log('[PASS] Interactive E2E Browser Checks (Hash Redirect, Modal Escape, Navigation, Lead + Newsletter DB Persistence, Broken Image Fallback)')
    await context.close()
  } finally {
    await browser.close()
  }
}

async function run() {
  await verifySsrHtml()
  await verifyNotFoundAndFeeds()
  await verifyBrowserInteractions()
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
