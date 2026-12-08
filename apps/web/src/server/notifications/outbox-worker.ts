import { eq, sql } from 'drizzle-orm'
import { getAppDb, type AppDatabase } from '../db/client'
import { ensureAppSchemaReady } from '../db/migrate'
import {
  notificationLogs,
  notificationOutbox,
  type NotificationOutboxRecord,
} from '../db/schema'
import { getMailTransport, type MailTransport } from './mailer'

export interface OutboxBatchSummary {
  claimed: number
  sent: number
  retried: number
  deadLettered: number
}

function buildMailSubjectAndBody(job: NotificationOutboxRecord): {
  subject: string
  text: string
} {
  const payload = job.payload || {}
  if (job.eventType === 'lead.created') {
    const ref = String(payload.referenceCode || job.aggregateId)
    const company = payload.company ? ` (${String(payload.company)})` : ''
    return {
      subject: `[CoVision Lead ${ref}] New enquiry${company}`,
      text: `Reference: ${ref}\nFull Name: ${String(payload.fullName || 'N/A')}\nWork Email: ${String(payload.workEmail || 'N/A')}\nService: ${String(payload.serviceInterest || 'General')}`,
    }
  }
  if (job.eventType === 'newsletter.confirmation_requested') {
    return {
      subject: 'Confirm your CoVision Infotech newsletter subscription',
      text: `Please confirm your subscription for ${String(payload.email || job.recipientEmail)}. Token reference issued.`,
    }
  }
  return {
    subject: `[CoVision Notification] ${job.eventType}`,
    text: JSON.stringify(payload),
  }
}

export function computeNextRetryDate(attemptNumber: number, nowMs = Date.now()): Date {
  const delaySeconds = Math.min(3600, 15 * 2 ** Math.max(0, attemptNumber - 1))
  return new Date(nowMs + delaySeconds * 1000)
}

export async function processNotificationOutboxBatch(options?: {
  limit?: number
  transport?: MailTransport
  db?: AppDatabase
  correlationId?: string
}): Promise<OutboxBatchSummary> {
  if (!options?.db) {
    await ensureAppSchemaReady()
  }
  const db = options?.db || getAppDb()
  const transport = options?.transport || getMailTransport()
  const limit = Math.max(1, Math.min(50, options?.limit ?? 10))

  // Claim due jobs atomically so concurrent workers never double-deliver
  const claimedJobs = await db.transaction(async (tx) => {
    const res = await tx.execute<{ id: string }>(sql`
      SELECT id
      FROM "notification_outbox"
      WHERE "status" IN ('pending', 'failed')
        AND "next_attempt_at" <= NOW()
        AND "attempt_count" < "max_attempts"
      ORDER BY "next_attempt_at" ASC, "created_at" ASC
      LIMIT ${limit}
      FOR UPDATE SKIP LOCKED
    `)

    const ids = res.rows.map((r) => r.id)
    if (ids.length === 0) {
      return [] as NotificationOutboxRecord[]
    }

    const updated = await tx
      .update(notificationOutbox)
      .set({
        status: 'processing',
        updatedAt: new Date(),
      })
      .where(sql`${notificationOutbox.id} IN (${sql.join(ids.map((id) => sql`${id}::uuid`), sql`, `)})`)
      .returning()

    return updated
  })

  const summary: OutboxBatchSummary = {
    claimed: claimedJobs.length,
    sent: 0,
    retried: 0,
    deadLettered: 0,
  }

  for (const job of claimedJobs) {
    const attemptNumber = job.attemptCount + 1
    const { subject, text } = buildMailSubjectAndBody(job)
    const correlationId = options?.correlationId || job.correlationId || null

    try {
      const delivery = await transport.sendMail({
        to: job.recipientEmail,
        subject,
        text,
        correlationId,
      })

      await db.transaction(async (tx) => {
        await tx.insert(notificationLogs).values({
          outboxId: job.id,
          channel: 'email',
          provider: delivery.provider,
          recipientEmail: job.recipientEmail,
          subject,
          attemptNumber,
          deliveryStatus: delivery.deliveryStatus,
          providerMessageId: delivery.providerMessageId,
          correlationId,
        })

        await tx
          .update(notificationOutbox)
          .set({
            status: 'sent',
            attemptCount: attemptNumber,
            processedAt: new Date(),
            lastError: null,
            updatedAt: new Date(),
          })
          .where(eq(notificationOutbox.id, job.id))
      })

      summary.sent += 1
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error)
      const exhausted = attemptNumber >= job.maxAttempts
      const nextStatus = exhausted ? 'dead_letter' : 'failed'

      await db.transaction(async (tx) => {
        await tx.insert(notificationLogs).values({
          outboxId: job.id,
          channel: 'email',
          provider: transport.name,
          recipientEmail: job.recipientEmail,
          subject,
          attemptNumber,
          deliveryStatus: 'failed',
          errorMessage,
          correlationId,
        })

        await tx
          .update(notificationOutbox)
          .set({
            status: nextStatus,
            attemptCount: attemptNumber,
            nextAttemptAt: computeNextRetryDate(attemptNumber),
            lastError: errorMessage,
            updatedAt: new Date(),
          })
          .where(eq(notificationOutbox.id, job.id))
      })

      if (exhausted) {
        summary.deadLettered += 1
      } else {
        summary.retried += 1
      }
    }
  }

  return summary
}
