interface CacheEntry<V> {
  value: V
  expiresAt: number
}

export interface BoundedCacheMetrics {
  entries: number
  maxEntries: number
  ttlMs: number
  hits: number
  misses: number
  expirations: number
  evictions: number
  invalidations: number
  lastInvalidatedAt: string | null
}

/**
 * Bounded LRU + TTL cache backed by insertion-ordered Map semantics.
 * Prevents unbounded heap growth and automatically evicts expired or least-recently-used keys.
 */
export class BoundedTtlLruCache<V> {
  private readonly store = new Map<string, CacheEntry<V>>()
  private readonly maxEntries: number
  private readonly ttlMs: number
  private hits = 0
  private misses = 0
  private expirations = 0
  private evictions = 0
  private invalidations = 0
  private lastInvalidatedAt: string | null = null

  constructor(options?: { maxEntries?: number; ttlMs?: number }) {
    this.maxEntries = Math.max(1, options?.maxEntries ?? 250)
    this.ttlMs = Math.max(100, options?.ttlMs ?? 60_000)
  }

  get(key: string, now = Date.now()): { hit: true; value: V } | { hit: false } {
    const existing = this.store.get(key)
    if (!existing) {
      this.misses += 1
      return { hit: false }
    }

    if (existing.expiresAt <= now) {
      this.store.delete(key)
      this.expirations += 1
      this.misses += 1
      return { hit: false }
    }

    // Refresh recency for true LRU eviction ordering.
    this.store.delete(key)
    this.store.set(key, existing)
    this.hits += 1
    return { hit: true, value: existing.value }
  }

  set(key: string, value: V, customTtlMs?: number, now = Date.now()): void {
    const effectiveTtl = Math.max(100, customTtlMs ?? this.ttlMs)
    if (this.store.has(key)) {
      this.store.delete(key)
    } else if (this.store.size >= this.maxEntries) {
      this.purgeExpired(now)
      if (this.store.size >= this.maxEntries) {
        const oldestKey = this.store.keys().next().value
        if (oldestKey !== undefined) {
          this.store.delete(oldestKey)
          this.evictions += 1
        }
      }
    }

    this.store.set(key, {
      value,
      expiresAt: now + effectiveTtl,
    })
  }

  delete(key: string): boolean {
    const deleted = this.store.delete(key)
    if (deleted) {
      this.invalidations += 1
      this.lastInvalidatedAt = new Date().toISOString()
    }
    return deleted
  }

  deleteByPrefix(prefix: string): number {
    let count = 0
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key)
        count += 1
      }
    }
    if (count > 0) {
      this.invalidations += count
      this.lastInvalidatedAt = new Date().toISOString()
    }
    return count
  }

  clear(): void {
    this.store.clear()
    this.invalidations += 1
    this.lastInvalidatedAt = new Date().toISOString()
  }

  private purgeExpired(now: number): void {
    for (const [key, entry] of this.store.entries()) {
      if (entry.expiresAt <= now) {
        this.store.delete(key)
        this.expirations += 1
      }
    }
  }

  getMetrics(): BoundedCacheMetrics {
    return {
      entries: this.store.size,
      maxEntries: this.maxEntries,
      ttlMs: this.ttlMs,
      hits: this.hits,
      misses: this.misses,
      expirations: this.expirations,
      evictions: this.evictions,
      invalidations: this.invalidations,
      lastInvalidatedAt: this.lastInvalidatedAt,
    }
  }
}
