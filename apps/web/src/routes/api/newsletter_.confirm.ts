import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { jsonError, jsonSuccess, parseValidatedJson } from '../../server/http/api-helpers'
import { confirmNewsletterSubscription } from '../../server/newsletter/service'
import { resolveCorrelationId } from '../../server/observability/correlation'

const TokenPayloadSchema = z.object({
  token: z.string().trim().min(10).max(200),
})

export const Route = createFileRoute('/api/newsletter_/confirm')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const correlationId = resolveCorrelationId(request)
        const parsed = await parseValidatedJson(request, TokenPayloadSchema, correlationId)
        if (!parsed.ok) return parsed.response

        const confirmed = await confirmNewsletterSubscription(parsed.data.token, {
          correlationId,
        })
        if (!confirmed) {
          return jsonError(404, 'INVALID_TOKEN', 'Confirmation token is invalid or already used.', {
            correlationId,
          })
        }
        return jsonSuccess({ ok: true, confirmed: true }, { correlationId })
      },
    },
  },
})
