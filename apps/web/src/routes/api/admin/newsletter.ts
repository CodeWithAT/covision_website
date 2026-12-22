import { createFileRoute } from '@tanstack/react-router'
import {
  adminJsonOk,
  requireAdminPermission,
} from '../../../server/admin/http-guard'
import { listNewsletterSubscribersAdmin } from '../../../server/admin/newsletter-admin-service'

export const Route = createFileRoute('/api/admin/newsletter')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const guard = await requireAdminPermission(request, 'newsletter:read')
        if (!guard.ok) return guard.response

        const url = new URL(request.url)
        const rawConfirmed = url.searchParams.get('confirmed')
        const confirmed =
          rawConfirmed === 'confirmed' || rawConfirmed === 'unconfirmed'
            ? rawConfirmed
            : 'all'

        const result = await listNewsletterSubscribersAdmin({
          search: url.searchParams.get('search') ?? undefined,
          status: url.searchParams.get('status') ?? 'all',
          confirmed,
          from: url.searchParams.get('from') ?? undefined,
          to: url.searchParams.get('to') ?? undefined,
          sortDir: url.searchParams.get('sortDir') === 'asc' ? 'asc' : 'desc',
          page: Math.max(1, Number(url.searchParams.get('page') || 1) || 1),
          pageSize: Math.min(Math.max(1, Number(url.searchParams.get('pageSize') || 20) || 20), 100),
        })

        return adminJsonOk(result, { status: 200, correlationId: guard.correlationId })
      },
    },
  },
})
