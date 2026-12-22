import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import {
  adminJsonError,
  adminJsonOk,
  parseAdminJsonBody,
  validateAdminCsrf,
} from '../../../server/admin/http-guard'
import {
  listLeadsAdmin,
  updateLeadAdminWorkflow,
  type LeadSortField,
} from '../../../server/admin/leads-crm-service'
import { LEAD_PRIORITIES, LEAD_STATUSES } from '../../../server/db'
import { requireAdminApiAuth } from '../../../server/http/api-helpers'
import { extractClientIp } from '../../../server/observability/correlation'

const LeadLegacyPatchSchema = z.object({
  leadId: z.string().uuid(),
  status: z.enum(LEAD_STATUSES).optional(),
  priority: z.enum(LEAD_PRIORITIES).optional(),
  assignedAdminId: z.string().uuid().nullable().optional(),
  followUpAt: z.string().trim().max(64).nullable().optional(),
  note: z.string().trim().max(1500).optional(),
  statusNote: z.string().trim().max(1500).optional(),
})

const VALID_SORT_FIELDS = new Set<LeadSortField>([
  'created_at',
  'updated_at',
  'follow_up_at',
  'status',
  'priority',
  'full_name',
])

export const Route = createFileRoute('/api/admin/leads')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = await requireAdminApiAuth(request, [
          'super_admin',
          'admin',
          'sales_manager',
          'viewer',
        ])
        if (!auth.ok) return auth.response

        const url = new URL(request.url)
        const rawLimit = url.searchParams.get('limit')
        const rawPageSize = url.searchParams.get('pageSize') ?? rawLimit
        const rawOffset = url.searchParams.get('offset')
        const pageSize = Math.min(Math.max(1, Number(rawPageSize || 15) || 15), 100)
        const rawPage = url.searchParams.get('page')
        const page = rawPage
          ? Math.max(1, Number(rawPage) || 1)
          : rawOffset
            ? Math.floor(Math.max(0, Number(rawOffset) || 0) / pageSize) + 1
            : 1

        const rawSortBy = url.searchParams.get('sortBy') as LeadSortField | null
        const sortBy: LeadSortField =
          rawSortBy && VALID_SORT_FIELDS.has(rawSortBy) ? rawSortBy : 'created_at'
        const sortDir = url.searchParams.get('sortDir') === 'asc' ? 'asc' : 'desc'
        const rawFollowUp = url.searchParams.get('followUp')
        const followUpFilter =
          rawFollowUp === 'scheduled' || rawFollowUp === 'overdue' ? rawFollowUp : 'all'

        const result = await listLeadsAdmin({
          search: url.searchParams.get('search') ?? undefined,
          status: url.searchParams.get('status') ?? 'all',
          priority: url.searchParams.get('priority') ?? 'all',
          assignedAdminId: url.searchParams.get('assignedAdminId') ?? 'all',
          followUpFilter,
          from: url.searchParams.get('from') ?? undefined,
          to: url.searchParams.get('to') ?? undefined,
          sortBy,
          sortDir,
          page,
          pageSize,
        })

        return adminJsonOk(
          {
            count: result.items.length,
            leads: result.items,
            items: result.items,
            total: result.total,
            page: result.page,
            pageSize: result.pageSize,
            totalPages: result.totalPages,
            statusCounts: result.statusCounts,
            assignableAdmins: result.assignableAdmins,
          },
          { status: 200, correlationId: auth.correlationId },
        )
      },
      PATCH: async ({ request }) => {
        const auth = await requireAdminApiAuth(request, ['super_admin', 'admin', 'sales_manager'])
        if (!auth.ok) return auth.response

        const csrf = validateAdminCsrf(request)
        if (!csrf.ok) {
          return adminJsonError(403, csrf.code, csrf.message, {
            correlationId: auth.correlationId,
          })
        }

        const parsed = await parseAdminJsonBody(
          request,
          LeadLegacyPatchSchema,
          auth.correlationId,
        )
        if (!parsed.ok) return parsed.response

        const result = await updateLeadAdminWorkflow(
          parsed.data.leadId,
          {
            status: parsed.data.status,
            priority: parsed.data.priority,
            assignedAdminId: parsed.data.assignedAdminId,
            followUpAt: parsed.data.followUpAt,
            statusNote: parsed.data.statusNote ?? parsed.data.note,
          },
          {
            adminUserId: auth.context.user.id,
            rawIp: extractClientIp(request),
            correlationId: auth.correlationId,
          },
        )

        if (result.status === 'not_found') {
          return adminJsonError(404, 'LEAD_NOT_FOUND', 'Lead record was not found.', {
            correlationId: auth.correlationId,
          })
        }
        if (result.status === 'invalid_assignee' || result.status === 'invalid_follow_up') {
          return adminJsonError(400, 'VALIDATION_ERROR', result.message, {
            correlationId: auth.correlationId,
          })
        }

        return adminJsonOk(
          { lead: result.lead },
          { status: 200, correlationId: auth.correlationId },
        )
      },
    },
  },
})
