import crypto from 'node:crypto'
import config from '@payload-config'
import { getPayload } from 'payload'
import {
  ALLOWED_PREVIEW_COLLECTIONS,
  createOneTimePreviewGrant,
  isValidPreviewSlug,
} from '@/lib/preview-token'

export const dynamic = 'force-dynamic'

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function buildSecurityHeaders(cmsOrigin: string, webOrigin?: string, nonce?: string): Headers {
  const headers = new Headers()
  headers.set('Cache-Control', 'no-store, no-cache, must-revalidate')
  // Use 'origin' only on the transient auto-POST launcher so browsers include the exact CMS Origin header
  // (without path/query leakage) when POSTing the one-time grant to /api/preview/exchange.
  headers.set('Referrer-Policy', 'origin')
  headers.set('X-Robots-Tag', 'noindex, nofollow')
  headers.set('X-Content-Type-Options', 'nosniff')
  if (nonce && webOrigin) {
    headers.set(
      'Content-Security-Policy',
      `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; form-action ${webOrigin}; frame-ancestors 'self' ${cmsOrigin} http://localhost:3001; base-uri 'none'`,
    )
  } else {
    headers.set(
      'Content-Security-Policy',
      `default-src 'none'; frame-ancestors 'self' ${cmsOrigin} http://localhost:3001; base-uri 'none'`,
    )
  }
  return headers
}

export async function GET(request: Request) {
  const cmsOrigin = process.env.PUBLIC_CMS_URL || 'http://localhost:8081'
  const webOrigin = process.env.PUBLIC_WEB_URL || 'http://localhost:8080'
  const previewSecret = process.env.CMS_PREVIEW_SECRET

  const requestOrigin = request.headers.get('origin')
  if (requestOrigin && requestOrigin !== cmsOrigin && requestOrigin !== 'http://localhost:3001') {
    return Response.json(
      { error: 'Untrusted origin for preview launch' },
      { status: 403, headers: buildSecurityHeaders(cmsOrigin) },
    )
  }

  if (!previewSecret || previewSecret.length < 32) {
    return Response.json(
      { error: 'Preview signing secret not configured cleanly' },
      { status: 500, headers: buildSecurityHeaders(cmsOrigin) },
    )
  }

  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })

  if (!user) {
    return Response.json(
      { error: 'CMS admin authentication required to launch draft preview' },
      { status: 401, headers: buildSecurityHeaders(cmsOrigin) },
    )
  }

  if (user.role !== 'admin' && user.role !== 'editor') {
    return Response.json(
      { error: 'Insufficient role for interactive preview' },
      { status: 403, headers: buildSecurityHeaders(cmsOrigin) },
    )
  }

  const url = new URL(request.url)
  const collection = url.searchParams.get('collection') || 'articles'
  const slug = url.searchParams.get('slug') || ''

  if (!ALLOWED_PREVIEW_COLLECTIONS.has(collection) || !isValidPreviewSlug(slug)) {
    return Response.json(
      { error: 'Invalid preview target collection or slug' },
      { status: 400, headers: buildSecurityHeaders(cmsOrigin) },
    )
  }

  const grantCode = createOneTimePreviewGrant({
    userId: String(user.id),
    role: user.role,
    collection,
    slug,
    issuerOrigin: cmsOrigin,
    audienceOrigin: webOrigin,
    secret: previewSecret,
  })

  const nonce = crypto.randomBytes(16).toString('base64')
  const exchangeAction = `${webOrigin.replace(/\/+$/, '')}/api/preview/exchange`
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="referrer" content="origin" />
  <title>Authorizing Draft Preview...</title>
  <style nonce="${nonce}">
    body { font-family: system-ui, sans-serif; background: #FAF9F5; color: #0E1116; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; font-size: 13px; }
  </style>
</head>
<body>
  <form id="preview-exchange" method="POST" action="${escapeHtmlAttr(exchangeAction)}">
    <input type="hidden" name="code" value="${escapeHtmlAttr(grantCode)}" />
    <noscript><button type="submit">Continue to Draft Preview</button></noscript>
  </form>
  <p>Establishing secure preview session...</p>
  <script nonce="${nonce}">document.getElementById('preview-exchange').submit();</script>
</body>
</html>`

  const headers = buildSecurityHeaders(cmsOrigin, webOrigin, nonce)
  headers.set('Content-Type', 'text/html; charset=utf-8')
  return new Response(html, { status: 200, headers })
}
