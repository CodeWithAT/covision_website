import { Pool } from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const webRoot = path.resolve(__dirname, '..')
const migrationsDir = path.join(webRoot, 'drizzle')

const baseConnection = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL || process.env.APP_DATABASE_URL
if (!baseConnection) {
  console.error('Set TEST_DATABASE_URL, DATABASE_URL, or APP_DATABASE_URL to run db:verify-recovery.')
  process.exit(1)
}

const DRILL_DB = 'covision_recovery_drill_tmp'
const EXPECTED_TABLES = [
  'admin_sessions',
  'admin_users',
  'analytics_events',
  'audit_logs',
  'idempotency_records',
  'lead_notes',
  'lead_status_history',
  'leads',
  'newsletter_subscriptions',
  'notification_logs',
  'notification_outbox',
  'rate_limit_buckets',
  'worker_heartbeats',
]

const adminUrl = new URL(baseConnection)
const adminPool = new Pool({ connectionString: adminUrl.toString(), max: 2 })

try {
  await adminPool.query(`DROP DATABASE IF EXISTS "${DRILL_DB}" WITH (FORCE)`)
  await adminPool.query(`CREATE DATABASE "${DRILL_DB}"`)
  adminUrl.pathname = `/${DRILL_DB}`

  const drillPool = new Pool({ connectionString: adminUrl.toString(), max: 2 })
  try {
    const db = drizzle(drillPool)
    await migrate(db, { migrationsFolder: migrationsDir })
    const res = await drillPool.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name",
    )
    const present = new Set(res.rows.map((r) => r.table_name))
    const missing = EXPECTED_TABLES.filter((t) => !present.has(t))
    if (missing.length > 0) {
      throw new Error(`Missing expected recovery tables: ${missing.join(', ')}`)
    }
    console.log(JSON.stringify({ ok: true, database: DRILL_DB, verifiedTables: EXPECTED_TABLES.length }))
  } finally {
    await drillPool.end()
  }
} finally {
  await adminPool.query(`DROP DATABASE IF EXISTS "${DRILL_DB}" WITH (FORCE)`).catch(() => {})
  await adminPool.end()
}
