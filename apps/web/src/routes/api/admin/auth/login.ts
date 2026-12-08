import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import {
  authenticateAdminUser,
  buildAdminSetCookieHeader,
} from '../../../../server/admin/auth-service'
import { consumeRateLimit, hashIpAddress } from '../../../../server/db'
import { jsonError, jsonSuccess, parseValidatedJson } from '../../../../server/http/api-helpers'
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
        const rawIp = extractClientIp(request)
        const ipHash = hashIpAddress(rawIp)

        const rateLimit = await consumeRateLimit({
          bucketKey: `admin_login:${ipHash}`,
          limit: 15,
          windowMs: 15 * 60 * 1000,
        })
        if (!rateLimit.allowed) {
          return jsonError(429, 'RATE_LIMIT_EXCEEDED', 'Too many login attempts.', {
            correlationId,
          })
        }

        const parsed = await parseValidatedJson(request, AdminLoginSchema, correlationId)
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
          return jsonError(401, 'INVALID_CREDENTIALS', result.reason, { correlationId })
        }

        const setCookie = buildAdminSetCookieHeader(result.token)
        writeStructuredLog('info', 'api.admin.login.success', {
          correlationId,
          adminUserId: result.user.id,
          role: result.user.role,
        })

        return jsonSuccess(
          {
            ok: true,
            user: result.user,
            expiresAt: result.expiresAt.toISOString(),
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
