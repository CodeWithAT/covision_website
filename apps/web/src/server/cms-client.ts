import crypto from 'node:crypto'
import { z } from 'zod'
import { formatMediaUrl } from '../lib/media-url'
import { BoundedTtlLruCache } from './cache/bounded-cache'

export interface LexicalAstNode {
  type?: string
  tag?: string
  listType?: 'bullet' | 'number'
  url?: string
  text?: string
  format?: number | string | null
  direction?: string | null
  indent?: number
  version?: number
  children?: LexicalAstNode[]
}

export const LexicalNodeSchema: z.ZodType<LexicalAstNode> = z.lazy(() =>
  z.object({
    type: z.string().optional(),
    tag: z.string().optional(),
    listType: z.enum(['bullet', 'number']).optional(),
    url: z.string().optional(),
    text: z.string().optional(),
    format: z.union([z.number(), z.string()]).nullable().optional(),
    direction: z.string().nullable().optional(),
    indent: z.number().optional(),
    version: z.number().optional(),
    children: z.array(LexicalNodeSchema).optional(),
  }).passthrough(),
)

export const CmsMediaSchema = z
  .object({
    id: z.union([z.number(), z.string()]),
    alt: z.string().default('CoVision media'),
    url: z.string().nullable().optional(),
    filename: z.string().nullable().optional(),
    mimeType: z.string().nullable().optional(),
  })
  .nullable()
  .optional()

export const CmsArticleSchema = z.object({
  id: z.union([z.number(), z.string()]),
  title: z.string(),
  slug: z.string(),
  excerpt: z.string(),
  content: z
    .object({
      root: LexicalNodeSchema.optional(),
    })
    .nullable()
    .optional(),
  coverImage: z.union([CmsMediaSchema, z.number(), z.string()]).nullable().optional(),
  authorName: z.string().default('CoVision Editorial Team'),
  publishedAt: z.string().nullable().optional(),
  updatedAt: z.string(),
  _status: z.enum(['draft', 'published']).optional(),
  seo: z
    .object({
      metaTitle: z.string(),
      metaDescription: z.string(),
      canonicalPath: z.string().nullable().optional(),
    })
    .optional(),
})

export type CmsArticle = z.infer<typeof CmsArticleSchema>

const PayloadListResponseSchema = z.object({
  docs: z.array(CmsArticleSchema),
  totalDocs: z.number().optional(),
})

const articleListCache = new BoundedTtlLruCache<CmsArticle[]>({
  maxEntries: 25,
  ttlMs: 60_000,
})
const articleBySlugCache = new BoundedTtlLruCache<CmsArticle | null>({
  maxEntries: 250,
  ttlMs: 60_000,
})
const cacheMetrics = {
  revalidations: 0,
  lastRevalidatedAt: null as string | null,
}

let cachedServiceToken: { token: string; expiresAt: number } | null = null

export function isStaticCmsFallbackEnabled(): boolean {
  return (
    !process.env.CMS_INTERNAL_URL &&
    (process.env.VERCEL === '1' || process.env.CMS_STATIC_FALLBACK === 'true')
  )
}

export function getCmsBaseUrl(): string {
  return process.env.CMS_INTERNAL_URL || 'http://127.0.0.1:3001'
}

export function getPublicCmsUrl(): string {
  if (process.env.PUBLIC_CMS_URL) return process.env.PUBLIC_CMS_URL
  return isStaticCmsFallbackEnabled() ? '/' : 'http://localhost:8081'
}

export function getPublicMediaBaseUrl(): string {
  if (process.env.PUBLIC_MEDIA_BASE_URL) return process.env.PUBLIC_MEDIA_BASE_URL
  return isStaticCmsFallbackEnabled() ? '/' : getPublicCmsUrl()
}

export function resolvePublicMediaUrl(article: CmsArticle): string | null {
  if (!article.coverImage || typeof article.coverImage !== 'object') return null
  return formatMediaUrl(article.coverImage.url, getPublicMediaBaseUrl())
}

export async function getCmsServiceJwt(): Promise<string> {
  const now = Date.now()
  if (cachedServiceToken && cachedServiceToken.expiresAt > now + 30_000) {
    return cachedServiceToken.token
  }

  const email = process.env.CMS_SERVICE_EMAIL
  const password = process.env.CMS_SERVICE_PASSWORD
  if (!email || !password) {
    throw new Error('CMS_SERVICE_EMAIL / CMS_SERVICE_PASSWORD missing in server runtime')
  }

  const res = await fetch(`${getCmsBaseUrl()}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })

  if (!res.ok) {
    throw new Error(`CMS service authentication failed with HTTP ${res.status}`)
  }

  const json = (await res.json()) as { token?: string; exp?: number }
  if (!json.token) {
    throw new Error('CMS service login did not return token')
  }

  cachedServiceToken = {
    token: json.token,
    expiresAt: json.exp ? json.exp * 1000 : now + 3_600_000,
  }
  return json.token
}

export async function fetchPublishedArticles(): Promise<{
  articles: CmsArticle[]
  cacheStatus: 'HIT' | 'MISS'
  metrics: ReturnType<typeof getCacheDiagnostics>
}> {
  const key = 'published:list'
  const cached = articleListCache.get(key)
  if (cached.hit) {
    return { articles: cached.value, cacheStatus: 'HIT', metrics: getCacheDiagnostics() }
  }

  const url = `${getCmsBaseUrl()}/api/articles?where[_status][equals]=published&sort=-publishedAt&depth=1&limit=50`
  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!res.ok) {
    throw new Error(`CMS list fetch failed: HTTP ${res.status}`)
  }

  const parsed = PayloadListResponseSchema.parse(await res.json())
  const publishedOnly = parsed.docs.filter((doc) => doc._status === 'published')
  articleListCache.set(key, publishedOnly)
  return { articles: publishedOnly, cacheStatus: 'MISS', metrics: getCacheDiagnostics() }
}

export async function fetchPublishedArticleBySlug(slug: string): Promise<{
  article: CmsArticle | null
  cacheStatus: 'HIT' | 'MISS'
}> {
  const cached = articleBySlugCache.get(slug)
  if (cached.hit) {
    return { article: cached.value, cacheStatus: 'HIT' }
  }

  const encodedSlug = encodeURIComponent(slug)
  const url = `${getCmsBaseUrl()}/api/articles?where[slug][equals]=${encodedSlug}&where[_status][equals]=published&depth=1&limit=1`
  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!res.ok) {
    throw new Error(`CMS slug fetch failed: HTTP ${res.status}`)
  }

  const parsed = PayloadListResponseSchema.parse(await res.json())
  const candidate = parsed.docs[0] ?? null
  const article = candidate && candidate._status === 'published' ? candidate : null
  articleBySlugCache.set(slug, article)
  return { article, cacheStatus: 'MISS' }
}

export async function fetchDraftArticleForPreview(slug: string): Promise<CmsArticle | null> {
  const jwt = await getCmsServiceJwt()
  const encodedSlug = encodeURIComponent(slug)
  const url = `${getCmsBaseUrl()}/api/articles?where[slug][equals]=${encodedSlug}&draft=true&depth=1&limit=1`
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      Authorization: `JWT ${jwt}`,
    },
  })

  if (!res.ok) {
    throw new Error(`CMS draft preview fetch failed: HTTP ${res.status}`)
  }

  const parsed = PayloadListResponseSchema.parse(await res.json())
  return parsed.docs[0] ?? null
}

export async function proxyCmsPreviewMerge(params: {
  apiPath: string
  endpoint: string
  payload: Record<string, unknown>
  publicCmsOrigin: string
}): Promise<Record<string, unknown>> {
  const jwt = await getCmsServiceJwt()
  const targetUrl = `${getCmsBaseUrl()}${params.apiPath}/${params.endpoint}`
  const res = await fetch(targetUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Payload-HTTP-Method-Override': 'GET',
      Authorization: `JWT ${jwt}`,
    },
    body: JSON.stringify(params.payload),
  })

  if (!res.ok) {
    throw new Error(`CMS preview merge proxy failed: HTTP ${res.status}`)
  }

  const merged = (await res.json()) as Record<string, unknown>
  return merged
}

export function verifyWebhookSignature(rawBody: string, timestampHeader: string | null, signatureHeader: string | null): boolean {
  const secret = process.env.CMS_WEBHOOK_SECRET
  if (!secret || !timestampHeader || !signatureHeader) return false

  const tsNum = Number(timestampHeader)
  if (!Number.isFinite(tsNum)) return false
  const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - tsNum)
  if (ageSeconds > 300) return false

  const expectedHex = crypto
    .createHmac('sha256', secret)
    .update(`${timestampHeader}.${rawBody}`)
    .digest('hex')

  const a = Buffer.from(signatureHeader, 'utf8')
  const b = Buffer.from(expectedHex, 'utf8')
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

export function invalidateArticleCache(slug?: string): { invalidatedAll: boolean; slug?: string } {
  articleListCache.clear()
  if (slug) {
    articleBySlugCache.delete(slug)
  } else {
    articleBySlugCache.clear()
  }
  cacheMetrics.revalidations += 1
  cacheMetrics.lastRevalidatedAt = new Date().toISOString()
  return { invalidatedAll: !slug, slug }
}

export function getCacheDiagnostics() {
  const listMetrics = articleListCache.getMetrics()
  const slugMetrics = articleBySlugCache.getMetrics()
  return {
    listEntries: listMetrics.entries,
    slugEntries: slugMetrics.entries,
    hits: listMetrics.hits + slugMetrics.hits,
    misses: listMetrics.misses + slugMetrics.misses,
    expirations: listMetrics.expirations + slugMetrics.expirations,
    evictions: listMetrics.evictions + slugMetrics.evictions,
    revalidations: cacheMetrics.revalidations,
    lastRevalidatedAt: cacheMetrics.lastRevalidatedAt,
  }
}
