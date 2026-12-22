import { createFileRoute } from '@tanstack/react-router'
import { getDashboardOverview } from '../../../server/admin/dashboard-service'
import {
  adminJsonOk,
  requireAdminPermission,
} from '../../../server/admin/http-guard'
import { hasAdminPermission } from '../../../server/admin/permissions'

export const Route = createFileRoute('/api/admin/overview')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const guard = await requireAdminPermission(request, 'dashboard:view')
        if (!guard.ok) return guard.response

        const url = new URL(request.url)
        const from = url.searchParams.get('from') ?? undefined
        const to = url.searchParams.get('to') ?? undefined

        const overview = await getDashboardOverview({
          filters: { from, to },
          canReadLeads: hasAdminPermission(guard.auth.user.role, 'leads:read'),
        })

        return adminJsonOk(
          { overview },
          { status: 200, correlationId: guard.correlationId },
        )
      },
    },
  },
})
