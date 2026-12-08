import crypto from 'node:crypto'

const VALID_CORRELATION_RE = /^[a-zA-Z0-9._-]{4,64}$/

export function resolveCorrelationId(request?: Request): string {
  const incoming = request?.headers.get('x-correlation-id')?.trim()
  if (incoming && VALID_CORRELATION_RE.test(incoming)) {
    return incoming
  }
  return crypto.randomUUID()
}

export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }
  const realIp = request.headers.get('x-real-ip')?.trim()
  if (realIp) return realIp
  return '127.0.0.1'
}

export function attachCorrelationHeader(headers: HeadersInit | undefined, correlationId: string): Headers {
  const out = new Headers(headers)
  out.set('X-Correlation-Id', correlationId)
  return out
}
