import {
  AuthorSchema,
  BlogPostSchema,
  CaseStudySchema,
  CategorySchema,
  ClientSchema,
  CmsMediaSchema,
  CompanyInformationGlobalSchema,
  FaqSchema,
  FooterGlobalSchema,
  GlobalSeoSettingsSchema,
  HomepageGlobalSchema,
  IndustrySchema,
  isPubliclyRenderable,
  isSafeHttpOrRelativeUrl,
  NavigationGlobalSchema,
  normalizeServiceSlug,
  PageSchema,
  ResourceSchema,
  SaaSProductSchema,
  ServiceSchema,
  SolutionSchema,
  StatisticSchema,
  TechnologySchema,
  TestimonialSchema,
  VideoPostSchema,
  WebsiteSettingsGlobalSchema,
  type AuthorDto,
  type BlogPostDto,
  type CaseStudyDto,
  type CategoryDto,
  type ClientDto,
  type CmsMedia,
  type CompanyInformationGlobalDto,
  type FaqDto,
  type FooterGlobalDto,
  type GlobalSeoSettingsDto,
  type HomepageGlobalDto,
  type IndustryDto,
  type NavigationGlobalDto,
  type PageDto,
  type ResourceDto,
  type SaaSProductDto,
  type ServiceDto,
  type SolutionDto,
  type StatisticDto,
  type TechnologyDto,
  type TestimonialDto,
  type VideoPostDto,
  type WebsiteSettingsGlobalDto,
} from '@covision/shared'
import {
  filterPublicTechnologies,
  sanitizeCaseStudyDtoForPublic,
  sanitizeClientDtoForPublic,
  sanitizeIndustryDtoForPublic,
  sanitizePageDtoForPublic,
  sanitizePublicClaimText,
  sanitizeRichTextDoc,
  sanitizeSectionBlocks,
  sanitizeServiceDtoForPublic,
  sanitizeTestimonialDtoForPublic,
} from '../../lib/credibility-governance'
import { BoundedTtlLruCache } from '../cache/bounded-cache'
import {
  getCmsBaseUrl,
  getPublicCmsUrl,
  getPublicMediaBaseUrl,
  isStaticCmsFallbackEnabled,
} from '../cms-client'
import { resolveStaticCmsPath } from './static-snapshot'
import { writeStructuredLog } from '../observability/logger'

export interface CmsRedirectRule {
  sourcePath: string
  destinationUrl: string
  statusCode: 301 | 302 | 307 | 308
  isActive: boolean
}

export interface SiteChromeGlobals {
  websiteSettings: WebsiteSettingsGlobalDto | null
  navigation: NavigationGlobalDto | null
  footer: FooterGlobalDto | null
  companyInfo: CompanyInformationGlobalDto | null
  globalSeo: GlobalSeoSettingsDto | null
  publicMediaBaseUrl: string
  publicCmsUrl: string
  cmsUnavailable: boolean
}

interface CmsFetchResult<T> {
  ok: boolean
  data: T | null
  cmsUnavailable: boolean
}

const contentCache = new BoundedTtlLruCache<unknown>({
  maxEntries: 350,
  ttlMs: 60_000,
})

const CONTENT_DEP_KEYS = ['chrome:globals', 'homepage:bundle', 'insights:hub', 'sitemap:entries']

export function invalidateContentCache(collection: string, slug?: string): { clearedPrefix: string } {
  const prefix = slug ? `${collection}:${slug}` : `${collection}:`
  contentCache.deleteByPrefix(`${collection}:`)
  if (collection === 'redirects') {
    contentCache.delete('redirects:all')
  }
  if (collection.startsWith('globals') || collection === 'homepage') {
    contentCache.deleteByPrefix('globals:')
  }
  for (const key of CONTENT_DEP_KEYS) {
    contentCache.deleteByPrefix(key)
  }
  return { clearedPrefix: prefix }
}

async function fetchCmsJson<T>(
  pathWithQuery: string,
  cacheKey: string,
  correlationId?: string,
): Promise<CmsFetchResult<T>> {
  const hit = contentCache.get(cacheKey)
  if (hit.hit) {
    return { ok: true, data: hit.value as T, cmsUnavailable: false }
  }

  if (isStaticCmsFallbackEnabled()) {
    const resolved = resolveStaticCmsPath(pathWithQuery)
    if (resolved.ok && resolved.data !== null) {
      contentCache.set(cacheKey, resolved.data)
    }
    return {
      ok: resolved.ok,
      data: resolved.data as T | null,
      cmsUnavailable: false,
    }
  }

  const headers: Record<string, string> = { Accept: 'application/json' }
  if (correlationId) {
    headers['x-correlation-id'] = correlationId
  }

  const maxAttempts = 2
  let lastErrorMsg = 'Unknown CMS fetch error'
  let lastWas5xx = false

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8500)

    try {
      const response = await fetch(`${getCmsBaseUrl()}${pathWithQuery}`, {
        headers,
        signal: controller.signal,
      })
      if (!response.ok) {
        lastWas5xx = response.status >= 500
        lastErrorMsg = `HTTP ${response.status}`
        writeStructuredLog('warn', 'cms.fetch.non_ok', {
          path: pathWithQuery,
          status: response.status,
          attempt,
          correlationId,
        })
        if (lastWas5xx && attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 200))
          continue
        }
        return {
          ok: false,
          data: null,
          cmsUnavailable: lastWas5xx,
        }
      }
      const json = (await response.json()) as T
      contentCache.set(cacheKey, json)
      return { ok: true, data: json, cmsUnavailable: false }
    } catch (error) {
      lastErrorMsg = error instanceof Error ? error.message : String(error)
      writeStructuredLog('error', 'cms.fetch.error', {
        path: pathWithQuery,
        attempt,
        correlationId,
        error: lastErrorMsg,
      })
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 200))
        continue
      }
      return { ok: false, data: null, cmsUnavailable: true }
    } finally {
      clearTimeout(timer)
    }
  }

  return { ok: false, data: null, cmsUnavailable: true }
}

interface SafeSchema<TOut> {
  safeParse: (
    input: unknown,
  ) =>
    | { success: true; data: TOut }
    | { success: false; error: { issues: unknown[] } }
}

async function fetchCollectionList<TOut>(
  collectionSlug: string,
  schema: SafeSchema<TOut>,
  options: {
    query?: string
    cacheKey: string
    requireVerified?: boolean
    correlationId?: string
  },
): Promise<{ docs: TOut[]; cmsUnavailable: boolean }> {
  const qs = options.query ? `?${options.query}` : ''
  const result = await fetchCmsJson<{ docs?: unknown[] }>(
    `/api/${collectionSlug}${qs}`,
    `${collectionSlug}:${options.cacheKey}`,
    options.correlationId,
  )

  if (!result.ok || !Array.isArray(result.data?.docs)) {
    return { docs: [], cmsUnavailable: result.cmsUnavailable }
  }

  const parsedDocs: TOut[] = []
  for (const rawDoc of result.data.docs) {
    const parsed = schema.safeParse(rawDoc)
    if (!parsed.success) {
      writeStructuredLog('warn', 'cms.schema.parse_warning', {
        collection: collectionSlug,
        issues: parsed.error.issues.slice(0, 3),
      })
      continue
    }
    const candidate = parsed.data as Record<string, unknown>
    if (
      !isPubliclyRenderable(candidate, {
        requireVerified: options.requireVerified,
      })
    ) {
      continue
    }
    parsedDocs.push(parsed.data)
  }

  return { docs: parsedDocs, cmsUnavailable: false }
}

function sanitizeNavigationGlobal(raw: NavigationGlobalDto | null): NavigationGlobalDto | null {
  if (!raw) return null
  return {
    ...raw,
    primaryItems: (raw.primaryItems || []).map((item) => ({
      ...item,
      children: (item.children || []).map((child) => ({
        ...child,
        summary: child.summary ? sanitizePublicClaimText(child.summary) : child.summary,
      })),
    })),
  }
}

function sanitizeCompanyInfo(raw: CompanyInformationGlobalDto | null): CompanyInformationGlobalDto | null {
  if (!raw) return null
  return {
    ...raw,
    secondaryEmails: (raw.secondaryEmails || []).filter((e) => e.verificationStatus === 'VERIFIED'),
    phones: (raw.phones || []).filter((p) => p.verificationStatus === 'VERIFIED'),
    offices: (raw.offices || []).filter((o) => o.verificationStatus === 'VERIFIED'),
    regionalHubs: (raw.regionalHubs || []).filter((r) => r.verificationStatus === 'VERIFIED'),
    slaCommitments: (raw.slaCommitments || []).filter((s) => s.verificationStatus === 'VERIFIED'),
    socialProfiles: (raw.socialProfiles || []).filter((s) => s.verificationStatus === 'VERIFIED'),
  }
}

function sanitizeService(doc: ServiceDto): ServiceDto {
  const filteredRelated = (doc.relatedCaseStudies || []).filter(
    (cs) => cs && typeof cs === 'object' && isPubliclyRenderable(cs, { requireVerified: true }),
  )
  return sanitizeServiceDtoForPublic({ ...doc, relatedCaseStudies: filteredRelated }, true)
}

function sanitizeIndustry(doc: IndustryDto): IndustryDto {
  return sanitizeIndustryDtoForPublic(doc)
}

export async function fetchCmsRedirects(correlationId?: string): Promise<CmsRedirectRule[]> {
  const result = await fetchCmsJson<{
    docs?: Array<{
      sourcePath?: string
      destinationUrl?: string
      statusCode?: string | number
      isActive?: boolean
    }>
  }>('/api/redirects?where[isActive][equals]=true&limit=250', 'redirects:all', correlationId)

  if (!result.data?.docs) return []

  const rules: CmsRedirectRule[] = []
  for (const row of result.data.docs) {
    if (!row.sourcePath || !row.destinationUrl || row.isActive === false) continue
    if (!isSafeHttpOrRelativeUrl(row.destinationUrl)) continue
    const parsedCode = Number(row.statusCode || 301)
    const statusCode =
      parsedCode === 301 || parsedCode === 302 || parsedCode === 307 || parsedCode === 308
        ? parsedCode
        : 301
    rules.push({
      sourcePath: row.sourcePath,
      destinationUrl: row.destinationUrl,
      statusCode,
      isActive: true,
    })
  }
  return rules
}

const BUILTIN_CANONICAL_REDIRECTS: Record<string, string> = {
  '/living-technology': '/living-tech',
  '/ecommerce': '/ai',
  '/ecommerce-suite': '/ai',
  '/saas-platforms': '/saas',
  '/ai-automation': '/ai',
}

export async function lookupCmsRedirect(
  requestPath: string,
  correlationId?: string,
): Promise<{ destinationUrl: string; statusCode: 301 | 302 | 307 | 308 } | null> {
  const normalizedRaw = requestPath.trim()
  if (!normalizedRaw.startsWith('/') || normalizedRaw.startsWith('//')) return null
  const normalized = normalizedRaw.length > 1 ? normalizedRaw.replace(/\/+$/, '') : normalizedRaw
  const rules = await fetchCmsRedirects(correlationId)
  const hit = rules.find((r) => r.sourcePath === normalized || r.sourcePath === normalizedRaw)
  if (hit) {
    return {
      destinationUrl: hit.destinationUrl,
      statusCode: hit.statusCode,
    }
  }
  const builtInTarget = BUILTIN_CANONICAL_REDIRECTS[normalized.toLowerCase()]
  if (builtInTarget) {
    return {
      destinationUrl: builtInTarget,
      statusCode: 301,
    }
  }
  return null
}

export async function fetchCmsGlobal<T>(
  globalSlug: string,
  correlationId?: string,
): Promise<T | null> {
  const res = await fetchCmsJson<T>(
    `/api/globals/${encodeURIComponent(globalSlug)}?depth=2`,
    `globals:${globalSlug}`,
    correlationId,
  )
  return res.data
}

export async function fetchSiteChromeGlobals(correlationId?: string): Promise<SiteChromeGlobals> {
  const [wsRes, navRes, footerRes, companyRes, seoRes] = await Promise.all([
    fetchCmsJson<unknown>('/api/globals/website-settings?depth=2', 'globals:website-settings', correlationId),
    fetchCmsJson<unknown>('/api/globals/navigation?depth=2', 'globals:navigation', correlationId),
    fetchCmsJson<unknown>('/api/globals/footer?depth=2', 'globals:footer', correlationId),
    fetchCmsJson<unknown>('/api/globals/company-information?depth=2', 'globals:company-information', correlationId),
    fetchCmsJson<unknown>('/api/globals/global-seo-settings?depth=2', 'globals:global-seo-settings', correlationId),
  ])

  const wsParsed = wsRes.data ? WebsiteSettingsGlobalSchema.safeParse(wsRes.data) : null
  const navParsed = navRes.data ? NavigationGlobalSchema.safeParse(navRes.data) : null
  const footerParsed = footerRes.data ? FooterGlobalSchema.safeParse(footerRes.data) : null
  const companyParsed = companyRes.data ? CompanyInformationGlobalSchema.safeParse(companyRes.data) : null
  const seoParsed = seoRes.data ? GlobalSeoSettingsSchema.safeParse(seoRes.data) : null

  return {
    websiteSettings: wsParsed?.success ? wsParsed.data : null,
    navigation: navParsed?.success ? sanitizeNavigationGlobal(navParsed.data) : null,
    footer: footerParsed?.success ? footerParsed.data : null,
    companyInfo: companyParsed?.success ? sanitizeCompanyInfo(companyParsed.data) : null,
    globalSeo: seoParsed?.success ? seoParsed.data : null,
    publicMediaBaseUrl: getPublicMediaBaseUrl(),
    publicCmsUrl: getPublicCmsUrl(),
    cmsUnavailable:
      wsRes.cmsUnavailable ||
      navRes.cmsUnavailable ||
      footerRes.cmsUnavailable ||
      companyRes.cmsUnavailable ||
      seoRes.cmsUnavailable,
  }
}

export async function fetchPublishedHomepageGlobal(
  correlationId?: string,
): Promise<{ homepage: HomepageGlobalDto | null; cmsUnavailable: boolean }> {
  const res = await fetchCmsJson<unknown>(
    '/api/globals/homepage?depth=2',
    'globals:homepage',
    correlationId,
  )
  if (!res.data) {
    return { homepage: null, cmsUnavailable: res.cmsUnavailable }
  }
  const parsed = HomepageGlobalSchema.safeParse(res.data)
  if (!parsed.success) {
    writeStructuredLog('warn', 'cms.homepage.parse_warning', {
      issues: parsed.error.issues.slice(0, 3),
    })
    return { homepage: null, cmsUnavailable: false }
  }
  const data = parsed.data
  const cleanFeaturedServices = Array.isArray(data.featuredServices)
    ? data.featuredServices.map((srv) =>
        typeof srv === 'object' && srv !== null ? sanitizeService(srv) : srv,
      )
    : data.featuredServices
  const cleanFeaturedStudies = Array.isArray(data.featuredCaseStudies)
    ? data.featuredCaseStudies.map((item) =>
        typeof item === 'object' && item !== null ? sanitizeCaseStudyDtoForPublic(item) : item,
      )
    : data.featuredCaseStudies
  const cleanSections = Array.isArray(data.sections)
    ? sanitizeSectionBlocks(data.sections as Array<Record<string, unknown>>)
    : data.sections
  return {
    homepage: {
      ...data,
      featuredServices: cleanFeaturedServices,
      featuredCaseStudies: cleanFeaturedStudies,
      sections: cleanSections,
    },
    cmsUnavailable: false,
  }
}

export async function fetchPublishedPageBySlug(
  slug: string,
  correlationId?: string,
): Promise<{ page: PageDto | null; cmsUnavailable: boolean }> {
  const cleanSlug = slug.trim().toLowerCase()
  const { docs, cmsUnavailable } = await fetchCollectionList('pages', PageSchema, {
    query: `where[slug][equals]=${encodeURIComponent(cleanSlug)}&depth=2&limit=5`,
    cacheKey: `slug:${cleanSlug}`,
    correlationId,
  })
  const activePage = docs.find((p) => p.pageType !== 'archive') ?? null
  return { page: activePage ? sanitizePageDtoForPublic(activePage) : null, cmsUnavailable }
}

export async function fetchPublishedServices(
  correlationId?: string,
): Promise<{ services: ServiceDto[]; cmsUnavailable: boolean }> {
  const { docs, cmsUnavailable } = await fetchCollectionList('services', ServiceSchema, {
    query: 'sort=sortOrder&depth=2&limit=50',
    cacheKey: 'list:all',
    correlationId,
  })
  return { services: docs.map(sanitizeService), cmsUnavailable }
}

export async function fetchPublishedServiceBySlug(
  rawSlug: string,
  correlationId?: string,
): Promise<{ service: ServiceDto | null; normalizedSlug: string; cmsUnavailable: boolean }> {
  const normalizedSlug = normalizeServiceSlug(rawSlug)
  const { docs, cmsUnavailable } = await fetchCollectionList('services', ServiceSchema, {
    query: `where[slug][equals]=${encodeURIComponent(normalizedSlug)}&depth=2&limit=1`,
    cacheKey: `slug:${normalizedSlug}`,
    correlationId,
  })
  return {
    service: docs[0] ? sanitizeService(docs[0]) : null,
    normalizedSlug,
    cmsUnavailable,
  }
}

export async function fetchPublishedSolutions(
  correlationId?: string,
): Promise<{ solutions: SolutionDto[]; cmsUnavailable: boolean }> {
  const { docs, cmsUnavailable } = await fetchCollectionList('solutions', SolutionSchema, {
    query: 'sort=sortOrder&depth=2&limit=50',
    cacheKey: 'list:all',
    correlationId,
  })
  return {
    solutions: docs.map((sol) => ({
      ...sol,
      tagline: sol.tagline ? sanitizePublicClaimText(sol.tagline) : sol.tagline,
      summary: sanitizePublicClaimText(sol.summary),
      services: Array.isArray(sol.services)
        ? sol.services.map((srv) =>
            typeof srv === 'object' && srv !== null ? sanitizeService(srv) : srv,
          )
        : sol.services,
      industries: Array.isArray(sol.industries)
        ? sol.industries.map((ind) =>
            typeof ind === 'object' && ind !== null ? sanitizeIndustryDtoForPublic(ind) : ind,
          )
        : sol.industries,
      seo: sol.seo
        ? {
            ...sol.seo,
            metaTitle: sol.seo.metaTitle ? sanitizePublicClaimText(sol.seo.metaTitle) : sol.seo.metaTitle,
            metaDescription: sol.seo.metaDescription
              ? sanitizePublicClaimText(sol.seo.metaDescription)
              : sol.seo.metaDescription,
          }
        : sol.seo,
    })),
    cmsUnavailable,
  }
}

export async function fetchPublishedIndustries(
  correlationId?: string,
): Promise<{ industries: IndustryDto[]; cmsUnavailable: boolean }> {
  const { docs, cmsUnavailable } = await fetchCollectionList('industries', IndustrySchema, {
    query: 'sort=sortOrder&depth=2&limit=50',
    cacheKey: 'list:all',
    correlationId,
  })
  return { industries: docs.map(sanitizeIndustry), cmsUnavailable }
}

export async function fetchPublishedTechnologies(
  correlationId?: string,
): Promise<{ technologies: TechnologyDto[]; cmsUnavailable: boolean }> {
  const { docs, cmsUnavailable } = await fetchCollectionList('technologies', TechnologySchema, {
    query: 'sort=name&depth=1&limit=120',
    cacheKey: 'list:all',
    correlationId,
  })
  return { technologies: filterPublicTechnologies(docs), cmsUnavailable }
}

export async function fetchPublishedSaaSProducts(
  correlationId?: string,
): Promise<{ products: SaaSProductDto[]; cmsUnavailable: boolean }> {
  const { docs, cmsUnavailable } = await fetchCollectionList('saas-products', SaaSProductSchema, {
    query: 'sort=sortOrder&depth=2&limit=50',
    cacheKey: 'list:all',
    requireVerified: true,
    correlationId,
  })
  return { products: docs, cmsUnavailable }
}

export async function fetchPublishedSaaSProductBySlug(
  slug: string,
  correlationId?: string,
): Promise<{ product: SaaSProductDto | null; cmsUnavailable: boolean }> {
  const cleanSlug = slug.trim().toLowerCase()
  const { docs, cmsUnavailable } = await fetchCollectionList('saas-products', SaaSProductSchema, {
    query: `where[slug][equals]=${encodeURIComponent(cleanSlug)}&depth=2&limit=1`,
    cacheKey: `slug:${cleanSlug}`,
    requireVerified: true,
    correlationId,
  })
  return { product: docs[0] ?? null, cmsUnavailable }
}

export async function fetchPublishedCaseStudies(
  correlationId?: string,
): Promise<{ caseStudies: CaseStudyDto[]; cmsUnavailable: boolean }> {
  const { docs, cmsUnavailable } = await fetchCollectionList('case-studies', CaseStudySchema, {
    query: 'sort=sortOrder&depth=2&limit=50',
    cacheKey: 'list:all',
    requireVerified: true,
    correlationId,
  })
  return { caseStudies: docs.map(sanitizeCaseStudyDtoForPublic), cmsUnavailable }
}

export async function fetchPublishedCaseStudyBySlug(
  slug: string,
  correlationId?: string,
): Promise<{ caseStudy: CaseStudyDto | null; cmsUnavailable: boolean }> {
  const cleanSlug = slug.trim().toLowerCase()
  const { docs, cmsUnavailable } = await fetchCollectionList('case-studies', CaseStudySchema, {
    query: `where[slug][equals]=${encodeURIComponent(cleanSlug)}&depth=2&limit=1`,
    cacheKey: `slug:${cleanSlug}`,
    requireVerified: true,
    correlationId,
  })
  return {
    caseStudy: docs[0] ? sanitizeCaseStudyDtoForPublic(docs[0]) : null,
    cmsUnavailable,
  }
}

export async function fetchPublishedClients(
  correlationId?: string,
): Promise<{ clients: ClientDto[]; cmsUnavailable: boolean }> {
  const { docs, cmsUnavailable } = await fetchCollectionList('clients', ClientSchema, {
    query: 'sort=name&depth=1&limit=100',
    cacheKey: 'list:all',
    requireVerified: true,
    correlationId,
  })
  return { clients: docs.map(sanitizeClientDtoForPublic), cmsUnavailable }
}

export async function fetchPublishedTestimonials(
  correlationId?: string,
): Promise<{ testimonials: TestimonialDto[]; cmsUnavailable: boolean }> {
  const { docs, cmsUnavailable } = await fetchCollectionList('testimonials', TestimonialSchema, {
    query: 'depth=2&limit=50',
    cacheKey: 'list:all',
    requireVerified: true,
    correlationId,
  })
  return { testimonials: docs.map(sanitizeTestimonialDtoForPublic), cmsUnavailable }
}

export async function fetchPublishedStatistics(
  correlationId?: string,
): Promise<{ statistics: StatisticDto[]; cmsUnavailable: boolean }> {
  const { docs, cmsUnavailable } = await fetchCollectionList('statistics', StatisticSchema, {
    query: 'sort=sortOrder&depth=1&limit=50',
    cacheKey: 'list:all',
    requireVerified: true,
    correlationId,
  })
  return { statistics: docs, cmsUnavailable }
}

export async function fetchPublishedFaqs(
  category?: string,
  correlationId?: string,
): Promise<{ faqs: FaqDto[]; cmsUnavailable: boolean }> {
  const filter = category ? `where[category][equals]=${encodeURIComponent(category)}&` : ''
  const { docs, cmsUnavailable } = await fetchCollectionList('faqs', FaqSchema, {
    query: `${filter}sort=sortOrder&depth=1&limit=50`,
    cacheKey: `list:${category || 'all'}`,
    correlationId,
  })
  return {
    faqs: docs.map((faq) => ({
      ...faq,
      question: sanitizePublicClaimText(faq.question),
      answer: sanitizeRichTextDoc(faq.answer),
    })),
    cmsUnavailable,
  }
}

export async function fetchPublishedBlogPosts(
  filters?: { categorySlug?: string; authorSlug?: string; limit?: number },
  correlationId?: string,
): Promise<{ posts: BlogPostDto[]; cmsUnavailable: boolean }> {
  const limit = filters?.limit ?? 50
  const [blogRes, legacyRes] = await Promise.all([
    fetchCollectionList('blog-posts', BlogPostSchema, {
      query: `sort=-publishedAt&depth=2&limit=${limit}`,
      cacheKey: `list:all:${limit}`,
      correlationId,
    }),
    fetchCmsJson<{ docs?: Array<Record<string, unknown>> }>(
      `/api/articles?where[_status][equals]=published&sort=-publishedAt&depth=1&limit=20`,
      'articles:compat:list',
      correlationId,
    ),
  ])

  const mergedBySlug = new Map<string, BlogPostDto>()
  for (const post of blogRes.docs) {
    mergedBySlug.set(post.slug, post)
  }

  if (Array.isArray(legacyRes.data?.docs)) {
    for (const raw of legacyRes.data.docs) {
      if (raw._status && raw._status !== 'published') continue
      const candidate = BlogPostSchema.safeParse({
        id: raw.id ?? `article-${String(raw.slug || '')}`,
        title: raw.title ?? '',
        slug: raw.slug ?? '',
        excerpt: raw.excerpt ?? '',
        coverImage: raw.coverImage ?? null,
        author: raw.authorName
          ? {
              id: 'compat-author',
              fullName: String(raw.authorName),
              slug: 'covision-editorial-team',
              roleTitle: 'Editorial Desk',
            }
          : null,
        categories: [],
        tags: [],
        publishedAt: typeof raw.publishedAt === 'string' ? raw.publishedAt : null,
        content: raw.content ?? null,
        seo: raw.seo ?? null,
        _status: 'published',
        updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : undefined,
      })
      if (candidate.success && !mergedBySlug.has(candidate.data.slug)) {
        mergedBySlug.set(candidate.data.slug, candidate.data)
      }
    }
  }

  let posts = Array.from(mergedBySlug.values())

  if (filters?.categorySlug) {
    const targetCat = filters.categorySlug.trim().toLowerCase()
    posts = posts.filter((p) =>
      (p.categories || []).some(
        (c) => typeof c === 'object' && c !== null && c.slug?.toLowerCase() === targetCat,
      ),
    )
  }

  if (filters?.authorSlug) {
    const targetAuth = filters.authorSlug.trim().toLowerCase()
    posts = posts.filter(
      (p) =>
        typeof p.author === 'object' &&
        p.author !== null &&
        p.author.slug?.toLowerCase() === targetAuth,
    )
  }

  return {
    posts,
    cmsUnavailable: blogRes.cmsUnavailable && legacyRes.cmsUnavailable,
  }
}

export async function fetchPublishedBlogPostBySlug(
  slug: string,
  correlationId?: string,
): Promise<{ post: BlogPostDto | null; cmsUnavailable: boolean }> {
  const cleanSlug = slug.trim().toLowerCase()
  const { posts, cmsUnavailable } = await fetchPublishedBlogPosts({ limit: 50 }, correlationId)
  const found = posts.find((p) => p.slug.toLowerCase() === cleanSlug) ?? null
  return { post: found, cmsUnavailable }
}

export async function fetchPublishedVideos(
  filters?: { categorySlug?: string; authorSlug?: string; limit?: number },
  correlationId?: string,
): Promise<{ videos: VideoPostDto[]; cmsUnavailable: boolean }> {
  const { docs, cmsUnavailable } = await fetchCollectionList('video-posts', VideoPostSchema, {
    query: `sort=-publishedAt&depth=2&limit=${filters?.limit ?? 50}`,
    cacheKey: `list:${filters?.limit ?? 50}`,
    correlationId,
  })
  let videos = docs
  if (filters?.categorySlug) {
    const targetCat = filters.categorySlug.trim().toLowerCase()
    videos = videos.filter((v) =>
      (v.categories || []).some(
        (c) => typeof c === 'object' && c !== null && c.slug?.toLowerCase() === targetCat,
      ),
    )
  }
  if (filters?.authorSlug) {
    const targetAuth = filters.authorSlug.trim().toLowerCase()
    videos = videos.filter(
      (v) =>
        typeof v.author === 'object' &&
        v.author !== null &&
        v.author.slug?.toLowerCase() === targetAuth,
    )
  }
  return { videos, cmsUnavailable }
}

export async function fetchPublishedVideoBySlug(
  slug: string,
  correlationId?: string,
): Promise<{ video: VideoPostDto | null; cmsUnavailable: boolean }> {
  const cleanSlug = slug.trim().toLowerCase()
  const { docs, cmsUnavailable } = await fetchCollectionList('video-posts', VideoPostSchema, {
    query: `where[slug][equals]=${encodeURIComponent(cleanSlug)}&depth=2&limit=1`,
    cacheKey: `slug:${cleanSlug}`,
    correlationId,
  })
  return { video: docs[0] ?? null, cmsUnavailable }
}

export async function fetchPublishedResources(
  filters?: { categorySlug?: string; limit?: number },
  correlationId?: string,
): Promise<{ resources: ResourceDto[]; cmsUnavailable: boolean }> {
  const { docs, cmsUnavailable } = await fetchCollectionList('resources', ResourceSchema, {
    query: `sort=-updatedAt&depth=2&limit=${filters?.limit ?? 50}`,
    cacheKey: `list:${filters?.limit ?? 50}`,
    correlationId,
  })
  let resources = docs
  if (filters?.categorySlug) {
    const targetCat = filters.categorySlug.trim().toLowerCase()
    resources = resources.filter((r) =>
      (r.categories || []).some(
        (c) => typeof c === 'object' && c !== null && c.slug?.toLowerCase() === targetCat,
      ),
    )
  }
  return { resources, cmsUnavailable }
}

export async function fetchPublishedResourceBySlug(
  slug: string,
  correlationId?: string,
): Promise<{ resource: ResourceDto | null; cmsUnavailable: boolean }> {
  const cleanSlug = slug.trim().toLowerCase()
  const { docs, cmsUnavailable } = await fetchCollectionList('resources', ResourceSchema, {
    query: `where[slug][equals]=${encodeURIComponent(cleanSlug)}&depth=2&limit=1`,
    cacheKey: `slug:${cleanSlug}`,
    correlationId,
  })
  return { resource: docs[0] ?? null, cmsUnavailable }
}

export async function fetchPublishedPages(
  correlationId?: string,
): Promise<{ pages: PageDto[]; cmsUnavailable: boolean }> {
  const { docs, cmsUnavailable } = await fetchCollectionList('pages', PageSchema, {
    query: 'depth=1&limit=100',
    cacheKey: 'list:all',
    correlationId,
  })
  return { pages: docs.map(sanitizePageDtoForPublic), cmsUnavailable }
}

export async function fetchPublishedAuthors(
  correlationId?: string,
): Promise<{ authors: AuthorDto[]; cmsUnavailable: boolean }> {
  const { docs, cmsUnavailable } = await fetchCollectionList('authors', AuthorSchema, {
    query: 'sort=fullName&depth=1&limit=100',
    cacheKey: 'list:all',
    correlationId,
  })
  return { authors: docs, cmsUnavailable }
}

export async function fetchPublishedAuthorBySlug(
  slug: string,
  correlationId?: string,
): Promise<{ author: AuthorDto | null; cmsUnavailable: boolean }> {
  const cleanSlug = slug.trim().toLowerCase()
  const { docs, cmsUnavailable } = await fetchCollectionList('authors', AuthorSchema, {
    query: `where[slug][equals]=${encodeURIComponent(cleanSlug)}&depth=2&limit=1`,
    cacheKey: `slug:${cleanSlug}`,
    correlationId,
  })
  return { author: docs[0] ?? null, cmsUnavailable }
}

export async function fetchPublishedCategories(
  correlationId?: string,
): Promise<{ categories: CategoryDto[]; cmsUnavailable: boolean }> {
  const { docs, cmsUnavailable } = await fetchCollectionList('categories', CategorySchema, {
    query: 'sort=name&depth=1&limit=50',
    cacheKey: 'list:all',
    correlationId,
  })
  return { categories: docs, cmsUnavailable }
}

export async function fetchPublishedCategoryBySlug(
  slug: string,
  correlationId?: string,
): Promise<{ category: CategoryDto | null; cmsUnavailable: boolean }> {
  const cleanSlug = slug.trim().toLowerCase()
  const { docs, cmsUnavailable } = await fetchCollectionList('categories', CategorySchema, {
    query: `where[slug][equals]=${encodeURIComponent(cleanSlug)}&depth=1&limit=1`,
    cacheKey: `slug:${cleanSlug}`,
    correlationId,
  })
  return { category: docs[0] ?? null, cmsUnavailable }
}

export async function fetchMediaAssetByFilename(
  filename: string,
  correlationId?: string,
): Promise<CmsMedia | null> {
  const clean = filename.trim()
  if (!clean) return null
  const res = await fetchCmsJson<{ docs?: Array<Record<string, unknown>> }>(
    `/api/media?where[filename][equals]=${encodeURIComponent(clean)}&limit=1`,
    `media:filename:${clean}`,
    correlationId,
  )
  const raw = res.data?.docs?.[0]
  if (!raw) return null
  const parsed = CmsMediaSchema.safeParse(raw)
  return parsed.success ? parsed.data : null
}

export function getContentCacheMetrics() {
  return contentCache.getMetrics()
}
