import { createFileRoute } from '@tanstack/react-router'
import { jsonError, jsonSuccess, parseValidatedJson } from '../../server/http/api-helpers'
import {
  NewsletterSubscribeSchema,
  subscribeNewsletter,
} from '../../server/newsletter/service'
import { extractClientIp, resolveCorrelationId } from '../../server/observability/correlation'
import { writeStructuredLog } from '../../server/observability/logger'
import { ensureGracefulShutdownHooks } from '../../server/observability/shutdown'

export const Route = createFileRoute('/api/newsletter')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        ensureGracefulShutdownHooks()
        const correlationId = resolveCorrelationId(request)
        const parsed = await parseValidatedJson(
          request,
          NewsletterSubscribeSchema,
          correlationId,
        )
        if (!parsed.ok) return parsed.response

        const rawIp = extractClientIp(request)
        const result = await subscribeNewsletter(parsed.data, {
          rawIp,
          correlationId,
        })

        if (!result.ok) {
          return jsonError(429, 'RATE_LIMIT_EXCEEDED', result.error, { correlationId })
        }

        writeStructuredLog('info', 'api.newsletter.subscribed', {
          correlationId,
          subscriptionId: result.id,
          status: result.status,
        })

        // Do not expose raw verification/unsubscribe tokens in public JSON responses
        return jsonSuccess(
          {
            ok: true,
            subscription: {
              id: result.id,
              status: result.status,
            },
          },
          { status: 202, correlationId },
        )
      },
    },
  },
})
