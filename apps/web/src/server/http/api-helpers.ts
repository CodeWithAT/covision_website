import type { z } from 'zod'
import { hasAdminRole, validateAdminSessionFromRequest, type AuthenticatedAdminContext } from '../admin/auth-service'
import type { AdminRole } from '../db/schema'
import { attachCorrelationHeader, resolveCorrelationId } from '../observability/correlation'
import { writeStructuredLog } from '../observability/logger'

export function jsonSuccess(
  data: Record<string, unknown>,
  options: {
    status?: number
    correlationId: string
    headers?: HeadersInit
  },
): Response {
  const headers = attachCorrelationHeader(options.headers, options.correlationId)
  headers.set('Cache-Control', 'no-store')
  return Response.json(
    {
      ...data,
      correlationId: options.correlationId,
    },
    {
      status: options.status ?? 200,
      headers,
    },
  )
}

export function jsonError(
  status: number,
  code: string,
  message: string,
  options: {
    correlationId: string
    details?: unknown
    headers?: HeadersInit
  },
): Response {
  const headers = attachCorrelationHeader(options.headers, options.correlationId)
  headers.set('Cache-Control', 'no-store')
  return Response.json(
    {
      ok: false,
      error: {
        code,
        message,
        ...(options.details !== undefined ? { details: options.details } : {}),
      },
      correlationId: options.correlationId,
    },
    { status, headers },
  )
}

export async function parseValidatedJson<T>(
  request: Request,
  schema: z.ZodType<T>,
  correlationId: string,
): Promise<{ ok: true; data: T } | { ok: false; response: Response }> {
  const raw = await request.json().catch(() => undefined)
  if (raw === undefined) {
    return {
      ok: false,
      response: jsonError(400, 'INVALID_JSON', 'Request body must be valid JSON.', {
        correlationId,
      }),
    }
  }
  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    return {
      ok: false,
      response: jsonError(400, 'VALIDATION_ERROR', 'Request payload failed validation.', {
        correlationId,
        details: parsed.error.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        })),
      }),
    }
  }
  return { ok: true, data: parsed.data }
}

export async function requireAdminApiAuth(
  request: Request,
  allowedRoles: readonly AdminRole[],
): Promise<
  | { ok: true; context: AuthenticatedAdminContext; correlationId: string }
  | { ok: false; response: Response }
> {
  const correlationId = resolveCorrelationId(request)
  const session = await validateAdminSessionFromRequest(request)
  if (!session) {
    return {
      ok: false,
      response: jsonError(401, 'UNAUTHORIZED', 'Authentication is required.', { correlationId }),
    }
  }
  if (!hasAdminRole(session.user, allowedRoles)) {
    writeStructuredLog('warn', 'admin.rbac.denied', {
      correlationId,
      adminUserId: session.user.id,
      role: session.user.role,
      allowedRoles,
    })
    return {
      ok: false,
      response: jsonError(403, 'FORBIDDEN', 'Insufficient role permissions for this operation.', {
        correlationId,
      }),
    }
  }
  return { ok: true, context: session, correlationId }
}
