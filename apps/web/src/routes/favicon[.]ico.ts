import { createFileRoute } from '@tanstack/react-router'

const COVISION_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#FFFFFF"/><circle cx="16" cy="16" r="10" fill="#0052cb"/></svg>'

export const Route = createFileRoute('/favicon.ico')({
  server: {
    handlers: {
      GET: async () =>
        new Response(COVISION_ICON_SVG, {
          status: 200,
          headers: {
            'Content-Type': 'image/svg+xml',
            'Cache-Control': 'public, max-age=86400',
          },
        }),
    },
  },
})
