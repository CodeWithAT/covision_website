import type { z } from 'zod'
import { extractClientIp, resolveCorrelationId } from '../observability/correlation'
import { writeStructuredLog } from '../observability/logger'
import { validateAdminSessionFromRequest, type AuthenticatedAdminContext } from './auth-service'
import { hasAdminPermission, type AdminPermission } from './permissions'

const ADMIN_NO_STORE_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, private, max-age=0',
  Pragma: 'no-cache',
  'X-Content-Type-Options': 'nosniff',
}

export function resolvePayloadCmsAdminUrl(): string {
  const raw =
    process.env.PUBLIC_CMS_URL?.trim() ||
    process.env.VITE_CMS_PUBLIC_URL?.trim() ||
    'http://localhost:8081'
  const clean = raw.replace(/\/+$/, '')
  return clean.endsWith('/admin') ? clean : `${clean}/admin`
}

export function adminJsonOk<T extends Record<string, unknown>>(
  payload: T,
  options?: {
    status?: number
    correlationId?: string
    headers?: Record<string, string>
  },
): Response {
  const headers: Record<string, string> = {
    ...ADMIN_NO_STORE_HEADERS,
    ...(options?.headers ?? {}),
  }
  if (options?.correlationId) {
    headers['X-Correlation-Id'] = options.correlationId
  }
  return new Response(JSON.stringify({ ok: true, ...payload }), {
    status: options?.status ?? 200,
    headers,
  })
}

export function adminJsonError(
  status: number,
  code: string,
  message: string,
  options?: {
    correlationId?: string
    details?: unknown
  },
): Response {
  const headers: Record<string, string> = { ...ADMIN_NO_STORE_HEADERS }
  if (options?.correlationId) {
    headers['X-Correlation-Id'] = options.correlationId
  }
  return new Response(
    JSON.stringify({
      ok: false,
      error: {
        code,
        message,
        ...(options?.details !== undefined ? { details: options.details } : {}),
      },
      ...(options?.correlationId ? { correlationId: options.correlationId } : {}),
    }),
    {
      status,
      headers,
    },
  )
}

export function validateAdminCsrf(
  request: Request,
): { ok: true } | { ok: false; code: string; message: string } {
  const csrfHeader = request.headers.get('x-covision-csrf')
  if (csrfHeader !== '1') {
    return {
      ok: false,
      code: 'CSRF_TOKEN_MISSING',
      message: 'Missing required anti-CSRF confirmation header.',
    }
  }

  let expectedOrigin: string
  try {
    expectedOrigin = new URL(request.url).origin
  } catch {
    return {
      ok: false,
      code: 'INVALID_REQUEST_URL',
      message: 'Unable to validate request origin.',
    }
  }

  const originHeader = request.headers.get('origin')
  if (originHeader) {
    if (originHeader !== expectedOrigin) {
      return {
        ok: false,
        code: 'CSRF_ORIGIN_MISMATCH',
        message: 'Cross-origin administrative mutation blocked.',
      }
    }
    return { ok: true }
  }

  const refererHeader = request.headers.get('referer')
  if (refererHeader) {
    try {
      const refererOrigin = new URL(refererHeader).origin
      if (refererOrigin !== expectedOrigin) {
        return {
          ok: false,
          code: 'CSRF_REFERER_MISMATCH',
          message: 'Cross-origin referer blocked.',
        }
      }
    } catch {
      return {
        ok: false,
        code: 'CSRF_INVALID_REFERER',
        message: 'Invalid referer header.',
      }
    }
  }

  return { ok: true }
}

const MUTATING_METHODS = new Set(['POST', 'PATCH', 'PUT', 'DELETE'])

export async function requireAdminPermission(
  request: Request,
  permission: AdminPermission,
  options?: { skipCsrf?: boolean },
): Promise<
  | { ok: true; auth: AuthenticatedAdminContext; correlationId: string; rawIp: string }
  | { ok: false; response: Response }
> {
  const correlationId = resolveCorrelationId(request)
  const rawIp = extractClientIp(request)
  const auth = await validateAdminSessionFromRequest(request)

  if (!auth) {
    return {
      ok: false,
      response: adminJsonError(401, 'UNAUTHORIZED', 'Authentication is required.', {
        correlationId,
      }),
    }
  }

  if (MUTATING_METHODS.has(request.method.toUpperCase()) && !options?.skipCsrf) {
    const csrf = validateAdminCsrf(request)
    if (!csrf.ok) {
      writeStructuredLog('warn', 'admin.csrf.rejected', {
        correlationId,
        adminUserId: auth.user.id,
        code: csrf.code,
      })
      return {
        ok: false,
        response: adminJsonError(403, csrf.code, csrf.message, { correlationId }),
      }
    }
  }

  if (!hasAdminPermission(auth.user.role, permission)) {
    writeStructuredLog('warn', 'admin.rbac.denied', {
      correlationId,
      adminUserId: auth.user.id,
      role: auth.user.role,
      permission,
    })
    return {
      ok: false,
      response: adminJsonError(
        403,
        'FORBIDDEN',
        `Role '${auth.user.role}' lacks permission '${permission}'.`,
        { correlationId },
      ),
    }
  }

  return { ok: true, auth, correlationId, rawIp }
}

export async function parseAdminJsonBody<T>(
  request: Request,
  schema: z.ZodType<T>,
  correlationId?: string,
): Promise<{ ok: true; data: T } | { ok: false; response: Response }> {
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return {
      ok: false,
      response: adminJsonError(400, 'INVALID_JSON', 'Request body must be valid JSON.', {
        correlationId,
      }),
    }
  }

  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    return {
      ok: false,
      response: adminJsonError(400, 'VALIDATION_ERROR', 'Validation failed for request payload.', {
        correlationId,
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      }),
    }
  }

  return { ok: true, data: parsed.data }
}
