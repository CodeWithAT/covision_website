import { createFileRoute } from '@tanstack/react-router'
import { sql } from 'drizzle-orm'
import { z } from 'zod'
import { ensureAppSchemaReady, getAppDb } from '../../../server/db'
import {
  jsonSuccess,
  parseValidatedJson,
  requireAdminApiAuth,
} from '../../../server/http/api-helpers'
import { processNotificationOutboxBatch } from '../../../server/notifications/outbox-worker'

const OutboxProcessSchema = z.object({
  limit: z.number().int().min(1).max(50).optional(),
})

export const Route = createFileRoute('/api/admin/outbox')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = await requireAdminApiAuth(request, ['super_admin', 'admin'])
        if (!auth.ok) return auth.response

        await ensureAppSchemaReady()
        const counts = await getAppDb().execute<{ status: string; count: string }>(
          sql`SELECT status, COUNT(*)::text AS count FROM notification_outbox GROUP BY status`,
        )

        const byStatus: Record<string, number> = {}
        for (const row of counts.rows) {
          byStatus[row.status] = Number(row.count)
        }

        return jsonSuccess(
          {
            ok: true,
            byStatus,
          },
          { status: 200, correlationId: auth.correlationId },
        )
      },
      POST: async ({ request }) => {
        const auth = await requireAdminApiAuth(request, ['super_admin', 'admin'])
        if (!auth.ok) return auth.response

        const parsed = await parseValidatedJson(request, OutboxProcessSchema, auth.correlationId)
        if (!parsed.ok) return parsed.response

        const summary = await processNotificationOutboxBatch({
          limit: parsed.data.limit,
          correlationId: auth.correlationId,
        })

        return jsonSuccess(
          {
            ok: true,
            summary,
          },
          { status: 200, correlationId: auth.correlationId },
        )
      },
    },
  },
})
