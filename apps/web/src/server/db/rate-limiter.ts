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

const memoryBuckets = new Map<string, { count: number; resetAtMs: number }>()
const MAX_MEMORY_BUCKETS = 2000

/** Best-effort per-instance rate limit when no database is configured. */
export function consumeInMemoryRateLimit(options: {
  bucketKey: string
  limit: number
  windowMs: number
  nowMs?: number
}): RateLimitResult {
  const nowMs = options.nowMs ?? Date.now()
  if (memoryBuckets.size >= MAX_MEMORY_BUCKETS) {
    for (const [key, entry] of memoryBuckets) {
      if (entry.resetAtMs <= nowMs) memoryBuckets.delete(key)
    }
    if (memoryBuckets.size >= MAX_MEMORY_BUCKETS) {
      const oldestKey = memoryBuckets.keys().next().value
      if (oldestKey) memoryBuckets.delete(oldestKey)
    }
  }

  const existing = memoryBuckets.get(options.bucketKey)
  if (!existing || existing.resetAtMs <= nowMs) {
    const resetAtMs = nowMs + options.windowMs
    memoryBuckets.set(options.bucketKey, { count: 1, resetAtMs })
    return {
      allowed: true,
      limit: options.limit,
      remaining: Math.max(0, options.limit - 1),
      resetAt: new Date(resetAtMs),
      count: 1,
    }
  }

  existing.count += 1
  return {
    allowed: existing.count <= options.limit,
    limit: options.limit,
    remaining: Math.max(0, options.limit - existing.count),
    resetAt: new Date(existing.resetAtMs),
    count: existing.count,
  }
}
