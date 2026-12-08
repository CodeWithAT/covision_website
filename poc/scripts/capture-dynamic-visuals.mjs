import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('C:/Users/This pc/AppData/Roaming/npm/node_modules/playwright')

const OUT_DIR = path.resolve('tests/visual-baselines/dynamic')
fs.mkdirSync(OUT_DIR, { recursive: true })

const ROUTES = [
  { name: 'home', path: '/' },
  { name: 'services', path: '/services' },
  { name: 'saas', path: '/saas' },
  { name: 'ai', path: '/ai' },
  { name: 'living-tech', path: '/living-tech' },
  { name: 'clients', path: '/clients' },
  { name: 'about', path: '/about' },
  { name: 'contact', path: '/contact' },
  { name: 'insights', path: '/insights' },
]

const BASE_URL = process.env.PUBLIC_WEB_URL || 'http://localhost:8080'

async function run() {
  const telemetry = []
  const browser = await chromium.launch()
  try {
    for (const viewport of [
      { label: 'desktop', width: 1440, height: 900 },
      { label: 'mobile', width: 390, height: 844 },
    ]) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
      })
      const page = await context.newPage()

      for (const route of ROUTES) {
        const pageErrors = []
        const consoleErrors = []
        const onPageErr = (err) => pageErrors.push(err.message)
        const onConsole = (msg) => {
          if (msg.type() === 'error') {
            consoleErrors.push(msg.text())
          }
        }
        page.on('pageerror', onPageErr)
        page.on('console', onConsole)

        const url = `${BASE_URL}${route.path}`
        const resp = await page.goto(url, { waitUntil: 'networkidle' })
        await page.waitForTimeout(500)

        const metrics = await page.evaluate(() => ({
          title: document.title,
          h1Text: document.querySelector('h1')?.textContent?.trim() || null,
          scrollHeight: document.body.scrollHeight,
          horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
          bgColor: getComputedStyle(document.body).backgroundColor,
          headerHeight: document.querySelector('header')?.getBoundingClientRect().height || 0,
        }))

        const shotPath = path.join(OUT_DIR, `${viewport.label}-${route.name}.png`)
        await page.screenshot({ path: shotPath, fullPage: false })

        telemetry.push({
          viewport: viewport.label,
          view: route.name,
          url,
          httpStatus: resp?.status() || 0,
          screenshot: path.relative(process.cwd(), shotPath).replace(/\\/g, '/'),
          ...metrics,
          pageErrorCount: pageErrors.length,
          consoleErrorCount: consoleErrors.length,
          consoleErrors,
        })

        page.off('pageerror', onPageErr)
        page.off('console', onConsole)
      }

      await context.close()
    }
  } finally {
    await browser.close()
  }

  fs.writeFileSync(
    path.join(OUT_DIR, 'dynamic-telemetry.json'),
    JSON.stringify(telemetry, null, 2),
  )

  const broken = telemetry.filter(
    (t) =>
      t.httpStatus !== 200 ||
      t.horizontalOverflow ||
      t.pageErrorCount > 0 ||
      t.consoleErrorCount > 0 ||
      !t.h1Text,
  )
  console.log(
    JSON.stringify(
      {
        captured: telemetry.length,
        failures: broken.length,
        brokenDetails: broken,
      },
      null,
      2,
    ),
  )
  if (broken.length > 0) {
    process.exit(1)
  }
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
