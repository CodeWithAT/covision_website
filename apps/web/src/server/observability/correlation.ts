import crypto from 'node:crypto'

const VALID_CORRELATION_RE = /^[a-zA-Z0-9._-]{4,64}$/
const VALID_IP_RE = /^[0-9a-fA-F:.]{3,45}$/

function normalizeCandidateIp(raw?: string | null): string | null {
  if (!raw) return null
  const trimmed = raw.trim().replace(/^\[|\]$/g, '')
  if (!trimmed) return null
  // Strip IPv4 :port suffix while preserving IPv6 colons
  const withoutPort =
    trimmed.includes('.') && trimmed.includes(':') ? trimmed.split(':')[0] || trimmed : trimmed
  return VALID_IP_RE.test(withoutPort) ? withoutPort : null
}

export function resolveCorrelationId(request?: Request): string {
  const incoming = request?.headers.get('x-correlation-id')?.trim()
  if (incoming && VALID_CORRELATION_RE.test(incoming)) {
    return incoming
  }
  return crypto.randomUUID()
}

export function extractClientIp(request: Request): string {
  // Prefer edge/platform-verified headers that cannot be spoofed by untrusted clients
  const platformHeaders = ['x-vercel-forwarded-for', 'cf-connecting-ip', 'x-real-ip'] as const
  for (const headerName of platformHeaders) {
    const val = request.headers.get(headerName)
    if (!val) continue
    const first = normalizeCandidateIp(val.split(',')[0])
    if (first) return first
  }

  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    const parts = forwarded
      .split(',')
      .map((p) => normalizeCandidateIp(p))
      .filter((p): p is string => Boolean(p))
    if (parts.length > 0) {
      // Rightmost hop is appended by the trusted reverse proxy when running behind Caddy/load-balancers
      return parts[parts.length - 1]
    }
  }

  return '127.0.0.1'
}

export function attachCorrelationHeader(headers: HeadersInit | undefined, correlationId: string): Headers {
  const out = new Headers(headers)
  out.set('X-Correlation-Id', correlationId)
  return out
}
