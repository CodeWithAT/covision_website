import { createFileRoute } from '@tanstack/react-router'
import { lookupCmsRedirect } from '../../server/cms/content-api'
import { jsonError, jsonSuccess } from '../../server/http/api-helpers'
import { resolveCorrelationId } from '../../server/observability/correlation'

export const Route = createFileRoute('/api/redirects')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const correlationId = resolveCorrelationId(request)
        const url = new URL(request.url)
        const rawPath = url.searchParams.get('path') || '/'
        if (!rawPath.startsWith('/') || rawPath.startsWith('//')) {
          return jsonError(400, 'INVALID_PATH', 'Redirect lookup path must be a single-slash internal path.', {
            correlationId,
          })
        }

        const redirect = await lookupCmsRedirect(rawPath, correlationId)
        return jsonSuccess(
          {
            ok: true,
            path: rawPath,
            matched: Boolean(redirect),
            redirect,
          },
          { status: 200, correlationId },
        )
      },
    },
  },
})
