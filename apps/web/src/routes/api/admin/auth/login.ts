import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import {
  authenticateAdminUser,
  buildAdminSetCookieHeader,
} from '../../../../server/admin/auth-service'
import {
  adminJsonError,
  adminJsonOk,
  parseAdminJsonBody,
  resolvePayloadCmsAdminUrl,
  validateAdminCsrf,
} from '../../../../server/admin/http-guard'
import {
  getAdminRoleLabel,
  getRolePermissions,
} from '../../../../server/admin/permissions'
import { consumeRateLimit, hashIpAddress } from '../../../../server/db'
import { extractClientIp, resolveCorrelationId } from '../../../../server/observability/correlation'
import { writeStructuredLog } from '../../../../server/observability/logger'

const AdminLoginSchema = z.object({
  email: z.string().trim().email().max(320),
  password: z.string().min(8).max(200),
})

export const Route = createFileRoute('/api/admin/auth/login')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const correlationId = resolveCorrelationId(request)
        const csrf = validateAdminCsrf(request)
        if (!csrf.ok) {
          return adminJsonError(403, csrf.code, csrf.message, { correlationId })
        }

        if (!process.env.DATABASE_URL && !process.env.APP_DATABASE_URL) {
          return adminJsonError(
            503,
            'DATABASE_UNCONFIGURED',
            'Operations CRM database is not connected in this deployment.',
            { correlationId },
          )
        }

        const rawIp = extractClientIp(request)
        const ipHash = hashIpAddress(rawIp)

        const rateLimit = await consumeRateLimit({
          bucketKey: `admin_login:${ipHash}`,
          limit: 15,
          windowMs: 15 * 60 * 1000,
        })
        if (!rateLimit.allowed) {
          return adminJsonError(429, 'RATE_LIMIT_EXCEEDED', 'Too many login attempts.', {
            correlationId,
          })
        }

        const parsed = await parseAdminJsonBody(request, AdminLoginSchema, correlationId)
        if (!parsed.ok) return parsed.response

        const result = await authenticateAdminUser({
          email: parsed.data.email,
          password: parsed.data.password,
          rawIp,
          userAgent: request.headers.get('user-agent'),
          correlationId,
        })

        if (!result.ok) {
          writeStructuredLog('warn', 'api.admin.login.failed', { correlationId })
          return adminJsonError(401, 'INVALID_CREDENTIALS', result.reason, { correlationId })
        }

        const setCookie = buildAdminSetCookieHeader(result.token)
        writeStructuredLog('info', 'api.admin.login.success', {
          correlationId,
          adminUserId: result.user.id,
          role: result.user.role,
        })

        return adminJsonOk(
          {
            user: {
              ...result.user,
              roleLabel: getAdminRoleLabel(result.user.role),
              permissions: getRolePermissions(result.user.role),
            },
            expiresAt: result.expiresAt.toISOString(),
            cmsAdminUrl: resolvePayloadCmsAdminUrl(),
          },
          {
            status: 200,
            correlationId,
            headers: { 'Set-Cookie': setCookie },
          },
        )
      },
    },
  },
})
