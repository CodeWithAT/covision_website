import { and, eq, gt, isNull } from 'drizzle-orm'
import { recordAuditEvent } from '../db/audit'
import { getAppDb, type AppDatabase } from '../db/client'
import { ensureAppSchemaReady } from '../db/migrate'
import {
  ADMIN_ROLES,
  adminSessions,
  adminUsers,
  type AdminRole,
  type AdminUser,
} from '../db/schema'
import {
  generateOpaqueToken,
  hashIpAddress,
  hashOpaqueToken,
  verifyPassword,
} from '../db/security-helpers'

export const ADMIN_SESSION_COOKIE_NAME = 'covision_admin_sid'
const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000

export interface AuthenticatedAdminContext {
  sessionId: string
  user: Pick<AdminUser, 'id' | 'email' | 'displayName' | 'role'>
}

export function extractCookieValue(
  cookieHeader: string | null | undefined,
  cookieName: string,
): string | null {
  if (!cookieHeader) return null
  for (const pair of cookieHeader.split(';')) {
    const idx = pair.indexOf('=')
    if (idx <= 0) continue
    const key = pair.slice(0, idx).trim()
    if (key === cookieName) {
      const value = pair.slice(idx + 1).trim()
      return value ? decodeURIComponent(value) : null
    }
  }
  return null
}

export async function authenticateAdminUser(options: {
  email: string
  password: string
  rawIp?: string | null
  userAgent?: string | null
  correlationId?: string | null
  db?: AppDatabase
}): Promise<
  | {
      ok: true
      token: string
      user: Pick<AdminUser, 'id' | 'email' | 'displayName' | 'role'>
      expiresAt: Date
    }
  | { ok: false; reason: string }
> {
  if (!options.db) {
    await ensureAppSchemaReady()
  }
  const db = options.db || getAppDb()
  const email = options.email.trim().toLowerCase()

  const rows = await db
    .select()
    .from(adminUsers)
    .where(and(eq(adminUsers.email, email), eq(adminUsers.isActive, true)))
    .limit(1)
  const user = rows[0]

  if (!user || !verifyPassword(options.password, user.passwordHash)) {
    return { ok: false, reason: 'Invalid administrator credentials' }
  }

  const rawToken = generateOpaqueToken(32)
  const tokenHash = hashOpaqueToken(rawToken)
  const now = new Date()
  const expiresAt = new Date(now.getTime() + ADMIN_SESSION_TTL_MS)

  await db.transaction(async (tx) => {
    await tx.insert(adminSessions).values({
      adminUserId: user.id,
      tokenHash,
      ipHash: options.rawIp ? hashIpAddress(options.rawIp) : null,
      userAgent: options.userAgent ? options.userAgent.slice(0, 500) : null,
      expiresAt,
      lastSeenAt: now,
    })

    await tx
      .update(adminUsers)
      .set({ lastLoginAt: now, updatedAt: now })
      .where(eq(adminUsers.id, user.id))

    await recordAuditEvent(
      {
        actorType: 'admin_user',
        actorId: user.id,
        action: 'admin.login',
        resourceType: 'admin_session',
        correlationId: options.correlationId ?? null,
        rawIp: options.rawIp ?? null,
      },
      tx,
    )
  })

  return {
    ok: true,
    token: rawToken,
    user: {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
    },
    expiresAt,
  }
}

export async function validateAdminSessionFromRequest(
  request: Request,
  options?: { db?: AppDatabase },
): Promise<AuthenticatedAdminContext | null> {
  const cookieToken = extractCookieValue(request.headers.get('cookie'), ADMIN_SESSION_COOKIE_NAME)
  const authHeader = request.headers.get('authorization')
  const bearerToken =
    authHeader && authHeader.toLowerCase().startsWith('bearer ')
      ? authHeader.slice(7).trim()
      : null

  const rawToken = cookieToken || bearerToken
  if (!rawToken) return null

  if (!options?.db) {
    if (!process.env.DATABASE_URL && !process.env.APP_DATABASE_URL) {
      return null
    }
    await ensureAppSchemaReady()
  }
  const db = options?.db || getAppDb()
  const tokenHash = hashOpaqueToken(rawToken)
  const now = new Date()

  const rows = await db
    .select({
      sessionId: adminSessions.id,
      userId: adminUsers.id,
      email: adminUsers.email,
      displayName: adminUsers.displayName,
      role: adminUsers.role,
      isActive: adminUsers.isActive,
    })
    .from(adminSessions)
    .innerJoin(adminUsers, eq(adminSessions.adminUserId, adminUsers.id))
    .where(
      and(
        eq(adminSessions.tokenHash, tokenHash),
        isNull(adminSessions.revokedAt),
        gt(adminSessions.expiresAt, now),
      ),
    )
    .limit(1)

  const hit = rows[0]
  if (!hit || !hit.isActive) return null

  await db
    .update(adminSessions)
    .set({ lastSeenAt: now })
    .where(eq(adminSessions.id, hit.sessionId))

  return {
    sessionId: hit.sessionId,
    user: {
      id: hit.userId,
      email: hit.email,
      displayName: hit.displayName,
      role: hit.role,
    },
  }
}

export function hasAdminRole(
  user: Pick<AdminUser, 'role'>,
  allowedRoles: readonly AdminRole[] = ADMIN_ROLES,
): boolean {
  return allowedRoles.includes(user.role as AdminRole)
}

export async function revokeAdminSession(
  rawToken: string,
  options?: { db?: AppDatabase; correlationId?: string | null },
): Promise<boolean> {
  if (!rawToken) return false
  if (!options?.db) {
    await ensureAppSchemaReady()
  }
  const db = options?.db || getAppDb()
  const tokenHash = hashOpaqueToken(rawToken)

  const [revoked] = await db
    .update(adminSessions)
    .set({ revokedAt: new Date() })
    .where(and(eq(adminSessions.tokenHash, tokenHash), isNull(adminSessions.revokedAt)))
    .returning({ id: adminSessions.id, adminUserId: adminSessions.adminUserId })

  if (!revoked) return false

  await recordAuditEvent(
    {
      actorType: 'admin_user',
      actorId: revoked.adminUserId,
      action: 'admin.logout',
      resourceType: 'admin_session',
      resourceId: revoked.id,
      correlationId: options?.correlationId ?? null,
    },
    db,
  )
  return true
}

export function buildAdminSetCookieHeader(
  token: string,
  publicWebUrl = process.env.PUBLIC_WEB_URL || 'http://localhost:8080',
  maxAgeSeconds = 8 * 60 * 60,
): string {
  const isHttps = publicWebUrl.startsWith('https://')
  const secureFlag = isHttps ? 'Secure; ' : ''
  return `${ADMIN_SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; ${secureFlag}SameSite=Strict; Max-Age=${maxAgeSeconds}`
}
