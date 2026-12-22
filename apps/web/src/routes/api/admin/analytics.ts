import { createFileRoute } from '@tanstack/react-router'
import { getAnalyticsAndSearchReport } from '../../../server/admin/analytics-service'
import { adminJsonOk, requireAdminPermission } from '../../../server/admin/http-guard'

export const Route = createFileRoute('/api/admin/analytics')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const guard = await requireAdminPermission(request, 'dashboard:view')
        if (!guard.ok) return guard.response

        const url = new URL(request.url)
        const report = await getAnalyticsAndSearchReport({
          filters: {
            from: url.searchParams.get('from') ?? undefined,
            to: url.searchParams.get('to') ?? undefined,
          },
        })

        return adminJsonOk({ report }, { status: 200, correlationId: guard.correlationId })
      },
    },
  },
})
