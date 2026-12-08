import { lt, sql } from 'drizzle-orm'
import { getAppDb, type AppDatabase } from './client'
import { ensureAppSchemaReady } from './migrate'
import { rateLimitBuckets } from './schema'

export interface RateLimitResult {
  allowed: boolean
  limit: number
  remaining: number
  resetAt: Date
  count: number
}

export async function consumeRateLimit(options: {
  bucketKey: string
  limit: number
  windowMs: number
  nowMs?: number
  db?: AppDatabase
}): Promise<RateLimitResult> {
  if (!options.db) {
    await ensureAppSchemaReady()
  }
  const db = options.db || getAppDb()
  const nowMs = options.nowMs ?? Date.now()
  const windowStartMs = Math.floor(nowMs / options.windowMs) * options.windowMs
  const windowEndMs = windowStartMs + options.windowMs
  const windowStart = new Date(windowStartMs)
  const windowEnd = new Date(windowEndMs)

  // Opportunistic prune of expired rate-limit buckets
  await db.delete(rateLimitBuckets).where(lt(rateLimitBuckets.windowEnd, new Date(nowMs - options.windowMs)))

  const rows = await db
    .insert(rateLimitBuckets)
    .values({
      bucketKey: options.bucketKey,
      windowStart,
      windowEnd,
      requestCount: 1,
      updatedAt: new Date(nowMs),
    })
    .onConflictDoUpdate({
      target: [rateLimitBuckets.bucketKey, rateLimitBuckets.windowStart],
      set: {
        requestCount: sql`${rateLimitBuckets.requestCount} + 1`,
        updatedAt: new Date(nowMs),
      },
    })
    .returning({ requestCount: rateLimitBuckets.requestCount })

  const count = rows[0]?.requestCount ?? 1
  const remaining = Math.max(0, options.limit - count)
  return {
    allowed: count <= options.limit,
    limit: options.limit,
    remaining,
    resetAt: windowEnd,
    count,
  }
}
