import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { recordAuditEvent } from '../db/audit'
import { getAppDb, type AppDatabase } from '../db/client'
import { ensureAppSchemaReady } from '../db/migrate'
import { consumeRateLimit } from '../db/rate-limiter'
import { newsletterSubscriptions, notificationOutbox } from '../db/schema'
import { generateOpaqueToken, hashIpAddress, hashOpaqueToken } from '../db/security-helpers'

export const NewsletterSubscribeSchema = z.object({
  email: z.string().trim().email().max(320),
  fullName: z.string().trim().max(160).optional().nullable(),
  sourcePath: z.string().trim().max(512).default('/'),
  topics: z.array(z.string().trim().min(1).max(60)).max(10).default([]),
  websiteUrl: z.string().max(500).optional().nullable(),
  consentAccepted: z.literal(true),
})

export type NewsletterSubscribeInput = z.infer<typeof NewsletterSubscribeSchema>

export async function subscribeNewsletter(
  input: NewsletterSubscribeInput,
  context: {
    rawIp: string
    correlationId?: string | null
    db?: AppDatabase
  },
): Promise<
  | {
      ok: true
      id: string
      status: string
      confirmationToken: string
      unsubscribeToken: string
    }
  | { ok: false; status: 429; error: string }
> {
  if (!context.db) {
    await ensureAppSchemaReady()
  }
  const db = context.db || getAppDb()
  const ipHash = hashIpAddress(context.rawIp)

  const rateLimit = await consumeRateLimit({
    bucketKey: `newsletter:${ipHash}`,
    limit: 5,
    windowMs: 15 * 60 * 1000,
    db,
  })
  if (!rateLimit.allowed) {
    return {
      ok: false,
      status: 429,
      error: 'Too many subscription attempts. Please try again later.',
    }
  }

  const normalizedEmail = input.email.trim().toLowerCase()
  const rawConfirmToken = generateOpaqueToken(24)
  const rawUnsubToken = generateOpaqueToken(24)

  return db.transaction(async (tx) => {
    const [subscription] = await tx
      .insert(newsletterSubscriptions)
      .values({
        email: normalizedEmail,
        fullName: input.fullName ?? null,
        status: 'pending_verification',
        sourcePath: input.sourcePath,
        topics: input.topics,
        confirmationTokenHash: hashOpaqueToken(rawConfirmToken),
        unsubscribeTokenHash: hashOpaqueToken(rawUnsubToken),
        consentAccepted: true,
        consentIpHash: ipHash,
      })
      .onConflictDoUpdate({
        target: newsletterSubscriptions.email,
        set: {
          fullName: input.fullName ?? null,
          status: 'pending_verification',
          sourcePath: input.sourcePath,
          topics: input.topics,
          confirmationTokenHash: hashOpaqueToken(rawConfirmToken),
          unsubscribeTokenHash: hashOpaqueToken(rawUnsubToken),
          consentAccepted: true,
          consentIpHash: ipHash,
          unsubscribedAt: null,
          updatedAt: new Date(),
        },
      })
      .returning()

    await tx.insert(notificationOutbox).values({
      eventType: 'newsletter.confirmation_requested',
      aggregateType: 'newsletter_subscription',
      aggregateId: subscription.id,
      recipientEmail: subscription.email,
      templateKey: 'newsletter_double_opt_in',
      payload: {
        subscriptionId: subscription.id,
        email: subscription.email,
        fullName: subscription.fullName,
        sourcePath: subscription.sourcePath,
        topics: subscription.topics,
      },
      correlationId: context.correlationId ?? null,
    })

    await recordAuditEvent(
      {
        actorType: 'public',
        action: 'newsletter.subscribed',
        resourceType: 'newsletter_subscription',
        resourceId: subscription.id,
        correlationId: context.correlationId ?? null,
        rawIp: context.rawIp,
      },
      tx,
    )

    return {
      ok: true,
      id: subscription.id,
      status: subscription.status,
      confirmationToken: rawConfirmToken,
      unsubscribeToken: rawUnsubToken,
    }
  })
}

export async function confirmNewsletterSubscription(
  rawToken: string,
  options?: { db?: AppDatabase; correlationId?: string | null },
): Promise<boolean> {
  if (!rawToken) return false
  if (!options?.db) {
    await ensureAppSchemaReady()
  }
  const db = options?.db || getAppDb()
  const tokenHash = hashOpaqueToken(rawToken)

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(newsletterSubscriptions)
      .set({
        status: 'active',
        confirmedAt: new Date(),
        confirmationTokenHash: null,
        updatedAt: new Date(),
      })
      .where(eq(newsletterSubscriptions.confirmationTokenHash, tokenHash))
      .returning()

    if (!updated) return false

    await recordAuditEvent(
      {
        actorType: 'public',
        action: 'newsletter.confirmed',
        resourceType: 'newsletter_subscription',
        resourceId: updated.id,
        correlationId: options?.correlationId ?? null,
      },
      tx,
    )
    return true
  })
}

export async function unsubscribeNewsletterSubscription(
  rawToken: string,
  options?: { db?: AppDatabase; correlationId?: string | null },
): Promise<boolean> {
  if (!rawToken) return false
  if (!options?.db) {
    await ensureAppSchemaReady()
  }
  const db = options?.db || getAppDb()
  const tokenHash = hashOpaqueToken(rawToken)

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(newsletterSubscriptions)
      .set({
        status: 'unsubscribed',
        unsubscribedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(newsletterSubscriptions.unsubscribeTokenHash, tokenHash))
      .returning()

    if (!updated) return false

    await recordAuditEvent(
      {
        actorType: 'public',
        action: 'newsletter.unsubscribed',
        resourceType: 'newsletter_subscription',
        resourceId: updated.id,
        correlationId: options?.correlationId ?? null,
      },
      tx,
    )
    return true
  })
}
