import crypto from 'node:crypto'
import { desc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { recordAuditEvent } from '../db/audit'
import { getAppDb, type AppDatabase } from '../db/client'
import { checkOrReserveIdempotencyKey, saveIdempotencyResponse } from '../db/idempotency'
import { ensureAppSchemaReady } from '../db/migrate'
import { consumeRateLimit } from '../db/rate-limiter'
import {
  LEAD_PRIORITIES,
  LEAD_STATUSES,
  leads,
  leadStatusHistory,
  notificationOutbox,
  type LeadPriority,
  type LeadRecord,
  type LeadStatus,
} from '../db/schema'
import { hashIpAddress, hashRequestPayload } from '../db/security-helpers'
import { resolveLeadNotificationRouting } from '../notifications/mailer'

const RETENTION_DAYS = 730

export const LeadSubmissionSchema = z.object({
  fullName: z.string().trim().min(2).max(160),
  workEmail: z.string().trim().email().max(320),
  phone: z.string().trim().max(40).optional().nullable(),
  company: z.string().trim().max(200).optional().nullable(),
  serviceInterest: z.string().trim().max(160).optional().nullable(),
  budgetRange: z.string().trim().max(80).optional().nullable(),
  message: z.string().trim().min(10).max(5000),
  sourcePath: z.string().trim().max(512).default('/'),
  referrerUrl: z.string().trim().max(1024).optional().nullable(),
  utmSource: z.string().trim().max(120).optional().nullable(),
  utmMedium: z.string().trim().max(120).optional().nullable(),
  utmCampaign: z.string().trim().max(120).optional().nullable(),
  websiteUrl: z.string().max(500).optional().nullable(),
  consentAccepted: z.literal(true),
})

export type LeadSubmissionInput = z.infer<typeof LeadSubmissionSchema>

export type LeadSubmissionResult =
  | {
      ok: true
      replayed: boolean
      status: 200 | 201
      lead: {
        id: string
        referenceCode: string
        status: LeadStatus
        createdAt: string
      }
    }
  | {
      ok: false
      status: 409 | 429
      error: string
    }

export function generateLeadReferenceCode(): string {
  const year = new Date().getUTCFullYear()
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase()
  return `COV-${year}-${suffix}`
}

export async function submitLeadWithOutbox(
  input: LeadSubmissionInput,
  context: {
    rawIp: string
    userAgent?: string | null
    idempotencyKey?: string | null
    correlationId?: string | null
    rateLimitMax?: number
    rateLimitWindowMs?: number
    notifyEmail?: string
    db?: AppDatabase
  },
): Promise<LeadSubmissionResult> {
  if (!context.db) {
    await ensureAppSchemaReady()
  }
  const db = context.db || getAppDb()
  const ipHash = hashIpAddress(context.rawIp)

  const rateLimit = await consumeRateLimit({
    bucketKey: `lead_submit:${ipHash}`,
    limit: context.rateLimitMax ?? 5,
    windowMs: context.rateLimitWindowMs ?? 15 * 60 * 1000,
    db,
  })
  if (!rateLimit.allowed) {
    return {
      ok: false,
      status: 429,
      error: 'Too many enquiries submitted recently. Please wait before retrying.',
    }
  }

  const normalizedEmail = input.workEmail.trim().toLowerCase()
  const idempotencyKey = context.idempotencyKey?.trim() || null
  const requestHash = hashRequestPayload({
    ...input,
    workEmail: normalizedEmail,
  })
  const routing = resolveLeadNotificationRouting(input.serviceInterest)
  const recipientEmail = context.notifyEmail || routing.recipientEmail

  return db.transaction(async (tx) => {
    if (idempotencyKey) {
      const idem = await checkOrReserveIdempotencyKey(tx, {
        scope: 'lead_submit',
        idempotencyKey,
        requestHash,
      })
      if (idem.state === 'replay') {
        const replayedLead = idem.body as {
          id: string
          referenceCode: string
          status: LeadStatus
          createdAt: string
        }
        return {
          ok: true,
          replayed: true,
          status: 200,
          lead: replayedLead,
        }
      }
      if (idem.state === 'conflict' || idem.state === 'in_progress') {
        return {
          ok: false,
          status: 409,
          error: 'Idempotency key conflict or request already in progress.',
        }
      }
    }

    const now = new Date()
    const retentionExpiresAt = new Date(now.getTime() + RETENTION_DAYS * 24 * 60 * 60 * 1000)
    const referenceCode = generateLeadReferenceCode()
    const userAgentHash = context.userAgent ? hashIpAddress(context.userAgent) : null

    const [insertedLead] = await tx
      .insert(leads)
      .values({
        referenceCode,
        fullName: input.fullName,
        workEmail: normalizedEmail,
        phone: input.phone ?? null,
        company: input.company ?? null,
        serviceInterest: input.serviceInterest ?? null,
        budgetRange: input.budgetRange ?? null,
        message: input.message,
        status: 'new',
        priority: 'normal',
        sourcePath: input.sourcePath,
        referrerUrl: input.referrerUrl ?? null,
        utmSource: input.utmSource ?? null,
        utmMedium: input.utmMedium ?? null,
        utmCampaign: input.utmCampaign ?? null,
        ipHash,
        userAgentHash,
        consentAccepted: true,
        consentRecordedAt: now,
        idempotencyKey,
        retentionExpiresAt,
      })
      .returning()

    await tx.insert(leadStatusHistory).values({
      leadId: insertedLead.id,
      previousStatus: null,
      newStatus: 'new',
      note: 'Initial lead submission recorded.',
    })

    await tx.insert(notificationOutbox).values({
      eventType: 'lead.created',
      aggregateType: 'lead',
      aggregateId: insertedLead.id,
      recipientEmail,
      templateKey: 'lead_internal_alert',
      payload: {
        leadId: insertedLead.id,
        referenceCode: insertedLead.referenceCode,
        fullName: insertedLead.fullName,
        workEmail: insertedLead.workEmail,
        phone: insertedLead.phone,
        company: insertedLead.company,
        serviceInterest: insertedLead.serviceInterest,
        budgetRange: insertedLead.budgetRange,
        message: insertedLead.message,
        sourcePath: insertedLead.sourcePath,
      },
      correlationId: context.correlationId ?? null,
    })

    await recordAuditEvent(
      {
        actorType: 'public',
        action: 'lead.submitted',
        resourceType: 'lead',
        resourceId: insertedLead.id,
        correlationId: context.correlationId ?? null,
        rawIp: context.rawIp,
        metadata: {
          referenceCode: insertedLead.referenceCode,
          serviceInterest: insertedLead.serviceInterest,
        },
      },
      tx,
    )

    const summaryPayload = {
      id: insertedLead.id,
      referenceCode: insertedLead.referenceCode,
      status: insertedLead.status as LeadStatus,
      createdAt: insertedLead.createdAt.toISOString(),
    }

    if (idempotencyKey) {
      await saveIdempotencyResponse(tx, {
        scope: 'lead_submit',
        idempotencyKey,
        status: 201,
        body: summaryPayload,
      })
    }

    return {
      ok: true,
      replayed: false,
      status: 201,
      lead: summaryPayload,
    }
  })
}

export async function updateLeadStatus(options: {
  leadId: string
  newStatus: LeadStatus
  priority?: LeadPriority
  adminUserId: string
  note?: string
  correlationId?: string | null
  db?: AppDatabase
}): Promise<LeadRecord | null> {
  if (!LEAD_STATUSES.includes(options.newStatus)) {
    throw new Error(`Invalid lead status: ${options.newStatus}`)
  }
  if (options.priority && !LEAD_PRIORITIES.includes(options.priority)) {
    throw new Error(`Invalid lead priority: ${options.priority}`)
  }

  if (!options.db) {
    await ensureAppSchemaReady()
  }
  const db = options.db || getAppDb()

  return db.transaction(async (tx) => {
    const existingRows = await tx
      .select()
      .from(leads)
      .where(eq(leads.id, options.leadId))
      .limit(1)
    const current = existingRows[0]
    if (!current) return null

    const [updated] = await tx
      .update(leads)
      .set({
        status: options.newStatus,
        priority: options.priority ?? current.priority,
        updatedAt: new Date(),
      })
      .where(eq(leads.id, options.leadId))
      .returning()

    await tx.insert(leadStatusHistory).values({
      leadId: updated.id,
      previousStatus: current.status,
      newStatus: options.newStatus,
      changedByAdminId: options.adminUserId,
      note: options.note ?? null,
    })

    await recordAuditEvent(
      {
        actorType: 'admin_user',
        actorId: options.adminUserId,
        action: 'lead.status_updated',
        resourceType: 'lead',
        resourceId: updated.id,
        correlationId: options.correlationId ?? null,
        metadata: {
          previousStatus: current.status,
          newStatus: options.newStatus,
        },
      },
      tx,
    )

    return updated
  })
}

export async function listLeads(options?: {
  status?: LeadStatus
  limit?: number
  offset?: number
  db?: AppDatabase
}): Promise<LeadRecord[]> {
  if (!options?.db) {
    await ensureAppSchemaReady()
  }
  const db = options?.db || getAppDb()
  const limit = Math.max(1, Math.min(100, options?.limit ?? 25))
  const offset = Math.max(0, options?.offset ?? 0)

  if (options?.status) {
    return db
      .select()
      .from(leads)
      .where(eq(leads.status, options.status))
      .orderBy(desc(leads.createdAt))
      .limit(limit)
      .offset(offset)
  }

  return db.select().from(leads).orderBy(desc(leads.createdAt)).limit(limit).offset(offset)
}
