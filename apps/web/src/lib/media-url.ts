import { formatMediaUrl, type CmsMedia } from '@covision/shared'

export { formatMediaUrl }

export const DEFAULT_PUBLIC_MEDIA_BASE_URL = '/'

export function resolvePublicMediaBaseUrl(baseUrl?: string | null): string {
  const trimmed = typeof baseUrl === 'string' ? baseUrl.trim() : ''
  return trimmed || DEFAULT_PUBLIC_MEDIA_BASE_URL
}

export function resolveMediaObject(media: unknown): CmsMedia | null {
  if (!media || typeof media !== 'object') return null
  return media as CmsMedia
}

export function resolveMediaUrl(
  media: unknown,
  publicMediaBaseUrl: string,
  sizeName?: string,
): string | null {
  const obj = resolveMediaObject(media)
  if (!obj) return null
  if (sizeName && obj.sizes?.[sizeName]?.url) {
    return formatMediaUrl(obj.sizes[sizeName].url, publicMediaBaseUrl)
  }
  return formatMediaUrl(obj.url, publicMediaBaseUrl)
}

export function resolveMediaAlt(media: unknown, fallback = 'CoVision engineering visual'): string {
  const obj = resolveMediaObject(media)
  if (obj?.alt && typeof obj.alt === 'string' && obj.alt.trim()) {
    return obj.alt.trim()
  }
  return fallback
}
