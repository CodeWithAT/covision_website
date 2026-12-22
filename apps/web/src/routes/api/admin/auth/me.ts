import { createFileRoute } from '@tanstack/react-router'
import {
  adminJsonOk,
  requireAdminPermission,
  resolvePayloadCmsAdminUrl,
} from '../../../../server/admin/http-guard'
import {
  getAdminRoleLabel,
  getRolePermissions,
} from '../../../../server/admin/permissions'

export const Route = createFileRoute('/api/admin/auth/me')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const guard = await requireAdminPermission(request, 'dashboard:view')
        if (!guard.ok) return guard.response

        const { user } = guard.auth
        return adminJsonOk(
          {
            user: {
              ...user,
              roleLabel: getAdminRoleLabel(user.role),
              permissions: getRolePermissions(user.role),
            },
            cmsAdminUrl: resolvePayloadCmsAdminUrl(),
          },
          { status: 200, correlationId: guard.correlationId },
        )
      },
    },
  },
})
