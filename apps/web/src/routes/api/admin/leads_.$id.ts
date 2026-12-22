import { createFileRoute } from '@tanstack/react-router'
import {
  adminJsonError,
  adminJsonOk,
  parseAdminJsonBody,
  requireAdminPermission,
} from '../../../server/admin/http-guard'
import {
  getLeadDetailAdmin,
  updateLeadAdminWorkflow,
  UpdateLeadWorkflowSchema,
} from '../../../server/admin/leads-crm-service'

export const Route = createFileRoute('/api/admin/leads_/$id')({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const guard = await requireAdminPermission(request, 'leads:read')
        if (!guard.ok) return guard.response

        const lead = await getLeadDetailAdmin(params.id)
        if (!lead) {
          return adminJsonError(404, 'LEAD_NOT_FOUND', 'Lead record was not found.', {
            correlationId: guard.correlationId,
          })
        }

        return adminJsonOk({ lead }, { status: 200, correlationId: guard.correlationId })
      },
      PATCH: async ({ request, params }) => {
        const guard = await requireAdminPermission(request, 'leads:write')
        if (!guard.ok) return guard.response

        const parsed = await parseAdminJsonBody(
          request,
          UpdateLeadWorkflowSchema,
          guard.correlationId,
        )
        if (!parsed.ok) return parsed.response

        const result = await updateLeadAdminWorkflow(params.id, parsed.data, {
          adminUserId: guard.auth.user.id,
          rawIp: guard.rawIp,
          correlationId: guard.correlationId,
        })

        if (result.status === 'not_found') {
          return adminJsonError(404, 'LEAD_NOT_FOUND', 'Lead record was not found.', {
            correlationId: guard.correlationId,
          })
        }
        if (result.status === 'invalid_assignee' || result.status === 'invalid_follow_up') {
          return adminJsonError(400, 'VALIDATION_ERROR', result.message, {
            correlationId: guard.correlationId,
          })
        }

        return adminJsonOk(
          { lead: result.lead },
          { status: 200, correlationId: guard.correlationId },
        )
      },
    },
  },
})
