import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { Pool } from 'pg'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const webRoot = path.resolve(__dirname, '..')
const migrationsDir = path.join(webRoot, 'drizzle')
const connectionString =
  process.env.DATABASE_URL ||
  process.env.APP_DATABASE_URL

if (!connectionString) {
  throw new Error('Set DATABASE_URL or APP_DATABASE_URL before running db-cli.mjs')
}

const action = process.argv[2] || 'up'
const pool = new Pool({ connectionString, max: 2 })

try {
  if (action === 'up') {
    const db = drizzle(pool)
    await migrate(db, { migrationsFolder: migrationsDir })
    await pool.query('DROP TABLE IF EXISTS "poc_audit_logs"')
    const res = await pool.query(
      'SELECT COUNT(*)::int AS count FROM "drizzle"."__drizzle_migrations"',
    )
    console.log(`Migrations up complete. Applied=${res.rows[0]?.count ?? 0}`)
  } else if (action === 'down') {
    const journal = JSON.parse(
      fs.readFileSync(path.join(migrationsDir, 'meta', '_journal.json'), 'utf8'),
    )
    const latest = await pool
      .query(
        'SELECT id, created_at FROM "drizzle"."__drizzle_migrations" ORDER BY created_at DESC, id DESC LIMIT 1',
      )
      .catch(() => ({ rows: [] }))

    if (latest.rows.length === 0) {
      console.log('No applied migrations to roll back.')
      process.exit(0)
    }

    const row = latest.rows[0]
    const entry =
      journal.entries.find((e) => String(e.when) === String(row.created_at)) ||
      journal.entries.at(-1)
    const downPath = path.join(migrationsDir, 'down', `${entry.tag}.down.sql`)
    if (!fs.existsSync(downPath)) {
      throw new Error(`Missing down migration script: ${downPath}`)
    }

    const downSql = fs.readFileSync(downPath, 'utf8')
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query(downSql)
      await client.query('DELETE FROM "drizzle"."__drizzle_migrations" WHERE id = $1', [row.id])
      await client.query('COMMIT')
      console.log(`Rolled back migration: ${entry.tag}`)
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  } else {
    console.error(`Unknown action "${action}". Use "up" or "down".`)
    process.exitCode = 1
  }
} finally {
  await pool.end()
}
