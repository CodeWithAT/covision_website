import { and, eq, gt } from 'drizzle-orm'
import { type AppDatabase } from './client'
import { idempotencyRecords } from './schema'

export type IdempotencyLookupResult =
  | { state: 'new' }
  | { state: 'replay'; status: number; body: Record<string, unknown> }
  | { state: 'conflict' }
  | { state: 'in_progress' }

export async function checkOrReserveIdempotencyKey(
  tx: Pick<AppDatabase, 'insert' | 'select'>,
  options: {
    scope: string
    idempotencyKey: string
    requestHash: string
    ttlMs?: number
  },
): Promise<IdempotencyLookupResult> {
  const expiresAt = new Date(Date.now() + (options.ttlMs ?? 24 * 60 * 60 * 1000))
  const inserted = await tx
    .insert(idempotencyRecords)
    .values({
      scope: options.scope,
      idempotencyKey: options.idempotencyKey,
      requestHash: options.requestHash,
      expiresAt,
    })
    .onConflictDoNothing({
      target: [idempotencyRecords.scope, idempotencyRecords.idempotencyKey],
    })
    .returning({ id: idempotencyRecords.id })

  if (inserted.length > 0) {
    return { state: 'new' }
  }

  const existing = await tx
    .select()
    .from(idempotencyRecords)
    .where(
      and(
        eq(idempotencyRecords.scope, options.scope),
        eq(idempotencyRecords.idempotencyKey, options.idempotencyKey),
        gt(idempotencyRecords.expiresAt, new Date()),
      ),
    )
    .limit(1)

  const record = existing[0]
  if (!record) {
    return { state: 'conflict' }
  }
  if (record.requestHash !== options.requestHash) {
    return { state: 'conflict' }
  }
  if (record.responseStatus && record.responseBody) {
    return {
      state: 'replay',
      status: record.responseStatus,
      body: record.responseBody,
    }
  }
  return { state: 'in_progress' }
}

export async function saveIdempotencyResponse(
  tx: Pick<AppDatabase, 'update'>,
  options: {
    scope: string
    idempotencyKey: string
    status: number
    body: Record<string, unknown>
  },
): Promise<void> {
  await tx
    .update(idempotencyRecords)
    .set({
      responseStatus: options.status,
      responseBody: options.body,
    })
    .where(
      and(
        eq(idempotencyRecords.scope, options.scope),
        eq(idempotencyRecords.idempotencyKey, options.idempotencyKey),
      ),
    )
}
