import { createFileRoute } from '@tanstack/react-router'
import { jsonError, jsonSuccess, parseValidatedJson } from '../../server/http/api-helpers'
import { LeadSubmissionSchema, submitLeadWithOutbox } from '../../server/leads/service'
import { extractClientIp, resolveCorrelationId } from '../../server/observability/correlation'
import { writeStructuredLog } from '../../server/observability/logger'
import { ensureGracefulShutdownHooks } from '../../server/observability/shutdown'

export const Route = createFileRoute('/api/leads')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const correlationId = resolveCorrelationId(request)
        return jsonError(405, 'METHOD_NOT_ALLOWED', 'Use POST to submit an enquiry.', {
          correlationId,
        })
      },
      POST: async ({ request }) => {
        ensureGracefulShutdownHooks()
        const correlationId = resolveCorrelationId(request)
        const parsed = await parseValidatedJson(request, LeadSubmissionSchema, correlationId)
        if (!parsed.ok) return parsed.response

        const rawIp = extractClientIp(request)
        const idempotencyKey = request.headers.get('idempotency-key')
        const userAgent = request.headers.get('user-agent')

        const result = await submitLeadWithOutbox(parsed.data, {
          rawIp,
          userAgent,
          idempotencyKey,
          correlationId,
        })

        if (!result.ok) {
          writeStructuredLog('warn', 'api.leads.rejected', {
            correlationId,
            status: result.status,
            reason: result.error,
          })
          return jsonError(
            result.status,
            result.status === 429 ? 'RATE_LIMIT_EXCEEDED' : 'IDEMPOTENCY_CONFLICT',
            result.error,
            { correlationId },
          )
        }

        writeStructuredLog('info', 'api.leads.accepted', {
          correlationId,
          leadId: result.lead.id,
          referenceCode: result.lead.referenceCode,
          replayed: result.replayed,
        })

        return jsonSuccess(
          {
            ok: true,
            replayed: result.replayed,
            lead: result.lead,
          },
          { status: result.status, correlationId },
        )
      },
    },
  },
})
