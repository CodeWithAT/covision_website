import { createFileRoute } from '@tanstack/react-router'
import { resolveIndexNowConfig } from '../server/seo/indexnow'

export const Route = createFileRoute('/{$token}.txt')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const config = resolveIndexNowConfig()
        const token = (params.token || '').trim()
        if (!config.enabled || !config.key || token !== config.key) {
          return new Response('Not Found', {
            status: 404,
            headers: {
              'Content-Type': 'text/plain; charset=utf-8',
              'X-Robots-Tag': 'noindex, nofollow',
            },
          })
        }

        return new Response(config.key, {
          status: 200,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'public, max-age=300',
          },
        })
      },
    },
  },
})
