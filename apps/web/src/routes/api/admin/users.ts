import { createFileRoute } from '@tanstack/react-router'
import {
  adminJsonError,
  adminJsonOk,
  parseAdminJsonBody,
  requireAdminPermission,
} from '../../../server/admin/http-guard'
import { ADMIN_ROLE_LABELS } from '../../../server/admin/permissions'
import {
  createAdminUserAccount,
  CreateAdminUserSchema,
  listAdminUsersForManagement,
  updateAdminUserAccount,
  UpdateAdminUserSchema,
} from '../../../server/admin/user-service'

export const Route = createFileRoute('/api/admin/users')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const guard = await requireAdminPermission(request, 'users:read')
        if (!guard.ok) return guard.response

        const users = await listAdminUsersForManagement()
        return adminJsonOk(
          { users, roleLabels: ADMIN_ROLE_LABELS },
          { status: 200, correlationId: guard.correlationId },
        )
      },
      POST: async ({ request }) => {
        const guard = await requireAdminPermission(request, 'users:manage')
        if (!guard.ok) return guard.response

        const parsed = await parseAdminJsonBody(
          request,
          CreateAdminUserSchema,
          guard.correlationId,
        )
        if (!parsed.ok) return parsed.response

        const result = await createAdminUserAccount(parsed.data, {
          adminUserId: guard.auth.user.id,
          rawIp: guard.rawIp,
          correlationId: guard.correlationId,
        })

        if (result.status === 'conflict') {
          return adminJsonError(409, 'USER_ALREADY_EXISTS', result.message, {
            correlationId: guard.correlationId,
          })
        }

        return adminJsonOk(
          { user: result.user },
          { status: 201, correlationId: guard.correlationId },
        )
      },
      PATCH: async ({ request }) => {
        const guard = await requireAdminPermission(request, 'users:manage')
        if (!guard.ok) return guard.response

        const parsed = await parseAdminJsonBody(
          request,
          UpdateAdminUserSchema,
          guard.correlationId,
        )
        if (!parsed.ok) return parsed.response

        const result = await updateAdminUserAccount(parsed.data, {
          adminUserId: guard.auth.user.id,
          rawIp: guard.rawIp,
          correlationId: guard.correlationId,
        })

        if (result.status === 'not_found') {
          return adminJsonError(404, 'ADMIN_USER_NOT_FOUND', 'Admin user not found.', {
            correlationId: guard.correlationId,
          })
        }

        if (result.status === 'forbidden_self_lockout') {
          return adminJsonError(409, 'SELF_LOCKOUT_PREVENTED', result.message, {
            correlationId: guard.correlationId,
          })
        }

        return adminJsonOk(
          { user: result.user },
          { status: 200, correlationId: guard.correlationId },
        )
      },
    },
  },
})
