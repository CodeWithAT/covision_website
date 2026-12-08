import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('C:/Users/This pc/AppData/Roaming/npm/node_modules/playwright')

const OUT_DIR = path.resolve('tests/visual-forensics')
const LIVE_DIR = path.join(OUT_DIR, 'live')
const CURRENT_DIR = path.join(OUT_DIR, 'current')
fs.mkdirSync(LIVE_DIR, { recursive: true })
fs.mkdirSync(CURRENT_DIR, { recursive: true })

const LIVE_BASE = process.env.LIVE_SITE_URL || 'https://covisioninfotech.com'
const CURRENT_BASE = process.env.CURRENT_SITE_URL || 'http://localhost:8080'

const VIEWPORTS = [
  { label: 'desktop', width: 1440, height: 900 },
  { label: 'tablet', width: 768, height: 1024 },
  { label: 'mobile', width: 390, height: 844 },
]

const PAGES = [
  { name: 'home', livePath: '/', currentPath: '/' },
  { name: 'services', livePath: '/#services', currentPath: '/services' },
  { name: 'saas', livePath: '/#saas', currentPath: '/saas' },
  { name: 'ai', livePath: '/#ai', currentPath: '/ai' },
  { name: 'living-tech', livePath: '/#living-tech', currentPath: '/living-tech' },
  { name: 'clients', livePath: '/#clients', currentPath: '/clients' },
  { name: 'about', livePath: '/#about', currentPath: '/about' },
  { name: 'contact', livePath: '/#contact', currentPath: '/contact' },
]

async function collectPageTelemetry(page) {
  return page.evaluate(async () => {
    await document.fonts.ready
    const loadedFonts = [...document.fonts]
      .filter((f) => f.status === 'loaded')
      .map((f) => `${f.family}:${f.weight}`)
    const uniqueFonts = [...new Set(loadedFonts)]

    const stylePick = (el) => {
      if (!el) return null
      const cs = getComputedStyle(el)
      return {
        fontFamily: cs.fontFamily,
        fontSize: cs.fontSize,
        fontWeight: cs.fontWeight,
        lineHeight: cs.lineHeight,
        color: cs.color,
        backgroundColor: cs.backgroundColor,
      }
    }

    const bodyText = document.body?.innerText || ''
    const anomalyMatches = [...bodyText.matchAll(/.{0,35}(?:\bundefined\b|\bNaN\b|\[object Object\]).{0,35}/gi)].map((m) =>
      m[0].replace(/\s+/g, ' ').trim(),
    )

    const imgs = [...document.querySelectorAll('img')]
    const brokenImages = imgs
      .filter((img) => img.complete && img.naturalWidth === 0)
      .map((img) => img.getAttribute('src') || img.alt || 'unknown')

    const headerRect = document.querySelector('header')?.getBoundingClientRect()
    const footerRect = document.querySelector('footer')?.getBoundingClientRect()

    const headings = [...document.querySelectorAll('h1, h2, h3')]
      .map((el) => `${el.tagName}: ${el.textContent?.replace(/\s+/g, ' ').trim() || ''}`)
      .filter((s) => s.length > 4)
      .slice(0, 30)

    return {
      title: document.title,
      h1Text: document.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim() || null,
      loadedFonts: uniqueFonts,
      styles: {
        body: stylePick(document.body),
        h1: stylePick(document.querySelector('h1')),
        h2: stylePick(document.querySelector('h2')),
        header: stylePick(document.querySelector('header > div') || document.querySelector('header')),
        footer: stylePick(document.querySelector('footer')),
      },
      scrollHeight: document.body.scrollHeight,
      horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      headerHeight: headerRect ? Math.round(headerRect.height) : 0,
      footerHeight: footerRect ? Math.round(footerRect.height) : 0,
      imageCount: imgs.length,
      brokenImagesCount: brokenImages.length,
      brokenImages,
      anomalyCount: anomalyMatches.length,
      anomalySamples: anomalyMatches.slice(0, 15),
      headings,
    }
  })
}

async function scrollRevealPass(page) {
  const totalHeight = await page.evaluate(() => document.body.scrollHeight)
  const step = 750
  for (let y = 0; y < totalHeight; y += step) {
    await page.evaluate((pos) => window.scrollTo(0, pos), y)
    await page.waitForTimeout(120)
  }
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(350)
}

async function captureTarget({ browser, label, baseUrl, outDir }) {
  const results = []
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      ignoreHTTPSErrors: true,
    })
    const page = await context.newPage()

    for (const p of PAGES) {
      const pageErrors = []
      const consoleErrors = []
      const failedRequests = []

      const onPageErr = (err) => pageErrors.push(err.message)
      const onConsole = (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text())
      }
      const onResponse = (res) => {
        if (res.status() >= 400) {
          failedRequests.push(`${res.status()} ${res.url()}`)
        }
      }

      page.on('pageerror', onPageErr)
      page.on('console', onConsole)
      page.on('response', onResponse)

      const url = `${baseUrl}${label === 'live' ? p.livePath : p.currentPath}`
      console.log(`  [${label}] ${vp.label} -> ${p.name} (${url})`)
      let httpStatus = 0
      try {
        const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 })
        httpStatus = resp?.status() || 0
        await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {})
      } catch (err) {
        pageErrors.push(`Navigation failed: ${err.message}`)
      }
      await page.waitForTimeout(900)

      // Top viewport capture
      const topShot = path.join(outDir, `${vp.label}-${p.name}.png`)
      await page.screenshot({ path: topShot, fullPage: false })

      // Scroll through page once so lazy images & reveal animations settle cleanly
      await scrollRevealPass(page)

      const telemetry = await collectPageTelemetry(page)

      // Extra desktop mid/footer/full captures for key pages
      if (vp.label === 'desktop' && p.name === 'home') {
        await page.screenshot({
          path: path.join(outDir, `${vp.label}-home-full.png`),
          fullPage: true,
        })
        await page.evaluate(() => window.scrollTo(0, 1200))
        await page.waitForTimeout(500)
        await page.screenshot({
          path: path.join(outDir, `${vp.label}-home-mid1.png`),
          fullPage: false,
        })
        await page.evaluate(() => window.scrollTo(0, 2900))
        await page.waitForTimeout(500)
        await page.screenshot({
          path: path.join(outDir, `${vp.label}-home-mid2.png`),
          fullPage: false,
        })
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
        await page.waitForTimeout(500)
        await page.screenshot({
          path: path.join(outDir, `${vp.label}-home-footer.png`),
          fullPage: false,
        })
        await page.evaluate(() => window.scrollTo(0, 0))
      }

      if (vp.label === 'desktop' && p.name === 'services') {
        await page.evaluate(() => window.scrollTo(0, 750))
        await page.waitForTimeout(500)
        await page.screenshot({
          path: path.join(outDir, `${vp.label}-services-scrolled.png`),
          fullPage: false,
        })
        await page.screenshot({
          path: path.join(outDir, `${vp.label}-services-full.png`),
          fullPage: true,
        })
        // Try opening interactive service detail modal if button exists
        try {
          const btn = page
            .locator('button:has-text("Full Capability Specs"), button:has-text("Inspect Specs"), button:has-text("Full Architecture Dossier")')
            .first()
          if (await btn.isVisible({ timeout: 1500 })) {
            await btn.click()
            await page.waitForTimeout(450)
            await page.screenshot({
              path: path.join(outDir, `${vp.label}-services-modal.png`),
              fullPage: false,
            })
          }
        } catch {
          // optional check
        }
      }

      if (vp.label === 'desktop' && ['ai', 'about', 'living-tech', 'contact'].includes(p.name)) {
        await page.screenshot({
          path: path.join(outDir, `${vp.label}-${p.name}-full.png`),
          fullPage: true,
        })
      }

      results.push({
        target: label,
        viewport: vp.label,
        page: p.name,
        url,
        httpStatus,
        screenshot: path.relative(process.cwd(), topShot).replace(/\\/g, '/'),
        ...telemetry,
        pageErrorCount: pageErrors.length,
        pageErrors,
        consoleErrorCount: consoleErrors.length,
        consoleErrors: consoleErrors.slice(0, 10),
        failedRequestsCount: failedRequests.length,
        failedRequests: failedRequests.slice(0, 10),
      })

      page.off('pageerror', onPageErr)
      page.off('console', onConsole)
      page.off('response', onResponse)
    }

    await context.close()
  }
  return results
}

async function main() {
  const onlyCurrent = process.argv.includes('--current-only') || process.argv.includes('--post-only')
  const postOnly = process.argv.includes('--post-only')
  const targetOutDir = postOnly ? path.join(OUT_DIR, 'post-restoration') : CURRENT_DIR
  fs.mkdirSync(targetOutDir, { recursive: true })
  const browser = await chromium.launch()
  const report = { capturedAt: new Date().toISOString(), live: [], current: [] }

  try {
    if (!onlyCurrent) {
      console.log(`Capturing LIVE baseline from ${LIVE_BASE} ...`)
      report.live = await captureTarget({
        browser,
        label: 'live',
        baseUrl: LIVE_BASE,
        outDir: LIVE_DIR,
      })
    }

    console.log(
      `Capturing ${postOnly ? 'POST-RESTORATION' : 'CURRENT'} dynamic implementation from ${CURRENT_BASE} ...`,
    )
    report.current = await captureTarget({
      browser,
      label: postOnly ? 'post-restoration' : 'current',
      baseUrl: CURRENT_BASE,
      outDir: targetOutDir,
    })
  } finally {
    await browser.close()
  }

  const reportName = postOnly ? 'post-restoration-report.json' : 'forensic-report.json'
  fs.writeFileSync(path.join(OUT_DIR, reportName), JSON.stringify(report, null, 2))

  const summarize = (list) =>
    list.map((r) => ({
      vp: r.viewport,
      page: r.page,
      status: r.httpStatus,
      h1: r.h1Text?.slice(0, 48),
      h1Font: r.styles?.h1?.fontFamily?.split(',')[0],
      h1Size: r.styles?.h1?.fontSize,
      scrollH: r.scrollHeight,
      overflow: r.horizontalOverflow,
      brokenImgs: r.brokenImagesCount,
      anomalies: r.anomalyCount,
      errs: r.pageErrorCount + r.consoleErrorCount,
    }))

  if (report.live.length > 0) {
    console.log('\n=== LIVE SITE SUMMARY ===')
    console.table(summarize(report.live))
  }
  console.log('\n=== CURRENT DYNAMIC SITE SUMMARY ===')
  console.table(summarize(report.current))
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
