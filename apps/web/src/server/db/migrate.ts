import fs from 'node:fs'
import path from 'node:path'
import { sql } from 'drizzle-orm'
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { Pool } from 'pg'
import * as schema from './schema'
import { getAppDb, getDatabaseUrl } from './client'

let schemaReadyPromise: Promise<void> | null = null

export function resolveMigrationsDir(customDir?: string): string {
  if (customDir) return path.resolve(customDir)
  const candidates = [
    path.resolve(process.cwd(), 'drizzle'),
    path.resolve(process.cwd(), 'apps/web/drizzle'),
  ]
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'meta/_journal.json'))) {
      return dir
    }
  }
  return candidates[0]
}

export async function migrateUp(options?: {
  db?: NodePgDatabase<typeof schema>
  connectionString?: string
  migrationsDir?: string
}): Promise<{ migrationsDir: string; appliedCount: number }> {
  const migrationsDir = resolveMigrationsDir(options?.migrationsDir)
  const externalPool = options?.connectionString
    ? new Pool({ connectionString: options.connectionString, max: 4 })
    : null
  try {
    const db = externalPool ? drizzle(externalPool, { schema }) : options?.db || getAppDb()
    await migrate(db, { migrationsFolder: migrationsDir })

    // Retire Phase 2 bootstrap table if present in earlier environments
    await db.execute(sql`DROP TABLE IF EXISTS "poc_audit_logs"`)

    const res = await db.execute<{ count: string }>(
      sql`SELECT COUNT(*)::text AS count FROM "drizzle"."__drizzle_migrations"`,
    )
    return {
      migrationsDir,
      appliedCount: Number(res.rows[0]?.count ?? 0),
    }
  } finally {
    if (externalPool) {
      await externalPool.end()
    }
  }
}

export async function rollbackLastMigration(options?: {
  connectionString?: string
  migrationsDir?: string
}): Promise<{ rolledBackTag: string | null }> {
  const migrationsDir = resolveMigrationsDir(options?.migrationsDir)
  const journalPath = path.join(migrationsDir, 'meta', '_journal.json')
  const journal = JSON.parse(fs.readFileSync(journalPath, 'utf8')) as {
    entries: Array<{ idx: number; tag: string; when: number }>
  }

  const pool = new Pool({
    connectionString: options?.connectionString || getDatabaseUrl(),
    max: 2,
  })
  try {
    const existing = await pool
      .query<{ id: number; hash: string; created_at: string }>(
        `SELECT id, hash, created_at FROM "drizzle"."__drizzle_migrations" ORDER BY created_at DESC, id DESC LIMIT 1`,
      )
      .catch(() => ({ rows: [] as Array<{ id: number; hash: string; created_at: string }> }))

    if (existing.rows.length === 0) {
      return { rolledBackTag: null }
    }

    const row = existing.rows[0]
    const entry = journal.entries.find((e) => String(e.when) === String(row.created_at)) ||
      journal.entries.at(-1)
    if (!entry) {
      throw new Error('Could not resolve journal tag for latest applied migration')
    }

    const downFile = path.join(migrationsDir, 'down', `${entry.tag}.down.sql`)
    if (!fs.existsSync(downFile)) {
      throw new Error(`Reversible down migration missing: ${downFile}`)
    }

    const downSql = fs.readFileSync(downFile, 'utf8')
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query(downSql)
      await client.query(`DELETE FROM "drizzle"."__drizzle_migrations" WHERE id = $1`, [row.id])
      await client.query('COMMIT')
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }

    return { rolledBackTag: entry.tag }
  } finally {
    await pool.end()
  }
}

export async function ensureAppSchemaReady(): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = migrateUp()
      .then(() => undefined)
      .catch((error) => {
        schemaReadyPromise = null
        throw error
      })
  }
  await schemaReadyPromise
}
