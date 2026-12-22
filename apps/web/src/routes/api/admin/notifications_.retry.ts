import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import {
  adminJsonError,
  adminJsonOk,
  parseAdminJsonBody,
  requireAdminPermission,
} from '../../../server/admin/http-guard'
import { retryOutboxJobAdmin } from '../../../server/admin/notifications-admin-service'

const RetrySchema = z.object({
  outboxId: z.string().uuid(),
})

export const Route = createFileRoute('/api/admin/notifications_/retry')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const guard = await requireAdminPermission(request, 'notifications:retry')
        if (!guard.ok) return guard.response

        const parsed = await parseAdminJsonBody(request, RetrySchema, guard.correlationId)
        if (!parsed.ok) return parsed.response

        const result = await retryOutboxJobAdmin(parsed.data.outboxId, {
          adminUserId: guard.auth.user.id,
          rawIp: guard.rawIp,
          correlationId: guard.correlationId,
        })

        if (result.status === 'not_found') {
          return adminJsonError(404, 'OUTBOX_JOB_NOT_FOUND', 'Notification outbox record not found.', {
            correlationId: guard.correlationId,
          })
        }

        if (result.status === 'duplicate_prevented') {
          return adminJsonError(409, 'DUPLICATE_DELIVERY_PREVENTED', result.reason, {
            correlationId: guard.correlationId,
          })
        }

        if (result.status === 'not_eligible') {
          return adminJsonError(409, 'RETRY_NOT_ELIGIBLE', result.reason, {
            correlationId: guard.correlationId,
          })
        }

        return adminJsonOk(
          {
            verifiedDelivered: result.verifiedDelivered,
            outcome: result.outcome,
            attemptCount: result.attemptCount,
            lastError: result.lastError,
            message: result.message,
          },
          { status: 200, correlationId: guard.correlationId },
        )
      },
    },
  },
})
