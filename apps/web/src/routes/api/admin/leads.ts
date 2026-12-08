import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { LEAD_PRIORITIES, LEAD_STATUSES, type LeadStatus } from '../../../server/db'
import {
  jsonError,
  jsonSuccess,
  parseValidatedJson,
  requireAdminApiAuth,
} from '../../../server/http/api-helpers'
import { listLeads, updateLeadStatus } from '../../../server/leads/service'

const LeadUpdateSchema = z.object({
  leadId: z.string().uuid(),
  status: z.enum(LEAD_STATUSES),
  priority: z.enum(LEAD_PRIORITIES).optional(),
  note: z.string().trim().max(1000).optional(),
})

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
        const rawStatus = url.searchParams.get('status')
        const limit = Number(url.searchParams.get('limit') || 25)
        const offset = Number(url.searchParams.get('offset') || 0)

        const statusFilter =
          rawStatus && LEAD_STATUSES.includes(rawStatus as LeadStatus)
            ? (rawStatus as LeadStatus)
            : undefined

        const rows = await listLeads({ status: statusFilter, limit, offset })
        const sanitized = rows.map((row) => ({
          id: row.id,
          referenceCode: row.referenceCode,
          fullName: row.fullName,
          workEmail: row.workEmail,
          company: row.company,
          serviceInterest: row.serviceInterest,
          budgetRange: row.budgetRange,
          status: row.status,
          priority: row.priority,
          sourcePath: row.sourcePath,
          createdAt: row.createdAt.toISOString(),
          updatedAt: row.updatedAt.toISOString(),
        }))

        return jsonSuccess(
          {
            ok: true,
            count: sanitized.length,
            leads: sanitized,
          },
          { status: 200, correlationId: auth.correlationId },
        )
      },
      PATCH: async ({ request }) => {
        const auth = await requireAdminApiAuth(request, ['super_admin', 'admin', 'sales_manager'])
        if (!auth.ok) return auth.response

        const parsed = await parseValidatedJson(request, LeadUpdateSchema, auth.correlationId)
        if (!parsed.ok) return parsed.response

        const updated = await updateLeadStatus({
          leadId: parsed.data.leadId,
          newStatus: parsed.data.status,
          priority: parsed.data.priority,
          adminUserId: auth.context.user.id,
          note: parsed.data.note,
          correlationId: auth.correlationId,
        })

        if (!updated) {
          return jsonError(404, 'LEAD_NOT_FOUND', 'Lead record was not found.', {
            correlationId: auth.correlationId,
          })
        }

        return jsonSuccess(
          {
            ok: true,
            lead: {
              id: updated.id,
              referenceCode: updated.referenceCode,
              status: updated.status,
              priority: updated.priority,
              updatedAt: updated.updatedAt.toISOString(),
            },
          },
          { status: 200, correlationId: auth.correlationId },
        )
      },
    },
  },
})
