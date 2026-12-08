export * from './db/schema'
export { checkAppDbHealth, closeAppDbPool, getAppDb, getAppPool, getDatabaseUrl } from './db/client'
export type { AppDatabase } from './db/client'
export { ensureAppSchemaReady, migrateUp, rollbackLastMigration } from './db/migrate'
export { recordAuditEvent } from './db/audit'
export { ensurePostgresPreviewStore, PostgresPreviewReplayStore } from './db/preview-store'
export { consumeRateLimit } from './db/rate-limiter'
export { checkOrReserveIdempotencyKey, saveIdempotencyResponse } from './db/idempotency'
export {
  generateOpaqueToken,
  hashIpAddress,
  hashOpaqueToken,
  hashPassword,
  hashRequestPayload,
  verifyPassword,
} from './db/security-helpers'
