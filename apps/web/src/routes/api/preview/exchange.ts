import { createFileRoute } from '@tanstack/react-router'
import { getPublicCmsUrl } from '../../../server/cms-client'
import { ensurePostgresPreviewStore } from '../../../server/db/preview-store'
import {
  buildPreviewSetCookieHeader,
  exchangePreviewGrantForSession,
} from '../../../server/preview/preview-auth'

function buildPrivateHeaders(): Headers {
  const headers = new Headers()
  headers.set('Cache-Control', 'no-store, no-cache, must-revalidate')
  headers.set('Referrer-Policy', 'no-referrer')
  headers.set('X-Robots-Tag', 'noindex, nofollow')
  return headers
}

async function readGrantCodeFromRequest(request: Request): Promise<string> {
  const contentType = request.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    const body = (await request.json().catch(() => null)) as { code?: unknown } | null
    return typeof body?.code === 'string' ? body.code : ''
  }
  if (contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')) {
    const form = await request.formData().catch(() => null)
    const raw = form?.get('code')
    return typeof raw === 'string' ? raw : ''
  }
  const text = await request.text().catch(() => '')
  const params = new URLSearchParams(text)
  return params.get('code') || ''
}

export const Route = createFileRoute('/api/preview/exchange')({
  server: {
    handlers: {
      GET: async () =>
        Response.json(
          { ok: false, error: 'Preview authorization must use one-time POST exchange; query secrets are disabled.' },
          { status: 405, headers: buildPrivateHeaders() },
        ),
      POST: async ({ request }) => {
        await ensurePostgresPreviewStore()
        const secret = process.env.CMS_PREVIEW_SECRET || ''
        const expectedIssuer = getPublicCmsUrl()
        const expectedAudience = process.env.PUBLIC_WEB_URL || 'http://localhost:8080'
        const requestOrigin = request.headers.get('origin')

        const code = await readGrantCodeFromRequest(request)
        const result = await exchangePreviewGrantForSession(code, {
          secret,
          expectedIssuer,
          expectedAudience,
          requestOrigin,
        })

        if (!result.ok) {
          return Response.json(
            { ok: false, error: result.reason },
            { status: result.status, headers: buildPrivateHeaders() },
          )
        }

        const targetPath = `/preview/${encodeURIComponent(result.session.collection)}/${encodeURIComponent(result.session.slug)}`
        const headers = buildPrivateHeaders()
        headers.set('Location', targetPath)
        headers.set('Set-Cookie', buildPreviewSetCookieHeader(result.sid, expectedAudience))
        return new Response(null, { status: 303, headers })
      },
    },
  },
})
