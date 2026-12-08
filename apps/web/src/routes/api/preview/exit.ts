import { createFileRoute } from '@tanstack/react-router'
import { ensurePostgresPreviewStore } from '../../../server/db/preview-store'
import {
  buildClearPreviewCookieHeader,
  revokePreviewSessionCookie,
} from '../../../server/preview/preview-auth'

export const Route = createFileRoute('/api/preview/exit')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        await ensurePostgresPreviewStore()
        const expectedWebOrigin = process.env.PUBLIC_WEB_URL || 'http://localhost:8080'
        await revokePreviewSessionCookie(request.headers.get('cookie'))
        return Response.json(
          { ok: true, exited: true },
          {
            status: 200,
            headers: {
              'Cache-Control': 'no-store, no-cache, must-revalidate',
              'Referrer-Policy': 'no-referrer',
              'X-Robots-Tag': 'noindex, nofollow',
              'Set-Cookie': buildClearPreviewCookieHeader(expectedWebOrigin),
            },
          },
        )
      },
    },
  },
})
