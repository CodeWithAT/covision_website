import type {
  CompanyInformationGlobalDto,
  GlobalSeoSettingsDto,
  SeoFieldsSchema,
} from '@covision/shared'
import type { z } from 'zod'
import { resolveMediaUrl } from './media-url'

type SeoFields = z.infer<typeof SeoFieldsSchema>

export const DEFAULT_CANONICAL_ORIGIN = 'https://covisioninfotech.com'

export function resolveCanonicalBaseUrl(
  globalSeo?: Pick<GlobalSeoSettingsDto, 'canonicalBaseUrl'> | null,
): string {
  const configured = (globalSeo?.canonicalBaseUrl || '').trim().replace(/\/+$/, '')
  return configured || DEFAULT_CANONICAL_ORIGIN
}

export function buildCanonicalUrl(
  pathname: string,
  canonicalBaseUrl?: string | null,
  explicitCanonicalUrl?: string | null,
): string | null {
  if (explicitCanonicalUrl && explicitCanonicalUrl.startsWith('http')) {
    return explicitCanonicalUrl.trim()
  }
  const base = (canonicalBaseUrl || '').trim().replace(/\/+$/, '')
  const rawPath = pathname.startsWith('/') ? pathname : `/${pathname}`
  const cleanPath = rawPath === '/' ? '/' : rawPath.replace(/\/+$/, '')
  if (!base) {
    return cleanPath === '/' ? '/' : cleanPath
  }
  return cleanPath === '/' ? `${base}/` : `${base}${cleanPath}`
}

export function formatIso8601Duration(seconds?: number | null): string | undefined {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return undefined
  const total = Math.floor(seconds)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = total % 60
  return `PT${hours > 0 ? `${hours}H` : ''}${minutes > 0 ? `${minutes}M` : ''}${secs > 0 || (hours === 0 && minutes === 0) ? `${secs}S` : ''}`
}

export function buildOrganizationSchema(options: {
  siteName?: string | null
  companyInfo?: CompanyInformationGlobalDto | null
  canonicalBaseUrl?: string | null
  logoUrl?: string | null
}) {
  const canonicalBase = (options.canonicalBaseUrl || DEFAULT_CANONICAL_ORIGIN)
    .trim()
    .replace(/\/+$/, '')
  const verifiedSocialUrls = (options.companyInfo?.socialProfiles || [])
    .filter((s) => s.verificationStatus === 'VERIFIED' && s.url)
    .map((s) => s.url)
  const verifiedOffices = (options.companyInfo?.offices || [])
    .filter((o) => o.verificationStatus === 'VERIFIED' && (o.city || o.country))
    .map((o) => ({
      '@type': 'PostalAddress',
      ...(o.streetAddress ? { streetAddress: o.streetAddress } : {}),
      ...(o.city ? { addressLocality: o.city } : {}),
      ...(o.country ? { addressCountry: o.country } : {}),
    }))

  return {
    '@type': 'Organization',
    '@id': `${canonicalBase}/#organization`,
    name: options.siteName || 'CoVision Infotech',
    legalName:
      options.companyInfo?.legalEntityName || 'CoVision Infotech Private Limited',
    url: `${canonicalBase}/`,
    ...(options.logoUrl ? { logo: options.logoUrl } : {}),
    ...(options.companyInfo?.primaryContactEmail
      ? { email: options.companyInfo.primaryContactEmail }
      : {}),
    ...(verifiedOffices.length === 1
      ? { address: verifiedOffices[0] }
      : verifiedOffices.length > 1
        ? { address: verifiedOffices }
        : {}),
    ...(verifiedSocialUrls.length > 0 ? { sameAs: verifiedSocialUrls } : {}),
  }
}

export function buildWebSiteSchema(options: {
  siteName?: string | null
  canonicalBaseUrl?: string | null
  description?: string | null
}) {
  const canonicalBase = (options.canonicalBaseUrl || DEFAULT_CANONICAL_ORIGIN)
    .trim()
    .replace(/\/+$/, '')
  return {
    '@type': 'WebSite',
    '@id': `${canonicalBase}/#website`,
    name: options.siteName || 'CoVision Infotech',
    url: `${canonicalBase}/`,
    inLanguage: 'en',
    publisher: { '@id': `${canonicalBase}/#organization` },
    ...(options.description ? { description: options.description } : {}),
  }
}

export function buildWebPageSchema(options: {
  type?: 'WebPage' | 'CollectionPage' | 'AboutPage' | 'ContactPage' | 'ProfilePage'
  name: string
  description?: string | null
  pathname: string
  canonicalBaseUrl?: string | null
  dateModified?: string | null
  includeContext?: boolean
}) {
  const canonicalBase = (options.canonicalBaseUrl || DEFAULT_CANONICAL_ORIGIN)
    .trim()
    .replace(/\/+$/, '')
  const pageUrl = buildCanonicalUrl(options.pathname, canonicalBase) || `${canonicalBase}/`
  return {
    ...(options.includeContext !== false ? { '@context': 'https://schema.org' } : {}),
    '@type': options.type || 'WebPage',
    '@id': `${pageUrl}#webpage`,
    name: options.name,
    url: pageUrl,
    inLanguage: 'en',
    isPartOf: { '@id': `${canonicalBase}/#website` },
    ...(options.description ? { description: options.description } : {}),
    ...(options.dateModified ? { dateModified: options.dateModified } : {}),
  }
}

export function buildHeadMeta(options: {
  title: string
  description?: string | null
  pathname: string
  seo?: SeoFields
  globalSeo?: GlobalSeoSettingsDto | null
  publicMediaBaseUrl: string
  ogType?: 'website' | 'article' | 'video.other'
  forceNoIndex?: boolean
  prevUrl?: string | null
  nextUrl?: string | null
}) {
  const {
    title,
    description,
    pathname,
    seo,
    globalSeo,
    publicMediaBaseUrl,
    ogType = 'website',
    forceNoIndex = false,
    prevUrl = null,
    nextUrl = null,
  } = options

  const template = globalSeo?.titleTemplate || '%s | CoVision Infotech'
  const rawTitle = (seo?.metaTitle || title).trim()
  const formattedTitle =
    rawTitle.includes('CoVision') || !template.includes('%s')
      ? rawTitle
      : template.replace('%s', rawTitle)

  const resolvedDesc = (
    seo?.metaDescription ||
    description ||
    globalSeo?.defaultMetaDescription ||
    'CoVision Infotech engineers resilient enterprise software, autonomous AI workflows, and cloud-native digital platforms.'
  ).trim()

  const canonical = buildCanonicalUrl(
    seo?.canonicalPath || pathname,
    globalSeo?.canonicalBaseUrl,
    seo?.canonicalUrl,
  )

  const rawOgImage =
    resolveMediaUrl(seo?.ogImage, publicMediaBaseUrl) ||
    resolveMediaUrl(globalSeo?.defaultOgImage, publicMediaBaseUrl)
  const ogOriginBase = resolveCanonicalBaseUrl(globalSeo)
  const ogImage =
    rawOgImage && rawOgImage.startsWith('/') ? `${ogOriginBase}${rawOgImage}` : rawOgImage

  const noIndex = Boolean(forceNoIndex || seo?.noIndex)

  const meta: Array<Record<string, string>> = [
    { title: formattedTitle },
    { name: 'description', content: resolvedDesc },
    { property: 'og:type', content: ogType },
    { property: 'og:title', content: formattedTitle },
    { property: 'og:description', content: resolvedDesc },
    { name: 'twitter:card', content: ogImage ? 'summary_large_image' : 'summary' },
    { name: 'twitter:title', content: formattedTitle },
    { name: 'twitter:description', content: resolvedDesc },
  ]

  if (canonical) {
    meta.push({ property: 'og:url', content: canonical })
  }
  if (ogImage) {
    meta.push({ property: 'og:image', content: ogImage })
    meta.push({ name: 'twitter:image', content: ogImage })
  }
  if (noIndex) {
    meta.push({ name: 'robots', content: 'noindex, nofollow' })
  } else {
    meta.push({ name: 'robots', content: 'index, follow' })
  }

  const links: Array<Record<string, string>> = []
  if (canonical && !noIndex) {
    links.push({ rel: 'canonical', href: canonical })
    if (prevUrl) {
      links.push({ rel: 'prev', href: prevUrl })
    }
    if (nextUrl) {
      links.push({ rel: 'next', href: nextUrl })
    }
  }

  return {
    meta,
    links,
    resolvedTitle: formattedTitle,
    resolvedDescription: resolvedDesc,
    canonicalUrl: canonical,
    ogImageUrl: ogImage,
    noIndex,
  }
}
