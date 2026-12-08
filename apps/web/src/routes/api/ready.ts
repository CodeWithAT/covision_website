import { createFileRoute } from '@tanstack/react-router'
import { sql } from 'drizzle-orm'
import { getCmsBaseUrl } from '../../server/cms-client'
import { checkAppDbHealth, getAppDb } from '../../server/db'
import { attachCorrelationHeader, resolveCorrelationId } from '../../server/observability/correlation'
import { writeStructuredLog } from '../../server/observability/logger'
import { ensureGracefulShutdownHooks, isServerShuttingDown } from '../../server/observability/shutdown'

export const Route = createFileRoute('/api/ready')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        ensureGracefulShutdownHooks()
        const correlationId = resolveCorrelationId(request)
        const headers = attachCorrelationHeader({ 'Cache-Control': 'no-store' }, correlationId)

        if (isServerShuttingDown()) {
          return Response.json(
            { ok: false, status: 'shutting_down', correlationId },
            { status: 503, headers },
          )
        }

        let appDbReady = false
        let tableCount = 0
        try {
          appDbReady = await checkAppDbHealth()
          const res = await getAppDb().execute<{ count: string }>(
            sql`SELECT COUNT(*)::text AS count FROM information_schema.tables WHERE table_schema = 'public'`,
          )
          tableCount = Number(res.rows[0]?.count ?? 0)
        } catch (error) {
          writeStructuredLog('error', 'ready.app_db.failed', {
            correlationId,
            error: error instanceof Error ? error.message : String(error),
          })
          appDbReady = false
        }

        let cmsReady = false
        let cmsDetails: Record<string, unknown> | null = null
        try {
          const cmsRes = await fetch(`${getCmsBaseUrl()}/healthz`, {
            headers: { 'x-correlation-id': correlationId },
          })
          cmsReady = cmsRes.ok
          cmsDetails = (await cmsRes.json().catch(() => null)) as Record<string, unknown> | null
        } catch (error) {
          writeStructuredLog('warn', 'ready.cms.failed', {
            correlationId,
            error: error instanceof Error ? error.message : String(error),
          })
          cmsReady = false
        }

        const schemaMigrated = tableCount >= 10
        const ready = appDbReady && schemaMigrated && cmsReady

        return Response.json(
          {
            ok: ready,
            status: ready ? 'ready' : 'not_ready',
            checks: {
              covision_app: {
                up: appDbReady,
                schemaMigrated,
                tableCount,
              },
              cms: {
                up: cmsReady,
                ...(cmsDetails ? { details: cmsDetails } : {}),
              },
            },
            correlationId,
          },
          { status: ready ? 200 : 503, headers },
        )
      },
    },
  },
})
