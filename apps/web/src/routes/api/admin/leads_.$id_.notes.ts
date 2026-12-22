import { createFileRoute } from '@tanstack/react-router'
import {
  adminJsonError,
  adminJsonOk,
  parseAdminJsonBody,
  requireAdminPermission,
} from '../../../server/admin/http-guard'
import {
  addLeadInternalNote,
  AddLeadNoteSchema,
} from '../../../server/admin/leads-crm-service'

export const Route = createFileRoute('/api/admin/leads_/$id_/notes')({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const guard = await requireAdminPermission(request, 'leads:write')
        if (!guard.ok) return guard.response

        const parsed = await parseAdminJsonBody(request, AddLeadNoteSchema, guard.correlationId)
        if (!parsed.ok) return parsed.response

        const result = await addLeadInternalNote(params.id, parsed.data, {
          adminUserId: guard.auth.user.id,
          rawIp: guard.rawIp,
          correlationId: guard.correlationId,
        })

        if (result.status === 'not_found') {
          return adminJsonError(404, 'LEAD_NOT_FOUND', 'Lead record was not found.', {
            correlationId: guard.correlationId,
          })
        }

        return adminJsonOk(
          { note: result.note },
          { status: 201, correlationId: guard.correlationId },
        )
      },
    },
  },
})
