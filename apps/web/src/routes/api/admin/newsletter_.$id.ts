import { createFileRoute } from '@tanstack/react-router'
import {
  adminJsonError,
  adminJsonOk,
  parseAdminJsonBody,
  requireAdminPermission,
} from '../../../server/admin/http-guard'
import {
  AdminUpdateNewsletterSchema,
  getNewsletterSubscriberDetailAdmin,
  updateNewsletterSubscriberStatusAdmin,
} from '../../../server/admin/newsletter-admin-service'

export const Route = createFileRoute('/api/admin/newsletter_/$id')({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const guard = await requireAdminPermission(request, 'newsletter:read')
        if (!guard.ok) return guard.response

        const subscriber = await getNewsletterSubscriberDetailAdmin(params.id)
        if (!subscriber) {
          return adminJsonError(404, 'SUBSCRIBER_NOT_FOUND', 'Newsletter subscriber not found.', {
            correlationId: guard.correlationId,
          })
        }

        return adminJsonOk({ subscriber }, { status: 200, correlationId: guard.correlationId })
      },
      PATCH: async ({ request, params }) => {
        const guard = await requireAdminPermission(request, 'newsletter:write')
        if (!guard.ok) return guard.response

        const parsed = await parseAdminJsonBody(
          request,
          AdminUpdateNewsletterSchema,
          guard.correlationId,
        )
        if (!parsed.ok) return parsed.response

        const result = await updateNewsletterSubscriberStatusAdmin(params.id, parsed.data, {
          adminUserId: guard.auth.user.id,
          rawIp: guard.rawIp,
          correlationId: guard.correlationId,
        })

        if (result.status === 'not_found') {
          return adminJsonError(404, 'SUBSCRIBER_NOT_FOUND', 'Newsletter subscriber not found.', {
            correlationId: guard.correlationId,
          })
        }

        return adminJsonOk(
          { subscriber: result.subscriber },
          { status: 200, correlationId: guard.correlationId },
        )
      },
    },
  },
})
