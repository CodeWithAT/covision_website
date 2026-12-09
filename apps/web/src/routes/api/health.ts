import { createFileRoute } from '@tanstack/react-router'
import {
  getCacheDiagnostics,
  getCmsBaseUrl,
  isStaticCmsFallbackEnabled,
} from '../../server/cms-client'
import { getContentCacheMetrics } from '../../server/cms/content-api'
import { checkAppDbHealth } from '../../server/db'
import { getMailTransport } from '../../server/notifications/mailer'
import { attachCorrelationHeader, resolveCorrelationId } from '../../server/observability/correlation'
import { ensureGracefulShutdownHooks } from '../../server/observability/shutdown'

export const Route = createFileRoute('/api/health')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        ensureGracefulShutdownHooks()
        const correlationId = resolveCorrelationId(request)
        const headers = attachCorrelationHeader({ 'Cache-Control': 'no-store' }, correlationId)

        const staticMode = isStaticCmsFallbackEnabled()
        if (staticMode && !process.env.DATABASE_URL && !process.env.APP_DATABASE_URL) {
          return Response.json(
            {
              service: 'covision-web-poc',
              status: 'healthy',
              mode: 'static-snapshot',
              nodeVersion: process.version,
              databases: { covision_app: 'unconfigured' },
              dependencies: { cms: 'snapshot', mail: getMailTransport().name },
              cache: {
                articles: getCacheDiagnostics(),
                content: getContentCacheMetrics(),
              },
              correlationId,
            },
            { status: 200, headers },
          )
        }

        const dbUp = await checkAppDbHealth().catch(() => false)
        let cmsUp = false
        try {
          const r = await fetch(`${getCmsBaseUrl()}/healthz`, {
            headers: { 'x-correlation-id': correlationId },
          })
          cmsUp = r.ok
        } catch {
          cmsUp = false
        }

        const healthy = dbUp && cmsUp
        return Response.json(
          {
            service: 'covision-web-poc',
            status: healthy ? 'healthy' : 'degraded',
            nodeVersion: process.version,
            databases: {
              covision_app: dbUp ? 'up' : 'down',
            },
            dependencies: {
              cms: cmsUp ? 'up' : 'down',
            },
            cache: {
              articles: getCacheDiagnostics(),
              content: getContentCacheMetrics(),
            },
            correlationId,
          },
          { status: healthy ? 200 : 503, headers },
        )
      },
    },
  },
})
