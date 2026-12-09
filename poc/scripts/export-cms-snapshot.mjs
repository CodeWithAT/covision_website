import fs from 'node:fs'
import path from 'node:path'

const CMS_BASE = process.env.PUBLIC_CMS_URL || 'http://127.0.0.1:8081'
const SNAPSHOT_OUT = path.resolve('apps/web/src/server/cms/cms-snapshot.json')
const MEDIA_OUT_DIR = path.resolve('apps/web/public/cms-media')

const GLOBALS = [
  'website-settings',
  'navigation',
  'footer',
  'company-information',
  'global-seo-settings',
  'homepage',
]

const COLLECTIONS = [
  { slug: 'pages', query: 'depth=2&limit=250' },
  { slug: 'services', query: 'sort=sortOrder&depth=2&limit=100' },
  { slug: 'solutions', query: 'sort=sortOrder&depth=2&limit=100' },
  { slug: 'industries', query: 'sort=sortOrder&depth=2&limit=100' },
  { slug: 'technologies', query: 'sort=name&depth=1&limit=200' },
  { slug: 'saas-products', query: 'sort=sortOrder&depth=2&limit=100' },
  { slug: 'case-studies', query: 'sort=sortOrder&depth=2&limit=100' },
  { slug: 'clients', query: 'sort=name&depth=1&limit=200' },
  { slug: 'testimonials', query: 'depth=2&limit=100' },
  { slug: 'statistics', query: 'sort=sortOrder&depth=1&limit=100' },
  { slug: 'faqs', query: 'sort=sortOrder&depth=1&limit=100' },
  { slug: 'blog-posts', query: 'sort=-publishedAt&depth=2&limit=100' },
  { slug: 'articles', query: 'where[_status][equals]=published&sort=-publishedAt&depth=1&limit=100' },
  { slug: 'video-posts', query: 'sort=-publishedAt&depth=2&limit=100' },
  { slug: 'resources', query: 'sort=-updatedAt&depth=2&limit=100' },
  { slug: 'authors', query: 'depth=2&limit=100' },
  { slug: 'categories', query: 'sort=name&depth=1&limit=100' },
  { slug: 'redirects', query: 'where[isActive][equals]=true&limit=250' },
  { slug: 'media', query: 'limit=250' },
]

const EXTRA_MEDIA_FILENAMES = [
  'images_services_cloud_infrastructure_isometric.webp',
  'images_disciplines_software_engineering.webp',
  'images_services_data_analytics_hud.webp',
  'senior_image_catalog_11_Cybersecurity_and_SOC_01_enterprise_soc_operations_center.jpg',
]

function rewriteMediaPaths(value, discoveredFiles) {
  if (typeof value === 'string') {
    const match = value.match(/^\/api\/media\/file\/(.+)$/)
    if (match) {
      const fn = decodeURIComponent(match[1])
      if (!/^poc-pixel-/i.test(fn)) {
        discoveredFiles.add(fn)
        return `/cms-media/${match[1]}`
      }
    }
    return value
  }
  if (Array.isArray(value)) {
    return value.map((item) => rewriteMediaPaths(item, discoveredFiles))
  }
  if (value && typeof value === 'object') {
    const next = {}
    for (const [k, v] of Object.entries(value)) {
      next[k] = rewriteMediaPaths(v, discoveredFiles)
    }
    return next
  }
  return value
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`)
  }
  return res.json()
}

async function main() {
  const discoveredFiles = new Set(EXTRA_MEDIA_FILENAMES)
  const globals = {}
  const collections = {}

  for (const slug of GLOBALS) {
    const raw = await fetchJson(`${CMS_BASE}/api/globals/${slug}?depth=2`)
    globals[slug] = rewriteMediaPaths(raw, discoveredFiles)
  }

  for (const col of COLLECTIONS) {
    const raw = await fetchJson(`${CMS_BASE}/api/${col.slug}?${col.query}`)
    const docs = Array.isArray(raw?.docs) ? raw.docs : []
    const cleanedDocs =
      col.slug === 'media'
        ? docs.filter((d) => typeof d?.filename === 'string' && !/^poc-pixel-/i.test(d.filename))
        : docs
    collections[col.slug] = rewriteMediaPaths(cleanedDocs, discoveredFiles)
  }

  fs.mkdirSync(MEDIA_OUT_DIR, { recursive: true })
  let downloaded = 0
  let totalBytes = 0

  for (const fn of Array.from(discoveredFiles).sort()) {
    if (/^poc-pixel-/i.test(fn)) continue
    const encoded = encodeURIComponent(fn)
    const res = await fetch(`${CMS_BASE}/api/media/file/${encoded}`)
    if (!res.ok) {
      console.warn(`SKIP media ${fn}: HTTP ${res.status}`)
      continue
    }
    const buf = Buffer.from(await res.arrayBuffer())
    fs.writeFileSync(path.join(MEDIA_OUT_DIR, fn), buf)
    downloaded += 1
    totalBytes += buf.byteLength
  }

  const snapshot = {
    generatedAt: new Date().toISOString(),
    globals,
    collections,
  }

  fs.mkdirSync(path.dirname(SNAPSHOT_OUT), { recursive: true })
  fs.writeFileSync(SNAPSHOT_OUT, JSON.stringify(snapshot, null, 2))

  console.log(
    JSON.stringify({
      snapshotBytes: Buffer.byteLength(JSON.stringify(snapshot)),
      globals: Object.keys(globals),
      collectionCounts: Object.fromEntries(
        Object.entries(collections).map(([k, v]) => [k, v.length]),
      ),
      mediaFilesDownloaded: downloaded,
      mediaTotalMB: Number((totalBytes / 1048576).toFixed(2)),
    }),
  )
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
