import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { analyticsEvents, getAppDb } from '../../server/db'
import { consumeInMemoryRateLimit } from '../../server/db/rate-limiter'
import { hashIpAddress } from '../../server/db/security-helpers'
import { jsonError, parseValidatedJson } from '../../server/http/api-helpers'
import { extractClientIp, resolveCorrelationId } from '../../server/observability/correlation'
import { dispatchErrorAlert } from '../../server/observability/error-alerts'
import { writeStructuredLog } from '../../server/observability/logger'

export const TelemetryEventSchema = z
  .object({
    event: z.enum([
      'page_view',
      'lead_intent_selected',
      'lead_form_validation_error',
      'lead_form_submitted',
      'consultation_requested',
      'newsletter_subscribed',
      'service_engaged',
      'product_engaged',
      'product_demo_cta_clicked',
      'product_page_scroll_depth',
      'article_read',
      'cta_clicked',
      'recently_viewed_opened',
      'recently_viewed_clicked',
      'global_search_selected',
      'web_vital_reported',
      'client_error',
    ]),
    props: z
      .object({
        intent: z.string().trim().max(40).optional(),
        field: z.string().trim().max(60).optional(),
        page_path: z.string().trim().max(120).optional(),
        product_slug: z.string().trim().max(80).optional(),
        service_slug: z.string().trim().max(80).optional(),
        category: z.string().trim().max(60).optional(),
        metric_name: z.enum(['LCP', 'INP', 'CLS', 'FCP', 'TTFB']).optional(),
        metric_value: z.number().finite().min(0).max(600_000).optional(),
        metric_rating: z.enum(['good', 'needs-improvement', 'poor']).optional(),
        result_count: z.number().int().min(0).max(500).optional(),
        cta_location: z.string().trim().max(60).optional(),
        scroll_depth_pct: z.number().int().min(0).max(100).optional(),
        source_channel: z.string().trim().max(40).optional(),
        replayed: z.boolean().optional(),
        dedupe_key: z.string().trim().max(120).optional(),
      })
      .strict()
      .default({}),
  })
  .strict()

export const Route = createFileRoute('/api/telemetry')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const correlationId = resolveCorrelationId(request)
        return jsonError(405, 'METHOD_NOT_ALLOWED', 'Use POST to record telemetry events.', {
          correlationId,
        })
      },
      POST: async ({ request }) => {
        const correlationId = resolveCorrelationId(request)
        const ip = extractClientIp(request)
        const ipHash = hashIpAddress(ip)
        const rate = consumeInMemoryRateLimit({
          bucketKey: `telemetry:${ipHash}`,
          limit: 120,
          windowMs: 60_000,
        })
        if (!rate.allowed) {
          return jsonError(429, 'RATE_LIMITED', 'Telemetry rate limit exceeded.', {
            correlationId,
          })
        }

        const parsed = await parseValidatedJson(request, TelemetryEventSchema, correlationId)
        if (!parsed.ok) return parsed.response

        const { event, props } = parsed.data

        if (!props.replayed && (process.env.DATABASE_URL || process.env.APP_DATABASE_URL)) {
          try {
            await getAppDb()
              .insert(analyticsEvents)
              .values({
                eventName: event,
                pagePath: props.page_path || '/',
                intent:
                  props.intent ??
                  (event === 'client_error' || event === 'lead_form_validation_error'
                    ? props.field ?? null
                    : null),
                productSlug: props.product_slug ?? null,
                serviceSlug: props.service_slug ?? null,
                category: props.category ?? null,
                metricName: props.metric_name ?? null,
                metricValue: props.metric_value ?? null,
                metricRating: props.metric_rating ?? null,
                ctaLocation: props.cta_location ?? null,
                replayed: Boolean(props.replayed),
                dedupeKey: props.dedupe_key ?? null,
              })
              .onConflictDoNothing()
          } catch (err) {
            writeStructuredLog('warn', 'telemetry.db_persist_skipped', {
              correlationId,
              event,
              error: err instanceof Error ? err.message : String(err),
            })
          }
        }

        writeStructuredLog(event === 'client_error' ? 'error' : 'info', 'telemetry.event', {
          correlationId,
          event,
          ...props,
        })

        if (event === 'client_error' && !props.replayed) {
          await dispatchErrorAlert({
            source: 'client_error',
            severity: 'error',
            correlationId,
            pagePath: props.page_path || '/',
            category: props.category || 'runtime_error',
            errorCode: 'CLIENT_RUNTIME_ERROR',
            errorName: props.field || 'Error',
          }).catch(() => {})
        }

        return new Response(null, {
          status: 204,
          headers: {
            'Cache-Control': 'no-store',
            'x-correlation-id': correlationId,
          },
        })
      },
    },
  },
})
