import { createFileRoute } from '@tanstack/react-router'
import { ADMIN_ROLES } from '../../../../server/db'
import { jsonSuccess, requireAdminApiAuth } from '../../../../server/http/api-helpers'

export const Route = createFileRoute('/api/admin/auth/me')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = await requireAdminApiAuth(request, ADMIN_ROLES)
        if (!auth.ok) return auth.response

        return jsonSuccess(
          {
            ok: true,
            user: auth.context.user,
          },
          { status: 200, correlationId: auth.correlationId },
        )
      },
    },
  },
})
