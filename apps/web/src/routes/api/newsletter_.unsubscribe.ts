import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { jsonError, jsonSuccess, parseValidatedJson } from '../../server/http/api-helpers'
import { unsubscribeNewsletterSubscription } from '../../server/newsletter/service'
import { resolveCorrelationId } from '../../server/observability/correlation'

const TokenPayloadSchema = z.object({
  token: z.string().trim().min(10).max(200),
})

export const Route = createFileRoute('/api/newsletter_/unsubscribe')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const correlationId = resolveCorrelationId(request)
        const parsed = await parseValidatedJson(request, TokenPayloadSchema, correlationId)
        if (!parsed.ok) return parsed.response

        const unsubscribed = await unsubscribeNewsletterSubscription(parsed.data.token, {
          correlationId,
        })
        if (!unsubscribed) {
          return jsonError(404, 'INVALID_TOKEN', 'Unsubscribe token is invalid or expired.', {
            correlationId,
          })
        }
        return jsonSuccess({ ok: true, unsubscribed: true }, { correlationId })
      },
    },
  },
})
