function hasControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i)
    if (code <= 0x1f || code === 0x7f) {
      return true
    }
  }
  return false
}

export function serializeJsonLdSafe(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

export function isSafeHttpOrRelativeUrl(rawUrl: string | null | undefined): boolean {
  if (typeof rawUrl !== 'string') return false
  const trimmed = rawUrl.trim()
  if (!trimmed || hasControlChar(trimmed)) return false

  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//')
  }

  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export function sanitizeLinkUrl(rawUrl: string | null | undefined): string | null {
  if (!isSafeHttpOrRelativeUrl(rawUrl)) return null
  return rawUrl!.trim()
}

export function formatMediaUrl(
  url: string | null | undefined,
  publicCmsOrigin: string,
): string | null {
  if (typeof url !== 'string' || !url.trim()) {
    return null
  }
  const trimmed = url.trim()
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed
  }
  const normalizedBase = publicCmsOrigin.replace(/\/+$/, '')
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  if (!normalizedBase && normalizedPath.startsWith('/api/media/file/')) {
    return `/cms-media/${normalizedPath.slice('/api/media/file/'.length)}`
  }
  return `${normalizedBase}${normalizedPath}`
}

export function extractAllowedVideoEmbedUrl(rawUrl: string | null | undefined): string | null {
  if (typeof rawUrl !== 'string') return null
  try {
    const parsed = new URL(rawUrl.trim())
    if (parsed.protocol !== 'https:') return null
    const host = parsed.hostname.toLowerCase()
    if (host === 'www.youtube.com' || host === 'youtube.com') {
      const v = parsed.searchParams.get('v')
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) {
        return `https://www.youtube-nocookie.com/embed/${v}`
      }
      if (parsed.pathname.startsWith('/embed/')) {
        return `https://www.youtube-nocookie.com${parsed.pathname}`
      }
    }
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0]
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return `https://www.youtube-nocookie.com/embed/${id}`
      }
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const segments = parsed.pathname.split('/').filter(Boolean)
      const videoId = segments[segments.length - 1]
      if (videoId && /^\d{4,15}$/.test(videoId)) {
        return `https://player.vimeo.com/video/${videoId}`
      }
    }
  } catch {
    return null
  }
  return null
}

export interface PublishGateCandidate {
  _status?: string | null
  visibilityState?: string | null
  verificationStatus?: string | null
}

/**
 * Enforces unified public visibility gating:
 * - Published records only (unless previewBypass is true)
 * - Active visibilityState (never hidden_commented, archived_route, or draft_legal)
 * - Optional strict verificationStatus === 'VERIFIED' filter for claims, proof, or metrics
 */
export function isPubliclyRenderable(
  record: PublishGateCandidate | null | undefined,
  options?: { requireVerified?: boolean; previewBypass?: boolean },
): boolean {
  if (!record) return false
  if (options?.previewBypass) return true

  if (record._status && record._status !== 'published') {
    return false
  }
  if (
    record.visibilityState &&
    record.visibilityState !== 'active'
  ) {
    return false
  }
  if (record.verificationStatus === 'OBSOLETE') {
    return false
  }
  if (options?.requireVerified && record.verificationStatus !== 'VERIFIED') {
    return false
  }
  return true
}
