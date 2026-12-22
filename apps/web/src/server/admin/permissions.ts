import type { AdminRole } from '../db/schema'

export const ADMIN_PERMISSIONS = [
  'dashboard:view',
  'leads:read',
  'leads:write',
  'newsletter:read',
  'newsletter:write',
  'newsletter:export',
  'notifications:read',
  'notifications:retry',
  'audit:read',
  'users:read',
  'users:manage',
] as const

export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number]

export const ADMIN_ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Operations Admin',
  sales_manager: 'Sales / Lead Manager',
  marketing_admin: 'Marketing Admin',
  editor: 'Editor (Legacy)',
  viewer: 'Read-Only Admin',
}

export const ROLE_PERMISSION_MATRIX: Record<AdminRole, readonly AdminPermission[]> = {
  super_admin: [...ADMIN_PERMISSIONS],
  admin: [
    'dashboard:view',
    'leads:read',
    'leads:write',
    'newsletter:read',
    'newsletter:write',
    'newsletter:export',
    'notifications:read',
    'notifications:retry',
    'audit:read',
    'users:read',
  ],
  sales_manager: [
    'dashboard:view',
    'leads:read',
    'leads:write',
    'notifications:read',
  ],
  marketing_admin: [
    'dashboard:view',
    'newsletter:read',
    'newsletter:write',
    'newsletter:export',
    'notifications:read',
  ],
  editor: [
    'dashboard:view',
    'notifications:read',
  ],
  viewer: [
    'dashboard:view',
    'leads:read',
    'notifications:read',
  ],
}

export function getAdminRoleLabel(role: string): string {
  return ADMIN_ROLE_LABELS[role as AdminRole] ?? role
}

export function getRolePermissions(role: string): AdminPermission[] {
  const list = ROLE_PERMISSION_MATRIX[role as AdminRole]
  return list ? [...list] : []
}

export function hasAdminPermission(role: string, permission: AdminPermission): boolean {
  const list = ROLE_PERMISSION_MATRIX[role as AdminRole]
  return Boolean(list && list.includes(permission))
}
