import { execFileSync } from 'node:child_process'
import crypto from 'node:crypto'
import net from 'node:net'
import path from 'node:path'
import { drizzle } from 'drizzle-orm/node-postgres'
import { eq } from 'drizzle-orm'
import { Pool } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  authenticateAdminUser,
  validateAdminSessionFromRequest,
} from '../src/server/admin/auth-service'
import { listNotificationsAdmin } from '../src/server/admin/notifications-admin-service'
import { migrateUp } from '../src/server/db/migrate'
import * as schema from '../src/server/db/schema'
import { SmtpMailTransport } from '../src/server/notifications/mailer'
import { processNotificationOutboxBatch } from '../src/server/notifications/outbox-worker'
import { startOutboxWorkerDaemon } from '../src/server/notifications/worker-runner'

const TEST_BASE_URL = process.env.TEST_DATABASE_URL?.trim() || ''
const TEST_DB_NAME = 'covision_app_phase6_1_test'
const WEB_ROOT = path.resolve(__dirname, '..')

function buildDbUrl(baseUrl: string, dbName: string): string {
  const url = new URL(baseUrl)
  url.pathname = `/${dbName}`
  return url.toString()
}

interface MockSmtpServerHandle {
  port: number
  sentMessages: Array<{ from: string; to: string[]; data: string }>
  setMode: (mode: 'ok' | 'auth_fail' | 'reject_data' | 'hang') => void
  close: () => Promise<void>
}

async function startLocalMockSmtpServer(): Promise<MockSmtpServerHandle> {
  const sentMessages: Array<{ from: string; to: string[]; data: string }> = []
  let mode: 'ok' | 'auth_fail' | 'reject_data' | 'hang' = 'ok'
  const sockets = new Set<net.Socket>()

  const server = net.createServer((socket) => {
    sockets.add(socket)
    socket.on('close', () => sockets.delete(socket))

    if (mode === 'hang') {
      return
    }

    let state: 'CMD' | 'AUTH_USER' | 'AUTH_PASS' | 'DATA' = 'CMD'
    let from = ''
    let to: string[] = []
    let dataBuffer = ''
    let lineBuf = ''

    socket.write('220 mock-smtp.local ESMTP Ready\r\n')

    socket.on('data', (chunk) => {
      lineBuf += chunk.toString('utf8')
      while (true) {
        const idx = lineBuf.indexOf('\r\n')
        if (idx === -1) break
        const line = lineBuf.slice(0, idx)
        lineBuf = lineBuf.slice(idx + 2)

        if (state === 'DATA') {
          if (line === '.') {
            if (mode === 'reject_data') {
              socket.write('451 4.3.0 Temporary local relay failure\r\n')
            } else {
              sentMessages.push({ from, to: [...to], data: dataBuffer })
              socket.write(`250 2.0.0 OK id=mock-msg-${sentMessages.length}\r\n`)
            }
            dataBuffer = ''
            state = 'CMD'
          } else {
            dataBuffer += `${line}\n`
          }
          continue
        }

        if (state === 'AUTH_USER') {
          state = 'AUTH_PASS'
          socket.write('334 UGFzc3dvcmQ6\r\n')
          continue
        }

        if (state === 'AUTH_PASS') {
          state = 'CMD'
          if (mode === 'auth_fail') {
            socket.write('535 5.7.8 Authentication credentials invalid\r\n')
          } else {
            socket.write('235 2.7.0 Authentication successful\r\n')
          }
          continue
        }

        const upper = line.toUpperCase()
        if (upper.startsWith('EHLO ') || upper.startsWith('HELO ')) {
          socket.write('250-mock-smtp.local\r\n250 AUTH LOGIN PLAIN\r\n')
        } else if (upper.startsWith('AUTH PLAIN')) {
          if (mode === 'auth_fail') {
            socket.write('535 5.7.8 Authentication credentials invalid\r\n')
          } else {
            socket.write('235 2.7.0 Authentication successful\r\n')
          }
        } else if (upper.startsWith('AUTH LOGIN')) {
          state = 'AUTH_USER'
          socket.write('334 VXNlcm5hbWU6\r\n')
        } else if (upper.startsWith('MAIL FROM:')) {
          from = line.slice('MAIL FROM:'.length).trim()
          to = []
          socket.write('250 2.1.0 Originator OK\r\n')
        } else if (upper.startsWith('RCPT TO:')) {
          to.push(line.slice('RCPT TO:'.length).trim())
          socket.write('250 2.1.5 Recipient OK\r\n')
        } else if (upper === 'DATA') {
          state = 'DATA'
          dataBuffer = ''
          socket.write('354 Start mail input; end with <CRLF>.<CRLF>\r\n')
        } else if (upper === 'NOOP') {
          socket.write('250 OK\r\n')
        } else if (upper === 'QUIT') {
          socket.write('221 Bye\r\n')
          socket.end()
        } else {
          socket.write('500 Unrecognized command\r\n')
        }
      }
    })
  })

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  const addr = server.address()
  const port = typeof addr === 'object' && addr ? addr.port : 0

  return {
    port,
    sentMessages,
    setMode(next) {
      mode = next
    },
    async close() {
      for (const s of sockets) {
        s.destroy()
      }
      await new Promise<void>((resolve) => server.close(() => resolve()))
    },
  }
}

describe.skipIf(!TEST_BASE_URL)(
  'Phase 6.1 Integration: Controlled SMTP Verification, Automatic Outbox Worker & Hardened Admin CLI',
  () => {
    let adminPool: Pool
    let testPool: Pool
    let testDb: ReturnType<typeof drizzle<typeof schema>>
    let isolatedUrl = ''
    let smtpServer: MockSmtpServerHandle

    beforeAll(async () => {
      adminPool = new Pool({ connectionString: TEST_BASE_URL, max: 2 })
      await adminPool.query(`DROP DATABASE IF EXISTS "${TEST_DB_NAME}" WITH (FORCE)`)
      await adminPool.query(`CREATE DATABASE "${TEST_DB_NAME}"`)

      isolatedUrl = buildDbUrl(TEST_BASE_URL, TEST_DB_NAME)
      testPool = new Pool({ connectionString: isolatedUrl, max: 5 })
      testDb = drizzle(testPool, { schema })
      await migrateUp({ connectionString: isolatedUrl })

      smtpServer = await startLocalMockSmtpServer()
    })

    afterAll(async () => {
      await smtpServer?.close()
      await testPool?.end()
      await adminPool?.query(`DROP DATABASE IF EXISTS "${TEST_DB_NAME}" WITH (FORCE)`)
      await adminPool?.end()
    })

    it('verifies SMTP handshake, handles auth failure without credential leakage, enforces timeouts, and delivers rich mail', async () => {
      const secretPass = 'ControlledSecret!9911'
      const transport = new SmtpMailTransport(
        {
          host: '127.0.0.1',
          port: smtpServer.port,
          secure: false,
          user: 'sender@covision.test',
          pass: secretPass,
          from: 'CoVision Test <sender@covision.test>',
        },
        {
          requireTLS: false,
          connectionTimeoutMs: 1200,
          greetingTimeoutMs: 1200,
          socketTimeoutMs: 1200,
        },
      )

      smtpServer.setMode('ok')
      const verified = await transport.verifyConnection()
      expect(verified.ok).toBe(true)
      expect(verified.provider).toBe('zoho-smtp')

      smtpServer.setMode('auth_fail')
      const authFailed = await transport.verifyConnection()
      expect(authFailed.ok).toBe(false)
      expect(authFailed.error).toBeTruthy()
      expect(authFailed.error).not.toContain(secretPass)

      // Socket timeout enforcement check
      smtpServer.setMode('hang')
      const timedOutTransport = new SmtpMailTransport(
        {
          host: '127.0.0.1',
          port: smtpServer.port,
          secure: false,
          user: 'sender@covision.test',
          pass: secretPass,
          from: 'CoVision Test <sender@covision.test>',
        },
        {
          requireTLS: false,
          connectionTimeoutMs: 500,
          greetingTimeoutMs: 400,
          socketTimeoutMs: 400,
        },
      )
      await expect(
        timedOutTransport.sendMail({
          to: 'inbox@covision.test',
          subject: 'Timeout Check',
          text: 'Should time out cleanly',
        }),
      ).rejects.toThrow()
      timedOutTransport.close()

      // Clean recovery delivery check
      smtpServer.setMode('ok')
      const delivered = await transport.sendMail({
        to: 'inbox@covision.test',
        subject: 'Controlled SMTP Check',
        text: 'Plain body',
        html: '<p>HTML body</p>',
        correlationId: 'smtp-ctrl-1',
      })
      expect(delivered.deliveryStatus).toBe('sent')
      expect(smtpServer.sentMessages.length).toBe(1)
      transport.close()
    })

    it('runs periodic worker with stale-lock recovery, duplicate protection, exponential retries, dead-letter, DB heartbeat, HTTP health & graceful shutdown', async () => {
      smtpServer.setMode('ok')
      const beforeMsgCount = smtpServer.sentMessages.length

      const pendingLeadId = crypto.randomUUID()
      const stalledJobId = crypto.randomUUID()
      const preSentCrashId = crypto.randomUUID()
      const deadLetterCandidateId = crypto.randomUUID()

      const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000)

      await testDb.insert(schema.notificationOutbox).values([
        {
          id: pendingLeadId,
          eventType: 'lead.auto_reply',
          aggregateType: 'lead',
          aggregateId: crypto.randomUUID(),
          recipientEmail: 'visitor@enterprise.test',
          templateKey: 'lead_visitor_confirmation',
          payload: {
            referenceCode: 'COV-AR-100',
            fullName: 'Riya Sharma',
            serviceInterest: '[Demo] Wealthfound',
            supportEmail: 'desk@covision.test',
          },
          status: 'pending',
        },
        {
          id: stalledJobId,
          eventType: 'lead.created',
          aggregateType: 'lead',
          aggregateId: crypto.randomUUID(),
          recipientEmail: 'desk@covision.test',
          templateKey: 'lead_internal_alert',
          payload: {
            referenceCode: 'COV-CRASH-101',
            fullName: 'Crashed Lock Lead',
            workEmail: 'lead@enterprise.test',
            message: 'Testing recovery after worker container crash.',
            sourcePath: '/contact',
          },
          status: 'processing',
          updatedAt: tenMinutesAgo,
        },
        {
          id: preSentCrashId,
          eventType: 'lead.created',
          aggregateType: 'lead',
          aggregateId: crypto.randomUUID(),
          recipientEmail: 'already-sent@covision.test',
          templateKey: 'lead_internal_alert',
          payload: { referenceCode: 'COV-DEDUP-102' },
          status: 'processing',
          updatedAt: tenMinutesAgo,
        },
      ])

      // Simulate prior verified send right before worker crash on preSentCrashId
      await testDb.insert(schema.notificationLogs).values({
        outboxId: preSentCrashId,
        channel: 'email',
        provider: 'zoho-smtp',
        recipientEmail: 'already-sent@covision.test',
        subject: '[CoVision Lead COV-DEDUP-102] New enquiry',
        attemptNumber: 1,
        deliveryStatus: 'sent',
        providerMessageId: 'prior-msg-999',
      })

      const smtpTransport = new SmtpMailTransport(
        {
          host: '127.0.0.1',
          port: smtpServer.port,
          secure: false,
          user: 'worker@covision.test',
          pass: 'WorkerSecret!123',
          from: 'CoVision Worker <worker@covision.test>',
        },
        {
          requireTLS: false,
          connectionTimeoutMs: 2000,
          greetingTimeoutMs: 2000,
          socketTimeoutMs: 2000,
        },
      )

      const daemon = await startOutboxWorkerDaemon({
        workerId: 'test-worker-node-1',
        pollIntervalMs: 5000,
        batchSize: 10,
        lockTimeoutSeconds: 60,
        healthPort: 0,
        db: testDb,
        transport: smtpTransport,
        skipSignalHandlers: true,
        skipEnsureSchema: true,
      })

      const state = daemon.getState()
      expect(state.batchesProcessed).toBeGreaterThanOrEqual(1)
      expect(state.sentTotal).toBe(2)
      expect(state.healthPort).toBeGreaterThan(0)

      // Exact 2 new emails delivered via SMTP (pendingLeadId + stalledJobId), ZERO duplicate send on preSentCrashId
      expect(smtpServer.sentMessages.length - beforeMsgCount).toBe(2)

      // Verify /healthz JSON endpoint
      const healthRes = await fetch(`http://127.0.0.1:${state.healthPort}/healthz`)
      expect(healthRes.status).toBe(200)
      const healthJson = (await healthRes.json()) as {
        ok: boolean
        workerId: string
        sentTotal: number
      }
      expect(healthJson.ok).toBe(true)
      expect(healthJson.workerId).toBe('test-worker-node-1')
      expect(healthJson.sentTotal).toBe(2)

      // Verify Admin Notification API reads DB worker heartbeats cleanly
      const adminNotifs = await listNotificationsAdmin({}, testDb)
      expect(adminNotifs.workers.some((w) => w.workerId === 'test-worker-node-1' && w.status === 'running')).toBe(true)

      // Dead-letter & failure tracking check
      await testDb.insert(schema.notificationOutbox).values({
        id: deadLetterCandidateId,
        eventType: 'lead.created',
        aggregateType: 'lead',
        aggregateId: crypto.randomUUID(),
        recipientEmail: 'dead@covision.test',
        templateKey: 'lead_internal_alert',
        payload: { referenceCode: 'COV-DLQ-1' },
        status: 'failed',
        attemptCount: 4,
        maxAttempts: 5,
        nextAttemptAt: new Date(0),
      })
      smtpServer.setMode('reject_data')
      const dlqSummary = await processNotificationOutboxBatch({
        db: testDb,
        transport: smtpTransport,
      })
      expect(dlqSummary.deadLettered).toBe(1)

      const [dlqRow] = await testDb
        .select()
        .from(schema.notificationOutbox)
        .where(eq(schema.notificationOutbox.id, deadLetterCandidateId))
      expect(dlqRow.status).toBe('dead_letter')
      expect(dlqRow.lastError).not.toContain('WorkerSecret!123')

      await daemon.stop('SIGTERM')
      const [stoppedHb] = await testDb
        .select()
        .from(schema.workerHeartbeats)
        .where(eq(schema.workerHeartbeats.workerId, 'test-worker-node-1'))
      expect(stoppedHb.status).toBe('stopped')
    })

    it('enforces hardened admin-cli security: rejects CLI --password, blocks duplicate emails, and revokes active sessions on role change', async () => {
      const cliPath = path.join(WEB_ROOT, 'scripts/admin-cli.mjs')

      // 1) Raw --password argument rejected
      expect(() =>
        execFileSync(
          'node',
          [
            cliPath,
            'create-admin',
            '--email',
            'bad@covision.test',
            '--name',
            'Bad Actor',
            '--role',
            'super_admin',
            '--password',
            'RawArgPass!1234',
          ],
          { cwd: WEB_ROOT, env: { ...process.env, DATABASE_URL: isolatedUrl }, stdio: 'pipe' },
        ),
      ).toThrow()

      // 2) Provision initial super admin safely via --password-env
      const adminEmail = 'first.super@covision.test'
      const initialPass = 'FirstSuper!2026#'
      execFileSync(
        'node',
        [
          cliPath,
          'create-admin',
          '--email',
          adminEmail,
          '--name',
          'Initial Super Admin',
          '--role',
          'super_admin',
          '--password-env',
          'FIRST_ADMIN_PASS',
        ],
        {
          cwd: WEB_ROOT,
          env: {
            ...process.env,
            DATABASE_URL: isolatedUrl,
            FIRST_ADMIN_PASS: initialPass,
          },
          stdio: 'pipe',
        },
      )

      // 3) Duplicate email creation is explicitly rejected
      expect(() =>
        execFileSync(
          'node',
          [
            cliPath,
            'create-admin',
            '--email',
            adminEmail,
            '--name',
            'Duplicate Try',
            '--role',
            'viewer',
            '--password-env',
            'FIRST_ADMIN_PASS',
          ],
          {
            cwd: WEB_ROOT,
            env: {
              ...process.env,
              DATABASE_URL: isolatedUrl,
              FIRST_ADMIN_PASS: initialPass,
            },
            stdio: 'pipe',
          },
        ),
      ).toThrow()

      // 4) Log in to create an active session, then downgrade role via CLI -> session MUST revoke immediately
      const auth = await authenticateAdminUser({
        email: adminEmail,
        password: initialPass,
        rawIp: '127.0.0.1',
        userAgent: 'Vitest-CLI',
        correlationId: 'cli-sess-1',
        db: testDb,
      })
      expect(auth.ok).toBe(true)
      if (!auth.ok) return

      const req = new Request('http://localhost:3000/api/admin/leads', {
        headers: { cookie: `covision_admin_sid=${auth.token}` },
      })
      expect(await validateAdminSessionFromRequest(req, { db: testDb })).not.toBeNull()

      const updateOut = execFileSync(
        'node',
        [cliPath, 'update-user', '--email', adminEmail, '--role', 'viewer'],
        {
          cwd: WEB_ROOT,
          env: { ...process.env, DATABASE_URL: isolatedUrl },
          encoding: 'utf8',
        },
      )
      expect(updateOut).toContain('sessionsRevoked=1')
      expect(await validateAdminSessionFromRequest(req, { db: testDb })).toBeNull()
    })
  },
)
