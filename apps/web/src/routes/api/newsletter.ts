import crypto from 'node:crypto'
import { createFileRoute } from '@tanstack/react-router'
import { consumeInMemoryRateLimit } from '../../server/db/rate-limiter'
import { hashIpAddress } from '../../server/db/security-helpers'
import { jsonError, jsonSuccess, parseValidatedJson } from '../../server/http/api-helpers'
import {
  NewsletterSubscribeSchema,
  subscribeNewsletter,
} from '../../server/newsletter/service'
import {
  buildNewsletterNotificationEmail,
  getMailTransport,
  LoggingMailTransport,
  resolveNotificationRecipient,
} from '../../server/notifications/mailer'
import { processNotificationOutboxBatch } from '../../server/notifications/outbox-worker'
import { extractClientIp, resolveCorrelationId } from '../../server/observability/correlation'
import { writeStructuredLog } from '../../server/observability/logger'
import { ensureGracefulShutdownHooks } from '../../server/observability/shutdown'

export const Route = createFileRoute('/api/newsletter')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const correlationId = resolveCorrelationId(request)
        return jsonError(405, 'METHOD_NOT_ALLOWED', 'Use POST to subscribe to the newsletter.', {
          correlationId,
        })
      },
      POST: async ({ request }) => {
        ensureGracefulShutdownHooks()
        const correlationId = resolveCorrelationId(request)
        const parsed = await parseValidatedJson(
          request,
          NewsletterSubscribeSchema,
          correlationId,
        )
        if (!parsed.ok) return parsed.response

        if (parsed.data.websiteUrl && parsed.data.websiteUrl.trim().length > 0) {
          writeStructuredLog('warn', 'api.newsletter.spam_blocked', {
            correlationId,
            sourcePath: parsed.data.sourcePath,
          })
          return jsonError(
            400,
            'SPAM_DETECTED',
            'Unable to process automated submission. Please contact us directly by email.',
            { correlationId },
          )
        }

        const rawIp = extractClientIp(request)
        const hasDatabase = Boolean(process.env.DATABASE_URL || process.env.APP_DATABASE_URL)

        if (!hasDatabase) {
          const transport = getMailTransport()
          if (transport instanceof LoggingMailTransport) {
            return jsonError(
              503,
              'DATABASE_UNCONFIGURED',
              'Newsletter database persistence is not yet connected in this deployment. Please email contact@covisioninfotech.com to subscribe.',
              { correlationId },
            )
          }

          const ipHash = hashIpAddress(rawIp)
          const rateLimit = consumeInMemoryRateLimit({
            bucketKey: `newsletter:${ipHash}`,
            limit: 5,
            windowMs: 15 * 60 * 1000,
          })
          if (!rateLimit.allowed) {
            return jsonError(
              429,
              'RATE_LIMIT_EXCEEDED',
              'Too many subscription attempts. Please try again later.',
              { correlationId },
            )
          }

          const subscriptionId = crypto.randomUUID()
          const emailPayload = buildNewsletterNotificationEmail({
            email: parsed.data.email,
            fullName: parsed.data.fullName,
            sourcePath: parsed.data.sourcePath,
            topics: parsed.data.topics,
          })

          try {
            const delivery = await transport.sendMail({
              to: resolveNotificationRecipient(),
              ...emailPayload,
              correlationId,
            })

            writeStructuredLog('info', 'api.newsletter.emailed', {
              correlationId,
              subscriptionId,
              provider: delivery.provider,
              providerMessageId: delivery.providerMessageId,
            })

            return jsonSuccess(
              {
                ok: true,
                subscription: {
                  id: subscriptionId,
                  status: 'pending_verification',
                },
              },
              { status: 202, correlationId },
            )
          } catch (error) {
            writeStructuredLog('error', 'api.newsletter.mail_failed', {
              correlationId,
              subscriptionId,
              error: error instanceof Error ? error.message : String(error),
            })
            return jsonError(
              502,
              'MAIL_DELIVERY_FAILED',
              'Unable to register subscription right now. Please email contact@covisioninfotech.com directly.',
              { correlationId },
            )
          }
        }

        const result = await subscribeNewsletter(parsed.data, {
          rawIp,
          correlationId,
        })

        if (!result.ok) {
          return jsonError(429, 'RATE_LIMIT_EXCEEDED', result.error, { correlationId })
        }

        if (
          process.env.OUTBOX_INLINE_DISPATCH !== 'false' &&
          !(getMailTransport() instanceof LoggingMailTransport)
        ) {
          await processNotificationOutboxBatch({ limit: 5, correlationId }).catch((err) => {
            writeStructuredLog('warn', 'api.newsletter.outbox_flush_failed', {
              correlationId,
              error: err instanceof Error ? err.message : String(err),
            })
          })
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
