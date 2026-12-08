import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { getPublicCmsUrl, proxyCmsPreviewMerge } from '../../../server/cms-client'
import { ensurePostgresPreviewStore } from '../../../server/db/preview-store'
import { validatePreviewSessionCookie } from '../../../server/preview/preview-auth'

const MergeRequestSchema = z.object({
  apiPath: z.string().default('/api'),
  endpoint: z.string().regex(/^(articles|blog-posts|pages|services|solutions|saas-products|industries|case-studies|video-posts|resources)\/[a-zA-Z0-9_-]+$/),
  data: z.record(z.string(), z.unknown()),
})

function privateNoStoreHeaders(): HeadersInit {
  return {
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex, nofollow',
  }
}

export const Route = createFileRoute('/api/preview/merge')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const expectedWebOrigin = process.env.PUBLIC_WEB_URL || 'http://localhost:8080'
        const origin = request.headers.get('origin')
        if (origin && origin !== expectedWebOrigin && origin !== 'http://localhost:3000') {
          return Response.json(
            { error: 'Cross-origin preview merge blocked.' },
            { status: 403, headers: privateNoStoreHeaders() },
          )
        }

        const cookieHeader = request.headers.get('cookie')
        await ensurePostgresPreviewStore()
        const session = await validatePreviewSessionCookie(cookieHeader)
        if (!session) {
          return Response.json(
            { error: 'Unauthorized or expired preview session.' },
            { status: 401, headers: privateNoStoreHeaders() },
          )
        }

        const rawJson = await request.json().catch(() => null)
        const parsed = MergeRequestSchema.safeParse(rawJson)
        if (!parsed.success) {
          return Response.json(
            { error: 'Invalid live-preview merge request payload.' },
            { status: 400, headers: privateNoStoreHeaders() },
          )
        }

        const [endpointCollection] = parsed.data.endpoint.split('/')
        if (endpointCollection !== session.collection) {
          return Response.json(
            { error: 'Preview session collection mismatch.' },
            { status: 403, headers: privateNoStoreHeaders() },
          )
        }

        const cmsOrigin = getPublicCmsUrl()
        if (parsed.data.apiPath !== '/api' && !parsed.data.apiPath.startsWith('/api')) {
          return Response.json(
            { error: 'Invalid API path.' },
            { status: 400, headers: privateNoStoreHeaders() },
          )
        }

        const merged = await proxyCmsPreviewMerge({
          apiPath: parsed.data.apiPath,
          endpoint: parsed.data.endpoint,
          payload: parsed.data.data,
          publicCmsOrigin: cmsOrigin,
        })

        return Response.json(merged, {
          status: 200,
          headers: privateNoStoreHeaders(),
        })
      },
    },
  },
})
