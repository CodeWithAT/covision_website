import crypto from 'node:crypto'

export const ALLOWED_PREVIEW_COLLECTIONS = new Set([
  'articles',
  'blog-posts',
  'pages',
  'services',
  'solutions',
  'saas-products',
  'industries',
  'case-studies',
  'video-posts',
  'resources',
])

export function isValidPreviewSlug(slug: string): boolean {
  return /^[a-z0-9][a-z0-9-_]{0,140}$/i.test(slug)
}

/**
 * Mints a 60-second, single-use HMAC-SHA256 authorization code on the CMS server
 * for exchange into an HttpOnly preview session cookie on the TanStack Start server.
 */
export function createOneTimePreviewGrant(params: {
  userId: string
  role: 'admin' | 'editor'
  collection: string
  slug: string
  issuerOrigin: string
  audienceOrigin: string
  secret: string
}): string {
  const nowSeconds = Math.floor(Date.now() / 1000)
  const payload = {
    v: 1,
    jti: crypto.randomUUID(),
    sub: params.userId,
    role: params.role,
    collection: params.collection,
    slug: params.slug,
    iss: params.issuerOrigin,
    aud: params.audienceOrigin,
    iat: nowSeconds,
    exp: nowSeconds + 60,
  }
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const signature = crypto
    .createHmac('sha256', params.secret)
    .update(encoded, 'utf8')
    .digest('base64url')
  return `${encoded}.${signature}`
}
