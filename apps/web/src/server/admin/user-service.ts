import { asc, desc, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'
import { getAppDb, type AppDatabase } from '../db'
import { recordAuditEvent } from '../db/audit'
import {
  ADMIN_ROLES,
  adminSessions,
  adminUsers,
  type AdminRole,
} from '../db/schema'
import { hashPassword } from '../db/security-helpers'
import { ADMIN_ROLE_LABELS } from './permissions'

export interface PublicAdminAssignee {
  id: string
  displayName: string
  role: AdminRole
  roleLabel: string
}

export interface SafeAdminUserSummary {
  id: string
  email: string
  displayName: string
  role: AdminRole
  roleLabel: string
  isActive: boolean
  lastLoginAt: string | null
  createdAt: string
  updatedAt: string
}

const PASSWORD_COMPLEXITY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[\d\W]).{12,128}$/

export const CreateAdminUserSchema = z.object({
  email: z.string().trim().email().max(320),
  displayName: z.string().trim().min(2).max(160),
  role: z.enum(ADMIN_ROLES),
  password: z
    .string()
    .min(12, 'Password must be at least 12 characters.')
    .max(128)
    .regex(
      PASSWORD_COMPLEXITY_REGEX,
      'Password must include uppercase, lowercase, and a number or symbol.',
    ),
})

export const UpdateAdminUserSchema = z
  .object({
    adminUserId: z.string().uuid(),
    displayName: z.string().trim().min(2).max(160).optional(),
    role: z.enum(ADMIN_ROLES).optional(),
    isActive: z.boolean().optional(),
    password: z
      .string()
      .min(12, 'Password must be at least 12 characters.')
      .max(128)
      .regex(
        PASSWORD_COMPLEXITY_REGEX,
        'Password must include uppercase, lowercase, and a number or symbol.',
      )
      .optional(),
  })
  .refine(
    (val) =>
      val.displayName !== undefined ||
      val.role !== undefined ||
      val.isActive !== undefined ||
      val.password !== undefined,
    { message: 'At least one field must be updated.' },
  )

function toSafeAdminUserSummary(row: typeof adminUsers.$inferSelect): SafeAdminUserSummary {
  const role = row.role as AdminRole
  return {
    id: row.id,
    email: row.email,
    displayName: row.displayName,
    role,
    roleLabel: ADMIN_ROLE_LABELS[role] ?? role,
    isActive: row.isActive,
    lastLoginAt: row.lastLoginAt ? row.lastLoginAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export async function listAssignableAdmins(db: AppDatabase = getAppDb()): Promise<PublicAdminAssignee[]> {
  const rows = await db
    .select({
      id: adminUsers.id,
      displayName: adminUsers.displayName,
      role: adminUsers.role,
    })
    .from(adminUsers)
    .where(inArray(adminUsers.role, ['super_admin', 'admin', 'sales_manager']))
    .orderBy(asc(adminUsers.displayName))

  return rows.map((row) => {
    const role = row.role as AdminRole
    return {
      id: row.id,
      displayName: row.displayName,
      role,
      roleLabel: ADMIN_ROLE_LABELS[role] ?? role,
    }
  })
}

export async function listAdminUsersForManagement(
  db: AppDatabase = getAppDb(),
): Promise<SafeAdminUserSummary[]> {
  const rows = await db
    .select()
    .from(adminUsers)
    .orderBy(desc(adminUsers.isActive), asc(adminUsers.displayName))

  return rows.map(toSafeAdminUserSummary)
}

export async function createAdminUserAccount(
  rawInput: z.input<typeof CreateAdminUserSchema>,
  actor: { adminUserId: string; rawIp?: string | null; correlationId?: string },
  db: AppDatabase = getAppDb(),
): Promise<{ status: 'created'; user: SafeAdminUserSummary } | { status: 'conflict'; message: string }> {
  const input = CreateAdminUserSchema.parse(rawInput)
  const normalizedEmail = input.email.toLowerCase()

  const existing = await db
    .select({ id: adminUsers.id })
    .from(adminUsers)
    .where(eq(adminUsers.email, normalizedEmail))
    .limit(1)

  if (existing[0]) {
    return {
      status: 'conflict',
      message: 'An operations admin account already exists for that email address.',
    }
  }

  const passwordHash = await hashPassword(input.password)

  const created = await db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(adminUsers)
      .values({
        email: normalizedEmail,
        displayName: input.displayName,
        role: input.role,
        passwordHash,
        isActive: true,
      })
      .returning()

    await recordAuditEvent(
      {
        actorType: 'admin_user',
        actorId: actor.adminUserId,
        action: 'admin_user.created',
        resourceType: 'admin_user',
        resourceId: inserted.id,
        correlationId: actor.correlationId ?? null,
        rawIp: actor.rawIp ?? null,
        metadata: {
          role: inserted.role,
          isActive: inserted.isActive,
        },
      },
      tx,
    )

    return inserted
  })

  return { status: 'created', user: toSafeAdminUserSummary(created) }
}

export async function updateAdminUserAccount(
  rawInput: z.input<typeof UpdateAdminUserSchema>,
  actor: { adminUserId: string; rawIp?: string | null; correlationId?: string },
  db: AppDatabase = getAppDb(),
): Promise<
  | { status: 'updated'; user: SafeAdminUserSummary }
  | { status: 'not_found' }
  | { status: 'forbidden_self_lockout'; message: string }
> {
  const input = UpdateAdminUserSchema.parse(rawInput)

  if (input.adminUserId === actor.adminUserId) {
    if (input.isActive === false) {
      return {
        status: 'forbidden_self_lockout',
        message: 'You cannot deactivate your own active administrator account.',
      }
    }
    if (input.role && input.role !== 'super_admin') {
      return {
        status: 'forbidden_self_lockout',
        message: 'You cannot downgrade your own Super Admin role.',
      }
    }
  }

  return db.transaction(async (tx) => {
    const existingRows = await tx
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.id, input.adminUserId))
      .limit(1)
    const existing = existingRows[0]
    if (!existing) {
      return { status: 'not_found' as const }
    }

    const now = new Date()
    const passwordHash = input.password ? await hashPassword(input.password) : undefined

    const [updated] = await tx
      .update(adminUsers)
      .set({
        ...(input.displayName !== undefined ? { displayName: input.displayName } : {}),
        ...(input.role !== undefined ? { role: input.role } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(passwordHash !== undefined ? { passwordHash } : {}),
        updatedAt: now,
      })
      .where(eq(adminUsers.id, input.adminUserId))
      .returning()

    const shouldRevokeSessions =
      input.isActive === false ||
      (input.role !== undefined && input.role !== existing.role) ||
      passwordHash !== undefined

    if (shouldRevokeSessions) {
      await tx
        .update(adminSessions)
        .set({ revokedAt: now })
        .where(eq(adminSessions.adminUserId, input.adminUserId))
    }

    await recordAuditEvent(
      {
        actorType: 'admin_user',
        actorId: actor.adminUserId,
        action: 'admin_user.updated',
        resourceType: 'admin_user',
        resourceId: updated.id,
        correlationId: actor.correlationId ?? null,
        rawIp: actor.rawIp ?? null,
        metadata: {
          previousRole: existing.role,
          newRole: updated.role,
          previousActive: existing.isActive,
          newActive: updated.isActive,
          passwordReset: Boolean(passwordHash),
          sessionsRevoked: shouldRevokeSessions,
        },
      },
      tx,
    )

    return { status: 'updated' as const, user: toSafeAdminUserSummary(updated) }
  })
}
