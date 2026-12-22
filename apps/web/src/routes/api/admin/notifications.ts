import { createFileRoute } from '@tanstack/react-router'
import {
  adminJsonOk,
  requireAdminPermission,
} from '../../../server/admin/http-guard'
import {
  listNotificationsAdmin,
  type DeliveryVerificationState,
} from '../../../server/admin/notifications-admin-service'

const VALID_VERIFICATION_STATES = new Set<DeliveryVerificationState>([
  'verified_delivered',
  'simulated_only',
  'pending',
  'processing',
  'failed',
  'dead_letter',
])

export const Route = createFileRoute('/api/admin/notifications')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const guard = await requireAdminPermission(request, 'notifications:read')
        if (!guard.ok) return guard.response

        const url = new URL(request.url)
        const rawVerif = url.searchParams.get('verificationState') as
          | DeliveryVerificationState
          | 'all'
          | null
        const verificationState: DeliveryVerificationState | 'all' =
          rawVerif && VALID_VERIFICATION_STATES.has(rawVerif as DeliveryVerificationState)
            ? (rawVerif as DeliveryVerificationState)
            : 'all'

        const result = await listNotificationsAdmin({
          status: url.searchParams.get('status') ?? 'all',
          verificationState,
          search: url.searchParams.get('search') ?? undefined,
          from: url.searchParams.get('from') ?? undefined,
          to: url.searchParams.get('to') ?? undefined,
          page: Math.max(1, Number(url.searchParams.get('page') || 1) || 1),
          pageSize: Math.min(Math.max(1, Number(url.searchParams.get('pageSize') || 20) || 20), 100),
        })

        return adminJsonOk(result, { status: 200, correlationId: guard.correlationId })
      },
    },
  },
})
