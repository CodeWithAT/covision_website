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

export function resolveMediaSrcSet(
  media: unknown,
  publicMediaBaseUrl: string,
): string | undefined {
  const obj = resolveMediaObject(media)
  if (!obj) return undefined

  const byWidth = new Map<number, string>()
  const addCandidate = (rawUrl?: string | null, width?: number | null) => {
    if (!rawUrl || typeof width !== 'number' || !Number.isFinite(width) || width <= 0) return
    const formatted = formatMediaUrl(rawUrl, publicMediaBaseUrl)
    if (!formatted) return
    const rounded = Math.round(width)
    if (!byWidth.has(rounded)) {
      byWidth.set(rounded, formatted)
    }
  }

  if (obj.sizes && typeof obj.sizes === 'object') {
    for (const variant of Object.values(obj.sizes)) {
      if (variant && typeof variant === 'object') {
        addCandidate(variant.url, variant.width)
      }
    }
  }
  addCandidate(obj.url, obj.width)

  if (byWidth.size < 2) return undefined
  return Array.from(byWidth.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([w, url]) => `${url} ${w}w`)
    .join(', ')
}

export function resolveMediaDimensions(
  media: unknown,
  sizeName?: string,
): { width?: number; height?: number } {
  const obj = resolveMediaObject(media)
  if (!obj) return {}
  const target = sizeName && obj.sizes?.[sizeName] ? obj.sizes[sizeName] : obj
  const width =
    typeof target?.width === 'number' && Number.isFinite(target.width) && target.width > 0
      ? Math.round(target.width)
      : undefined
  const height =
    typeof target?.height === 'number' && Number.isFinite(target.height) && target.height > 0
      ? Math.round(target.height)
      : undefined
  return { width, height }
}

export function resolveMediaAlt(media: unknown, fallback = 'CoVision engineering visual'): string {
  const obj = resolveMediaObject(media)
  if (obj?.alt && typeof obj.alt === 'string' && obj.alt.trim()) {
    return obj.alt.trim()
  }
  return fallback
}
