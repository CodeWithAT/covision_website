import type { Access } from 'payload'

/** Grants write access exclusively to authenticated CMS admins and editors (excludes read-only service accounts). */
export const isAdminOrEditor: Access = ({ req: { user } }) =>
  user?.role === 'admin' || user?.role === 'editor'

/** Restricts anonymous public reads strictly to published documents while authenticated service/admin requests can read drafts. */
export const isPublishedOrAuthenticated: Access = ({ req: { user } }) => {
  if (user) {
    return true
  }
  return {
    _status: {
      equals: 'published',
    },
  }
}

/** Filters unverified/obsolete sub-items from global payloads when read by anonymous public callers. */
export function filterVerifiedOnlyForAnonymous<T extends { verificationStatus?: string }>(
  items: T[] | null | undefined,
  isAuthenticated: boolean,
): T[] {
  if (!Array.isArray(items)) return []
  if (isAuthenticated) return items
  return items.filter((item) => item?.verificationStatus === 'VERIFIED')
}
