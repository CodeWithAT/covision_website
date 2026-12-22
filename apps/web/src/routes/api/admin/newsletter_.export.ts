import { createFileRoute } from '@tanstack/react-router'
import { requireAdminPermission } from '../../../server/admin/http-guard'
import { exportNewsletterSubscribersCsv } from '../../../server/admin/newsletter-admin-service'

export const Route = createFileRoute('/api/admin/newsletter_/export')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const guard = await requireAdminPermission(request, 'newsletter:export')
        if (!guard.ok) return guard.response

        const url = new URL(request.url)
        const rawConfirmed = url.searchParams.get('confirmed')
        const confirmed =
          rawConfirmed === 'confirmed' || rawConfirmed === 'unconfirmed'
            ? rawConfirmed
            : 'all'

        const result = await exportNewsletterSubscribersCsv(
          {
            search: url.searchParams.get('search') ?? undefined,
            status: url.searchParams.get('status') ?? 'all',
            confirmed,
            from: url.searchParams.get('from') ?? undefined,
            to: url.searchParams.get('to') ?? undefined,
          },
          {
            adminUserId: guard.auth.user.id,
            rawIp: guard.rawIp,
            correlationId: guard.correlationId,
          },
        )

        return new Response(result.csv, {
          status: 200,
          headers: {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': `attachment; filename="${result.filename}"`,
            'Cache-Control': 'no-store, private, max-age=0',
            'X-Content-Type-Options': 'nosniff',
            'X-Correlation-Id': guard.correlationId,
          },
        })
      },
    },
  },
})
