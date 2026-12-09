import type { GlobalSeoSettingsDto, SeoFieldsSchema } from '@covision/shared'
import type { z } from 'zod'
import { resolveMediaUrl } from './media-url'

type SeoFields = z.infer<typeof SeoFieldsSchema>

export function buildCanonicalUrl(
  pathname: string,
  canonicalBaseUrl?: string | null,
  explicitCanonicalUrl?: string | null,
): string | null {
  if (explicitCanonicalUrl && explicitCanonicalUrl.startsWith('http')) {
    return explicitCanonicalUrl
  }
  const base = (canonicalBaseUrl || '').trim().replace(/\/+$/, '')
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`
  if (!base) {
    return cleanPath === '/' ? '/' : cleanPath
  }
  return cleanPath === '/' ? `${base}/` : `${base}${cleanPath}`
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
  const ogOriginBase = (globalSeo?.canonicalBaseUrl || 'https://covisioninfotech.com')
    .trim()
    .replace(/\/+$/, '')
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
