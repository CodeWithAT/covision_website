import http from 'node:http'
import os from 'node:os'
import { checkAppDbHealth, closeAppDbPool, getAppDb, type AppDatabase } from '../db/client'
import { ensureAppSchemaReady } from '../db/migrate'
import { workerHeartbeats } from '../db/schema'
import { writeStructuredLog } from '../observability/logger'
import { getMailTransport, sanitizeMailError, type MailTransport } from './mailer'
import { processNotificationOutboxBatch, type OutboxBatchSummary } from './outbox-worker'

export interface WorkerRuntimeOptions {
  workerId?: string
  pollIntervalMs?: number
  batchSize?: number
  lockTimeoutSeconds?: number
  healthPort?: number
  db?: AppDatabase
  transport?: MailTransport
  skipSignalHandlers?: boolean
  skipEnsureSchema?: boolean
}

export interface WorkerRuntimeController {
  runOnce: () => Promise<OutboxBatchSummary>
  stop: (reason?: string) => Promise<void>
  getState: () => {
    workerId: string
    running: boolean
    shuttingDown: boolean
    pollIntervalMs: number
    batchSize: number
    lockTimeoutSeconds: number
    batchesProcessed: number
    claimedTotal: number
    sentTotal: number
    retriedTotal: number
    deadLetteredTotal: number
    consecutiveErrors: number
    lastPollAt: string | null
    lastSuccessAt: string | null
    lastError: string | null
    healthPort: number | null
  }
}

function clampWorkerInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  const parsed = Number(raw)
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(max, Math.max(min, Math.floor(parsed)))
}

export async function startOutboxWorkerDaemon(
  options: WorkerRuntimeOptions = {},
): Promise<WorkerRuntimeController> {
  if (!options.db && !options.skipEnsureSchema) {
    await ensureAppSchemaReady()
  }

  const db = options.db || getAppDb()
  const transport = options.transport || getMailTransport()
  const workerId =
    options.workerId?.trim() ||
    process.env.WORKER_ID?.trim() ||
    `covision-outbox-${os.hostname()}-${process.pid}`.slice(0, 120)
  const pollIntervalMs =
    options.pollIntervalMs ?? clampWorkerInt(process.env.OUTBOX_POLL_INTERVAL_MS, 15_000, 1_000, 300_000)
  const batchSize =
    options.batchSize ?? clampWorkerInt(process.env.OUTBOX_BATCH_SIZE, 10, 1, 50)
  const lockTimeoutSeconds =
    options.lockTimeoutSeconds ??
    clampWorkerInt(process.env.OUTBOX_LOCK_TIMEOUT_SECONDS, 300, 30, 3600)
  const requestedHealthPort =
    options.healthPort !== undefined
      ? options.healthPort
      : clampWorkerInt(process.env.WORKER_HEALTH_PORT, 3002, 0, 65535)

  const state = {
    workerId,
    hostname: os.hostname().slice(0, 160),
    pid: process.pid,
    running: true,
    shuttingDown: false,
    pollIntervalMs,
    batchSize,
    lockTimeoutSeconds,
    batchesProcessed: 0,
    claimedTotal: 0,
    sentTotal: 0,
    retriedTotal: 0,
    deadLetteredTotal: 0,
    consecutiveErrors: 0,
    startedAt: new Date(),
    lastPollAt: null as Date | null,
    lastSuccessAt: null as Date | null,
    lastError: null as string | null,
  }

  let activeBatchPromise: Promise<OutboxBatchSummary> | null = null
  let pollTimer: ReturnType<typeof setTimeout> | null = null
  let healthServer: http.Server | null = null
  let actualHealthPort: number | null = null
  let stopped = false

  async function persistHeartbeat(status: 'running' | 'degraded' | 'stopped'): Promise<void> {
    try {
      const now = new Date()
      await db
        .insert(workerHeartbeats)
        .values({
          workerId: state.workerId,
          hostname: state.hostname,
          pid: state.pid,
          status,
          providerMode: transport.name,
          pollIntervalMs: state.pollIntervalMs,
          batchSize: state.batchSize,
          lastPollAt: state.lastPollAt,
          lastSuccessAt: state.lastSuccessAt,
          batchesProcessed: state.batchesProcessed,
          claimedTotal: state.claimedTotal,
          sentTotal: state.sentTotal,
          retriedTotal: state.retriedTotal,
          deadLetteredTotal: state.deadLetteredTotal,
          consecutiveErrors: state.consecutiveErrors,
          lastError: state.lastError,
          startedAt: state.startedAt,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: workerHeartbeats.workerId,
          set: {
            hostname: state.hostname,
            pid: state.pid,
            status,
            providerMode: transport.name,
            pollIntervalMs: state.pollIntervalMs,
            batchSize: state.batchSize,
            lastPollAt: state.lastPollAt,
            lastSuccessAt: state.lastSuccessAt,
            batchesProcessed: state.batchesProcessed,
            claimedTotal: state.claimedTotal,
            sentTotal: state.sentTotal,
            retriedTotal: state.retriedTotal,
            deadLetteredTotal: state.deadLetteredTotal,
            consecutiveErrors: state.consecutiveErrors,
            lastError: state.lastError,
            updatedAt: now,
          },
        })
    } catch (hbErr) {
      writeStructuredLog('warn', 'worker.heartbeat.failed', {
        workerId: state.workerId,
        error: sanitizeMailError(hbErr),
      })
    }
  }

  async function executeSinglePoll(): Promise<OutboxBatchSummary> {
    if (activeBatchPromise) {
      return activeBatchPromise
    }

    activeBatchPromise = (async () => {
      state.lastPollAt = new Date()
      try {
        const summary = await processNotificationOutboxBatch({
          limit: state.batchSize,
          lockTimeoutSeconds: state.lockTimeoutSeconds,
          transport: options.transport,
          db,
        })
        state.batchesProcessed += 1
        state.claimedTotal += summary.claimed
        state.sentTotal += summary.sent
        state.retriedTotal += summary.retried
        state.deadLetteredTotal += summary.deadLettered
        state.consecutiveErrors = 0
        state.lastSuccessAt = new Date()
        state.lastError = null
        await persistHeartbeat(state.shuttingDown ? 'stopped' : 'running')

        if (summary.claimed > 0) {
          writeStructuredLog('info', 'worker.outbox.batch_completed', {
            workerId: state.workerId,
            provider: transport.name,
            ...summary,
          })
        }
        return summary
      } catch (err) {
        state.consecutiveErrors += 1
        state.lastError = sanitizeMailError(err, [
          process.env.SMTP_PASS || '',
          process.env.ZOHO_MAIL_APP_PASSWORD || '',
        ])
        await persistHeartbeat('degraded')
        writeStructuredLog('error', 'worker.outbox.batch_failed', {
          workerId: state.workerId,
          consecutiveErrors: state.consecutiveErrors,
          error: state.lastError,
        })
        throw err
      } finally {
        activeBatchPromise = null
      }
    })()

    return activeBatchPromise
  }

  function scheduleNextPoll(): void {
    if (state.shuttingDown || stopped) return
    pollTimer = setTimeout(() => {
      void executeSinglePoll()
        .catch(() => {})
        .finally(() => {
          scheduleNextPoll()
        })
    }, state.pollIntervalMs)
    if (typeof pollTimer.unref === 'function') {
      pollTimer.unref()
    }
  }

  if (requestedHealthPort >= 0) {
    healthServer = http.createServer(async (req, res) => {
      const pathOnly = (req.url || '/').split('?')[0]
      if (pathOnly !== '/healthz' && pathOnly !== '/readyz') {
        res.writeHead(404, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ ok: false, error: 'Not found' }))
        return
      }

      const dbHealthy = options.db ? true : await checkAppDbHealth().catch(() => false)
      const isHealthy = dbHealthy && !state.shuttingDown && state.consecutiveErrors < 5
      res.writeHead(isHealthy ? 200 : 503, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      })
      res.end(
        JSON.stringify({
          ok: isHealthy,
          status: state.shuttingDown
            ? 'shutting_down'
            : isHealthy
              ? 'healthy'
              : 'degraded',
          workerId: state.workerId,
          provider: transport.name,
          dbHealthy,
          pollIntervalMs: state.pollIntervalMs,
          batchSize: state.batchSize,
          lockTimeoutSeconds: state.lockTimeoutSeconds,
          batchesProcessed: state.batchesProcessed,
          claimedTotal: state.claimedTotal,
          sentTotal: state.sentTotal,
          retriedTotal: state.retriedTotal,
          deadLetteredTotal: state.deadLetteredTotal,
          consecutiveErrors: state.consecutiveErrors,
          lastPollAt: state.lastPollAt?.toISOString() ?? null,
          lastSuccessAt: state.lastSuccessAt?.toISOString() ?? null,
        }),
      )
    })

    await new Promise<void>((resolve, reject) => {
      healthServer?.once('error', reject)
      healthServer?.listen(requestedHealthPort, '0.0.0.0', () => {
        const addr = healthServer?.address()
        actualHealthPort = typeof addr === 'object' && addr ? addr.port : requestedHealthPort
        resolve()
      })
    })
  }

  await persistHeartbeat('running')
  writeStructuredLog('info', 'worker.started', {
    workerId: state.workerId,
    provider: transport.name,
    pollIntervalMs: state.pollIntervalMs,
    batchSize: state.batchSize,
    lockTimeoutSeconds: state.lockTimeoutSeconds,
    healthPort: actualHealthPort,
  })

  // Run initial recovery/catch-up poll immediately on startup, then schedule periodic interval
  await executeSinglePoll().catch(() => {})
  scheduleNextPoll()

  const stop = async (reason = 'manual'): Promise<void> => {
    if (stopped) return
    stopped = true
    state.shuttingDown = true
    state.running = false
    if (pollTimer) {
      clearTimeout(pollTimer)
      pollTimer = null
    }
    writeStructuredLog('info', 'worker.shutdown.start', {
      workerId: state.workerId,
      reason,
    })

    if (activeBatchPromise) {
      await Promise.race([
        activeBatchPromise.catch(() => {}),
        new Promise((r) => setTimeout(r, 10_000)),
      ])
    }

    await persistHeartbeat('stopped')
    transport.close?.()

    if (healthServer) {
      await new Promise<void>((resolve) => {
        healthServer?.close(() => resolve())
      })
      healthServer = null
    }

    if (!options.db) {
      await closeAppDbPool().catch(() => {})
    }

    writeStructuredLog('info', 'worker.shutdown.complete', {
      workerId: state.workerId,
      reason,
    })
  }

  if (!options.skipSignalHandlers && typeof process !== 'undefined' && typeof process.once === 'function') {
    process.once('SIGTERM', () => {
      void stop('SIGTERM').finally(() => process.exit(0))
    })
    process.once('SIGINT', () => {
      void stop('SIGINT').finally(() => process.exit(0))
    })
  }

  return {
    runOnce: executeSinglePoll,
    stop,
    getState: () => ({
      workerId: state.workerId,
      running: state.running,
      shuttingDown: state.shuttingDown,
      pollIntervalMs: state.pollIntervalMs,
      batchSize: state.batchSize,
      lockTimeoutSeconds: state.lockTimeoutSeconds,
      batchesProcessed: state.batchesProcessed,
      claimedTotal: state.claimedTotal,
      sentTotal: state.sentTotal,
      retriedTotal: state.retriedTotal,
      deadLetteredTotal: state.deadLetteredTotal,
      consecutiveErrors: state.consecutiveErrors,
      lastPollAt: state.lastPollAt ? state.lastPollAt.toISOString() : null,
      lastSuccessAt: state.lastSuccessAt ? state.lastSuccessAt.toISOString() : null,
      lastError: state.lastError,
      healthPort: actualHealthPort,
    }),
  }
}
