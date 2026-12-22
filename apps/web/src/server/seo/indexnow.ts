import { writeStructuredLog } from '../observability/logger'

export const DEFAULT_INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow'
const MAX_URLS_PER_BATCH = 100

const NON_INDEXABLE_PATH_PREFIXES = ['/admin', '/preview', '/api', '/legal']

const COLLECTION_ROUTE_PREFIX: Record<string, string> = {
  'blog-posts': '/blog',
  articles: '/blog',
  'video-posts': '/videos',
  services: '/services',
  'saas-products': '/saas',
  'case-studies': '/case-studies',
  resources: '/resources',
  categories: '/categories',
  authors: '/authors',
}

export interface IndexNowConfig {
  enabled: boolean
  key: string | null
  endpoint: string
  publicBaseUrl: string
  host: string
}

export function resolveIndexNowConfig(): IndexNowConfig {
  const rawKey = (process.env.INDEXNOW_KEY || '').trim()
  const key = /^[a-zA-Z0-9-]{8,128}$/.test(rawKey) ? rawKey : null
  const enabledFlag = (process.env.INDEXNOW_ENABLED || 'true').trim().toLowerCase() !== 'false'
  const publicBaseUrl = (
    process.env.PUBLIC_WEB_URL ||
    process.env.CANONICAL_BASE_URL ||
    'https://covisioninfotech.com'
  )
    .trim()
    .replace(/\/+$/, '')

  let host = 'covisioninfotech.com'
  try {
    host = new URL(publicBaseUrl).host || host
  } catch {
    host = 'covisioninfotech.com'
  }

  return {
    enabled: Boolean(key && enabledFlag),
    key,
    endpoint: (process.env.INDEXNOW_ENDPOINT || DEFAULT_INDEXNOW_ENDPOINT).trim(),
    publicBaseUrl,
    host,
  }
}

export function isIndexablePublicPath(pathname: string): boolean {
  const normalized = pathname.trim()
  if (!normalized.startsWith('/')) return false
  if (normalized.includes('?') || normalized.includes('#')) return false
  return !NON_INDEXABLE_PATH_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`),
  )
}

export function buildIndexNowTargetUrls(options: {
  collection: string
  slug?: string | null
  event: 'publish' | 'unpublish' | 'delete' | 'global_update'
  publicBaseUrl: string
}): string[] {
  const base = options.publicBaseUrl.trim().replace(/\/+$/, '')
  const col = options.collection.trim().toLowerCase()
  const slug = options.slug?.trim().replace(/^\/+/, '')

  const paths = new Set<string>()

  if (options.event === 'global_update' || col === 'homepage') {
    paths.add('/')
    paths.add('/sitemap.xml')
  } else if (col === 'pages' && slug) {
    const pagePath = slug === 'home' ? '/' : `/${slug}`
    if (isIndexablePublicPath(pagePath)) {
      paths.add(pagePath)
    }
  } else if (col in COLLECTION_ROUTE_PREFIX) {
    const prefix = COLLECTION_ROUTE_PREFIX[col]
    paths.add(prefix)
    if (slug && !slug.startsWith('internal-')) {
      const candidate = `${prefix}/${slug}`
      if (isIndexablePublicPath(candidate)) {
        paths.add(candidate)
      }
    }
  }

  return Array.from(paths)
    .filter((p) => p === '/sitemap.xml' || isIndexablePublicPath(p))
    .slice(0, MAX_URLS_PER_BATCH)
    .map((p) => (p === '/' ? `${base}/` : `${base}${p}`))
}

export interface IndexNowSubmissionResult {
  attempted: boolean
  skippedReason?: string
  ok: boolean
  status?: number
  submittedCount: number
  submittedUrls: string[]
  error?: string
}

export async function submitIndexNowUrls(
  urls: string[],
  options?: {
    config?: IndexNowConfig
    correlationId?: string
    fetchImpl?: typeof fetch
  },
): Promise<IndexNowSubmissionResult> {
  const config = options?.config ?? resolveIndexNowConfig()
  const uniqueUrls = Array.from(new Set(urls)).slice(0, MAX_URLS_PER_BATCH)

  if (!config.enabled || !config.key) {
    return {
      attempted: false,
      skippedReason: 'INDEXNOW_UNCONFIGURED',
      ok: true,
      submittedCount: 0,
      submittedUrls: [],
    }
  }

  if (uniqueUrls.length === 0) {
    return {
      attempted: false,
      skippedReason: 'NO_INDEXABLE_URLS',
      ok: true,
      submittedCount: 0,
      submittedUrls: [],
    }
  }

  const keyLocation = `${config.publicBaseUrl}/${config.key}.txt`
  const payload = {
    host: config.host,
    key: config.key,
    keyLocation,
    urlList: uniqueUrls,
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 5000)

  try {
    const fetchFn = options?.fetchImpl ?? fetch
    const res = await fetchFn(config.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    if (!res.ok) {
      const msg = `IndexNow endpoint returned HTTP ${res.status}`
      writeStructuredLog('warn', 'seo.indexnow.failed', {
        correlationId: options?.correlationId,
        status: res.status,
        urlCount: uniqueUrls.length,
      })
      return {
        attempted: true,
        ok: false,
        status: res.status,
        submittedCount: uniqueUrls.length,
        submittedUrls: uniqueUrls,
        error: msg,
      }
    }

    writeStructuredLog('info', 'seo.indexnow.submitted', {
      correlationId: options?.correlationId,
      status: res.status,
      urlCount: uniqueUrls.length,
    })

    return {
      attempted: true,
      ok: true,
      status: res.status,
      submittedCount: uniqueUrls.length,
      submittedUrls: uniqueUrls,
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    const redactedMessage = config.key ? message.split(config.key).join('[REDACTED]') : message
    writeStructuredLog('warn', 'seo.indexnow.error', {
      correlationId: options?.correlationId,
      error: redactedMessage,
    })
    return {
      attempted: true,
      ok: false,
      submittedCount: uniqueUrls.length,
      submittedUrls: uniqueUrls,
      error: redactedMessage,
    }
  } finally {
    clearTimeout(timer)
  }
}
