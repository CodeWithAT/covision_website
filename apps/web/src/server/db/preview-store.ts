import { and, eq, gt, lt } from 'drizzle-orm'
import { getAppDb, type AppDatabase } from './client'
import { ensureAppSchemaReady } from './migrate'
import { idempotencyRecords } from './schema'
import {
  setPreviewReplayStore,
  type PreviewReplayStore,
  type PreviewSessionRecord,
} from '../preview/preview-auth'

const SCOPE_PREVIEW_JTI = 'preview_jti'
const SCOPE_PREVIEW_SESSION = 'preview_session'

export class PostgresPreviewReplayStore implements PreviewReplayStore {
  private readonly customGetDb?: () => AppDatabase

  constructor(getDb?: () => AppDatabase) {
    this.customGetDb = getDb
  }

  private async resolveDb(): Promise<AppDatabase> {
    if (this.customGetDb) {
      return this.customGetDb()
    }
    await ensureAppSchemaReady()
    return getAppDb()
  }

  async consumeJti(jti: string, expiresAtMs: number): Promise<boolean> {
    const db = await this.resolveDb()
    const now = new Date()

    // Opportunistic cleanup of expired replay entries
    await db
      .delete(idempotencyRecords)
      .where(and(eq(idempotencyRecords.scope, SCOPE_PREVIEW_JTI), lt(idempotencyRecords.expiresAt, now)))

    const inserted = await db
      .insert(idempotencyRecords)
      .values({
        scope: SCOPE_PREVIEW_JTI,
        idempotencyKey: jti,
        requestHash: jti,
        responseStatus: 200,
        expiresAt: new Date(expiresAtMs),
      })
      .onConflictDoNothing({
        target: [idempotencyRecords.scope, idempotencyRecords.idempotencyKey],
      })
      .returning({ id: idempotencyRecords.id })

    return inserted.length > 0
  }

  async saveSession(record: PreviewSessionRecord): Promise<void> {
    const db = await this.resolveDb()
    const expiresAt = new Date(record.expiresAt)

    await db
      .insert(idempotencyRecords)
      .values({
        scope: SCOPE_PREVIEW_SESSION,
        idempotencyKey: record.sidHash,
        requestHash: record.userId,
        responseStatus: 200,
        responseBody: { ...record },
        expiresAt,
      })
      .onConflictDoUpdate({
        target: [idempotencyRecords.scope, idempotencyRecords.idempotencyKey],
        set: {
          requestHash: record.userId,
          responseBody: { ...record },
          expiresAt,
        },
      })
  }

  async getSession(sidHash: string): Promise<PreviewSessionRecord | null> {
    const db = await this.resolveDb()
    const now = new Date()

    const rows = await db
      .select({ responseBody: idempotencyRecords.responseBody })
      .from(idempotencyRecords)
      .where(
        and(
          eq(idempotencyRecords.scope, SCOPE_PREVIEW_SESSION),
          eq(idempotencyRecords.idempotencyKey, sidHash),
          gt(idempotencyRecords.expiresAt, now),
        ),
      )
      .limit(1)

    const raw = rows[0]?.responseBody as unknown as Partial<PreviewSessionRecord> | null | undefined
    if (!raw || typeof raw.sidHash !== 'string' || typeof raw.userId !== 'string') {
      return null
    }
    return raw as PreviewSessionRecord
  }

  async deleteSession(sidHash: string): Promise<void> {
    const db = await this.resolveDb()
    await db
      .delete(idempotencyRecords)
      .where(
        and(
          eq(idempotencyRecords.scope, SCOPE_PREVIEW_SESSION),
          eq(idempotencyRecords.idempotencyKey, sidHash),
        ),
      )
  }
}

let pgPreviewStoreBound = false

export async function ensurePostgresPreviewStore(): Promise<void> {
  if (!process.env.DATABASE_URL && !process.env.APP_DATABASE_URL) {
    return
  }
  await ensureAppSchemaReady()
  if (!pgPreviewStoreBound) {
    setPreviewReplayStore(new PostgresPreviewReplayStore())
    pgPreviewStoreBound = true
  }
}
