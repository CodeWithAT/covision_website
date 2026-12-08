import { createFileRoute } from '@tanstack/react-router'
import { getPublicCmsUrl } from '../server/cms-client'
import { ensurePostgresPreviewStore } from '../server/db/preview-store'
import { validatePreviewSessionCookie } from '../server/preview/preview-auth'

const ALLOWED_COLLECTIONS = new Set([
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

function privateLaunchHeaders(location: string): Headers {
  const headers = new Headers()
  headers.set('Location', location)
  headers.set('Cache-Control', 'no-store, no-cache, must-revalidate')
  headers.set('Referrer-Policy', 'no-referrer')
  headers.set('X-Robots-Tag', 'noindex, nofollow')
  return headers
}

export const Route = createFileRoute('/preview/launch')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url)
        const collection = url.searchParams.get('collection') || 'articles'
        const slug = url.searchParams.get('slug') || ''

        if (!ALLOWED_COLLECTIONS.has(collection) || !/^[a-z0-9][a-z0-9-_]{0,140}$/i.test(slug)) {
          return Response.json(
            { ok: false, error: 'Invalid preview launch parameters' },
            { status: 400, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } },
          )
        }

        await ensurePostgresPreviewStore()
        const existingSession = await validatePreviewSessionCookie(
          request.headers.get('cookie'),
          { collection, slug },
        )

        if (existingSession) {
          return new Response(null, {
            status: 302,
            headers: privateLaunchHeaders(
              `/preview/${encodeURIComponent(collection)}/${encodeURIComponent(slug)}`,
            ),
          })
        }

        const cmsLaunchUrl = `${getPublicCmsUrl().replace(/\/+$/, '')}/preview-auth/launch?collection=${encodeURIComponent(collection)}&slug=${encodeURIComponent(slug)}`
        return new Response(null, {
          status: 302,
          headers: privateLaunchHeaders(cmsLaunchUrl),
        })
      },
    },
  },
})
