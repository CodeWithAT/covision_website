import crypto from 'node:crypto'
import { createFileRoute } from '@tanstack/react-router'
import { getAppDb, notificationOutbox } from '../../server/db'
import { consumeInMemoryRateLimit } from '../../server/db/rate-limiter'
import { hashIpAddress } from '../../server/db/security-helpers'
import { jsonError, jsonSuccess, parseValidatedJson } from '../../server/http/api-helpers'
import {
  generateLeadReferenceCode,
  LeadSubmissionSchema,
  submitLeadWithOutbox,
} from '../../server/leads/service'
import {
  buildLeadConfirmationAutoReplyEmail,
  buildLeadNotificationEmail,
  getMailTransport,
  LoggingMailTransport,
  resolveLeadNotificationRouting,
  shouldSendVisitorAutoReply,
} from '../../server/notifications/mailer'
import { processNotificationOutboxBatch } from '../../server/notifications/outbox-worker'
import { extractClientIp, resolveCorrelationId } from '../../server/observability/correlation'
import { dispatchErrorAlert } from '../../server/observability/error-alerts'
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

        if (parsed.data.websiteUrl && parsed.data.websiteUrl.trim().length > 0) {
          writeStructuredLog('warn', 'api.leads.spam_blocked', {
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
              'Online enquiry persistence is not yet connected in this deployment. Please email contact@covisioninfotech.com directly.',
              { correlationId },
            )
          }

          const ipHash = hashIpAddress(rawIp)
          const rateLimit = consumeInMemoryRateLimit({
            bucketKey: `lead_submit:${ipHash}`,
            limit: 5,
            windowMs: 15 * 60 * 1000,
          })
          if (!rateLimit.allowed) {
            return jsonError(
              429,
              'RATE_LIMIT_EXCEEDED',
              'Too many enquiries submitted recently. Please wait before retrying.',
              { correlationId },
            )
          }

          const referenceCode = generateLeadReferenceCode()
          const createdAt = new Date().toISOString()
          const emailPayload = buildLeadNotificationEmail({
            referenceCode,
            fullName: parsed.data.fullName,
            workEmail: parsed.data.workEmail,
            phone: parsed.data.phone,
            company: parsed.data.company,
            serviceInterest: parsed.data.serviceInterest,
            budgetRange: parsed.data.budgetRange,
            message: parsed.data.message,
            sourcePath: parsed.data.sourcePath,
          })

          try {
            const routing = resolveLeadNotificationRouting(parsed.data.serviceInterest)
            const internalRecipient = routing.recipientEmail
            const delivery = await transport.sendMail({
              to: internalRecipient,
              ...emailPayload,
              correlationId,
            })

            writeStructuredLog('info', 'api.leads.emailed', {
              correlationId,
              referenceCode,
              routeKey: routing.routeKey,
              provider: delivery.provider,
              providerMessageId: delivery.providerMessageId,
            })

            if (shouldSendVisitorAutoReply(parsed.data.workEmail, internalRecipient)) {
              const autoReply = buildLeadConfirmationAutoReplyEmail({
                referenceCode,
                fullName: parsed.data.fullName,
                serviceInterest: parsed.data.serviceInterest,
                supportEmail: internalRecipient,
              })
              await transport
                .sendMail({
                  to: parsed.data.workEmail,
                  ...autoReply,
                  correlationId,
                })
                .then((replyDelivery) => {
                  writeStructuredLog('info', 'api.leads.autoreply_sent', {
                    correlationId,
                    referenceCode,
                    providerMessageId: replyDelivery.providerMessageId,
                  })
                })
                .catch((replyErr) => {
                  writeStructuredLog('warn', 'api.leads.autoreply_failed', {
                    correlationId,
                    referenceCode,
                    error: replyErr instanceof Error ? replyErr.message : String(replyErr),
                  })
                })
            } else {
              writeStructuredLog('info', 'api.leads.autoreply_skipped', {
                correlationId,
                referenceCode,
              })
            }

            return jsonSuccess(
              {
                ok: true,
                replayed: false,
                lead: {
                  id: crypto.randomUUID(),
                  referenceCode,
                  status: 'new',
                  createdAt,
                },
              },
              { status: 201, correlationId },
            )
          } catch (error) {
            writeStructuredLog('error', 'api.leads.mail_failed', {
              correlationId,
              referenceCode,
              error: error instanceof Error ? error.message : String(error),
            })
            await dispatchErrorAlert({
              source: 'mail_delivery_failed',
              severity: 'error',
              correlationId,
              pagePath: parsed.data.sourcePath || '/contact',
              category: 'smtp_delivery',
              errorCode: 'MAIL_DELIVERY_FAILED',
              errorName: error instanceof Error ? error.name || 'SmtpError' : 'SmtpError',
            }).catch(() => {})
            return jsonError(
              502,
              'MAIL_DELIVERY_FAILED',
              'Unable to deliver your enquiry right now. Please email contact@covisioninfotech.com directly.',
              { correlationId },
            )
          }
        }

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

        const routing = resolveLeadNotificationRouting(parsed.data.serviceInterest)
        const internalRecipient = routing.recipientEmail
        if (!result.replayed && shouldSendVisitorAutoReply(parsed.data.workEmail, internalRecipient)) {
          await getAppDb()
            .insert(notificationOutbox)
            .values({
              eventType: 'lead.auto_reply',
              aggregateType: 'lead',
              aggregateId: result.lead.id,
              recipientEmail: parsed.data.workEmail.trim().toLowerCase(),
              templateKey: 'lead_visitor_confirmation',
              payload: {
                leadId: result.lead.id,
                referenceCode: result.lead.referenceCode,
                fullName: parsed.data.fullName,
                serviceInterest: parsed.data.serviceInterest ?? null,
                supportEmail: internalRecipient,
              },
              correlationId,
            })
            .catch((enqueueErr) => {
              writeStructuredLog('warn', 'api.leads.autoreply_enqueue_failed', {
                correlationId,
                referenceCode: result.lead.referenceCode,
                error: enqueueErr instanceof Error ? enqueueErr.message : String(enqueueErr),
              })
            })
        }

        const activeTransport = getMailTransport()
        const inlineDispatch = process.env.OUTBOX_INLINE_DISPATCH !== 'false'
        if (inlineDispatch && !(activeTransport instanceof LoggingMailTransport) && !result.replayed) {
          await processNotificationOutboxBatch({ limit: 5, correlationId }).catch((err) => {
            writeStructuredLog('warn', 'api.leads.outbox_flush_failed', {
              correlationId,
              error: err instanceof Error ? err.message : String(err),
            })
          })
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
