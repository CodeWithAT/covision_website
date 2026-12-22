import { createFileRoute } from '@tanstack/react-router'
import { sql } from 'drizzle-orm'
import { z } from 'zod'
import {
  adminJsonError,
  adminJsonOk,
  parseAdminJsonBody,
  validateAdminCsrf,
} from '../../../server/admin/http-guard'
import { getTransportRuntimeStatus } from '../../../server/admin/notifications-admin-service'
import { ensureAppSchemaReady, getAppDb } from '../../../server/db'
import { recordAuditEvent } from '../../../server/db/audit'
import { requireAdminApiAuth } from '../../../server/http/api-helpers'
import { processNotificationOutboxBatch } from '../../../server/notifications/outbox-worker'
import { extractClientIp } from '../../../server/observability/correlation'

const OutboxProcessSchema = z.object({
  limit: z.number().int().min(1).max(50).optional(),
})

export const Route = createFileRoute('/api/admin/outbox')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = await requireAdminApiAuth(request, [
          'super_admin',
          'admin',
          'sales_manager',
          'marketing_admin',
          'editor',
          'viewer',
        ])
        if (!auth.ok) return auth.response

        await ensureAppSchemaReady()
        const counts = await getAppDb().execute<{ status: string; count: string }>(
          sql`SELECT status, COUNT(*)::text AS count FROM notification_outbox GROUP BY status`,
        )

        const byStatus: Record<string, number> = {}
        for (const row of counts.rows) {
          byStatus[row.status] = Number(row.count)
        }

        return adminJsonOk(
          {
            byStatus,
            transport: getTransportRuntimeStatus(),
          },
          { status: 200, correlationId: auth.correlationId },
        )
      },
      POST: async ({ request }) => {
        const auth = await requireAdminApiAuth(request, ['super_admin', 'admin'])
        if (!auth.ok) return auth.response

        const csrf = validateAdminCsrf(request)
        if (!csrf.ok) {
          return adminJsonError(403, csrf.code, csrf.message, {
            correlationId: auth.correlationId,
          })
        }

        const parsed = await parseAdminJsonBody(
          request,
          OutboxProcessSchema,
          auth.correlationId,
        )
        if (!parsed.ok) return parsed.response

        const transport = getTransportRuntimeStatus()
        const summary = await processNotificationOutboxBatch({
          limit: parsed.data.limit,
          correlationId: auth.correlationId,
        })

        await recordAuditEvent({
          actorType: 'admin_user',
          actorId: auth.context.user.id,
          action: 'notification.outbox_flushed',
          resourceType: 'notification_outbox',
          correlationId: auth.correlationId,
          rawIp: extractClientIp(request),
          metadata: {
            claimed: summary.claimed,
            sent: summary.sent,
            retried: summary.retried,
            deadLettered: summary.deadLettered,
            isLiveTransportConfigured: transport.isLiveTransportConfigured,
          },
        })

        return adminJsonOk(
          {
            summary,
            verifiedLiveTransport: transport.isLiveTransportConfigured,
            transport,
          },
          { status: 200, correlationId: auth.correlationId },
        )
      },
    },
  },
})
