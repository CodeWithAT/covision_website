import { getAppDb, type AppDatabase } from './client'
import { ensureAppSchemaReady } from './migrate'
import { auditLogs } from './schema'
import { hashIpAddress } from './security-helpers'

export interface AuditEventInput {
  actorType: 'public' | 'admin_user' | 'cms_webhook' | 'system'
  actorId?: string | null
  action: string
  resourceType: string
  resourceId?: string | null
  correlationId?: string | null
  rawIp?: string | null
  metadata?: Record<string, unknown>
}

export async function recordAuditEvent(
  event: AuditEventInput,
  dbOrTx?: Pick<AppDatabase, 'insert'>,
): Promise<void> {
  if (!dbOrTx) {
    await ensureAppSchemaReady()
  }
  const writer = dbOrTx || getAppDb()
  await writer.insert(auditLogs).values({
    actorType: event.actorType,
    actorId: event.actorId ?? null,
    action: event.action,
    resourceType: event.resourceType,
    resourceId: event.resourceId ?? null,
    correlationId: event.correlationId ?? null,
    ipHash: event.rawIp ? hashIpAddress(event.rawIp) : null,
    metadata: event.metadata ?? {},
  })
}
