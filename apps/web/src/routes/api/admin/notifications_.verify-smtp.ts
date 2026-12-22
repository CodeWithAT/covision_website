import { createFileRoute } from '@tanstack/react-router'
import {
  adminJsonOk,
  requireAdminPermission,
} from '../../../server/admin/http-guard'
import { recordAuditEvent } from '../../../server/db/audit'
import { verifySmtpTransportConnection } from '../../../server/notifications/mailer'

export const Route = createFileRoute('/api/admin/notifications_/verify-smtp')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const guard = await requireAdminPermission(request, 'notifications:retry')
        if (!guard.ok) return guard.response

        const result = await verifySmtpTransportConnection()

        await recordAuditEvent({
          actorType: 'admin_user',
          actorId: guard.auth.user.id,
          action: 'notification.smtp_verified',
          resourceType: 'notification_transport',
          correlationId: guard.correlationId,
          rawIp: guard.rawIp,
          metadata: {
            ok: result.ok,
            configured: result.configured,
            provider: result.provider,
            host: result.host ?? null,
            port: result.port ?? null,
          },
        })

        return adminJsonOk(
          { verification: result },
          { status: 200, correlationId: guard.correlationId },
        )
      },
    },
  },
})
