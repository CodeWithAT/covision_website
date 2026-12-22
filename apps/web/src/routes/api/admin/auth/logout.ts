import { createFileRoute } from '@tanstack/react-router'
import {
  ADMIN_SESSION_COOKIE_NAME,
  buildAdminSetCookieHeader,
  extractCookieValue,
  revokeAdminSession,
} from '../../../../server/admin/auth-service'
import {
  adminJsonError,
  adminJsonOk,
  validateAdminCsrf,
} from '../../../../server/admin/http-guard'
import { resolveCorrelationId } from '../../../../server/observability/correlation'

export const Route = createFileRoute('/api/admin/auth/logout')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const correlationId = resolveCorrelationId(request)
        const csrf = validateAdminCsrf(request)
        if (!csrf.ok) {
          return adminJsonError(403, csrf.code, csrf.message, { correlationId })
        }

        const cookieToken = extractCookieValue(
          request.headers.get('cookie'),
          ADMIN_SESSION_COOKIE_NAME,
        )
        const authHeader = request.headers.get('authorization')
        const bearerToken =
          authHeader && authHeader.toLowerCase().startsWith('bearer ')
            ? authHeader.slice(7).trim()
            : null

        const token = cookieToken || bearerToken || ''
        if (token) {
          await revokeAdminSession(token, { correlationId })
        }

        return adminJsonOk(
          { loggedOut: true },
          {
            status: 200,
            correlationId,
            headers: {
              'Set-Cookie': buildAdminSetCookieHeader('', process.env.PUBLIC_WEB_URL, 0),
            },
          },
        )
      },
    },
  },
})
