import { sql } from 'drizzle-orm'
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { ensureAppSchemaReady } from './migrate'
import * as schema from './schema'

export type AppDatabase = NodePgDatabase<typeof schema>

let poolSingleton: Pool | null = null
let dbSingleton: AppDatabase | null = null

export function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL || process.env.APP_DATABASE_URL
  if (!url) {
    throw new Error('DATABASE_URL or APP_DATABASE_URL environment variable is not configured for covision_app')
  }
  return url
}

export function getAppPool(connectionString = getDatabaseUrl()): Pool {
  if (!poolSingleton) {
    poolSingleton = new Pool({
      connectionString,
      max: Number(process.env.PG_POOL_MAX || 20),
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 5_000,
    })
  }
  return poolSingleton
}

export function getAppDb(connectionString?: string): AppDatabase {
  if (!dbSingleton || connectionString) {
    const pool = getAppPool(connectionString)
    dbSingleton = drizzle(pool, { schema })
  }
  return dbSingleton
}

export async function checkAppDbHealth(): Promise<boolean> {
  await ensureAppSchemaReady()
  const db = getAppDb()
  await db.execute(sql`SELECT 1`)
  return true
}

export async function closeAppDbPool(): Promise<void> {
  if (poolSingleton) {
    const closing = poolSingleton
    poolSingleton = null
    dbSingleton = null
    await closing.end()
  }
}
