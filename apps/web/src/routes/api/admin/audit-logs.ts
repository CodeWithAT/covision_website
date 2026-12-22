import { createFileRoute } from '@tanstack/react-router'
import { listAuditLogsAdmin } from '../../../server/admin/audit-service'
import {
  adminJsonError,
  adminJsonOk,
  requireAdminPermission,
} from '../../../server/admin/http-guard'

export const Route = createFileRoute('/api/admin/audit-logs')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const guard = await requireAdminPermission(request, 'audit:read')
        if (!guard.ok) return guard.response

        const url = new URL(request.url)
        const result = await listAuditLogsAdmin({
          action: url.searchParams.get('action') ?? 'all',
          resourceType: url.searchParams.get('resourceType') ?? 'all',
          actorType: url.searchParams.get('actorType') ?? 'all',
          search: url.searchParams.get('search') ?? undefined,
          from: url.searchParams.get('from') ?? undefined,
          to: url.searchParams.get('to') ?? undefined,
          page: Math.max(1, Number(url.searchParams.get('page') || 1) || 1),
          pageSize: Math.min(Math.max(1, Number(url.searchParams.get('pageSize') || 25) || 25), 100),
        })

        return adminJsonOk(result, { status: 200, correlationId: guard.correlationId })
      },
      POST: async () =>
        adminJsonError(405, 'AUDIT_IMMUTABLE', 'Audit history is read-only and immutable.'),
      PATCH: async () =>
        adminJsonError(405, 'AUDIT_IMMUTABLE', 'Audit history is read-only and immutable.'),
      DELETE: async () =>
        adminJsonError(405, 'AUDIT_IMMUTABLE', 'Audit history is read-only and immutable.'),
    },
  },
})
