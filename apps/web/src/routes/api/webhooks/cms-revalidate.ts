import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { invalidateArticleCache, verifyWebhookSignature } from '../../../server/cms-client'
import { invalidateContentCache } from '../../../server/cms/content-api'
import { recordAuditEvent } from '../../../server/db'
import { resolveCorrelationId } from '../../../server/observability/correlation'
import { writeStructuredLog } from '../../../server/observability/logger'
import {
  buildIndexNowTargetUrls,
  resolveIndexNowConfig,
  submitIndexNowUrls,
} from '../../../server/seo/indexnow'

const WebhookPayloadSchema = z.object({
  event: z.enum(['publish', 'unpublish', 'delete', 'global_update']),
  collection: z.string(),
  slug: z.string().optional(),
})

export const Route = createFileRoute('/api/webhooks/cms-revalidate')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawBody = await request.text()
        const timestamp = request.headers.get('x-covision-timestamp')
        const signature = request.headers.get('x-covision-signature')

        if (!verifyWebhookSignature(rawBody, timestamp, signature)) {
          return Response.json(
            { ok: false, error: 'Invalid or expired webhook signature' },
            { status: 401 },
          )
        }

        let parsedJson: unknown
        try {
          parsedJson = JSON.parse(rawBody)
        } catch {
          return Response.json(
            { ok: false, error: 'Malformed JSON body' },
            { status: 400 },
          )
        }

        const parsed = WebhookPayloadSchema.safeParse(parsedJson)
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: 'Invalid webhook payload' },
            { status: 400 },
          )
        }

        const correlationId = resolveCorrelationId(request)
        const cacheResult = invalidateArticleCache(parsed.data.slug)
        const contentCacheResult = invalidateContentCache(
          parsed.data.collection,
          parsed.data.slug,
        )

        const indexNowConfig = resolveIndexNowConfig()
        const indexNowUrls = buildIndexNowTargetUrls({
          collection: parsed.data.collection,
          slug: parsed.data.slug,
          event: parsed.data.event,
          publicBaseUrl: indexNowConfig.publicBaseUrl,
        })
        const indexNowResult = await submitIndexNowUrls(indexNowUrls, {
          config: indexNowConfig,
          correlationId,
        })

        const clientIp = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip')

        await recordAuditEvent({
          actorType: 'cms_webhook',
          action: `cms.${parsed.data.event}`,
          resourceType: parsed.data.collection,
          resourceId: parsed.data.slug ?? null,
          correlationId,
          rawIp: clientIp,
          metadata: {
            revalidated: cacheResult,
            contentCacheResult,
            indexNow: {
              attempted: indexNowResult.attempted,
              ok: indexNowResult.ok,
              submittedCount: indexNowResult.submittedCount,
              skippedReason: indexNowResult.skippedReason ?? null,
            },
          },
        })

        writeStructuredLog('info', 'webhook.cms.revalidated', {
          correlationId,
          event: parsed.data.event,
          collection: parsed.data.collection,
          slug: parsed.data.slug ?? null,
          indexNowSubmitted: indexNowResult.submittedCount,
        })

        return Response.json({
          ok: true,
          revalidated: cacheResult,
          loggedToAppDb: true,
          indexNow: {
            attempted: indexNowResult.attempted,
            ok: indexNowResult.ok,
            submittedCount: indexNowResult.submittedCount,
            skippedReason: indexNowResult.skippedReason,
          },
        })
      },
    },
  },
})
