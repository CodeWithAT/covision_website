const REDACTED_KEYS = new Set([
  'password',
  'passwordhash',
  'token',
  'secret',
  'authorization',
  'cookie',
  'set-cookie',
  'confirmationtoken',
  'unsubscribetoken',
  'apikey',
])

function sanitizeLogValue(value: unknown, keyName?: string): unknown {
  if (keyName && REDACTED_KEYS.has(keyName.toLowerCase())) {
    return '[REDACTED]'
  }
  if (value === null || value === undefined) return value
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeLogValue(item))
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = sanitizeLogValue(v, k)
    }
    return out
  }
  return value
}

export function writeStructuredLog(
  level: 'info' | 'warn' | 'error',
  event: string,
  fields: Record<string, unknown> = {},
): void {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service: 'covision-web',
    event,
    ...(sanitizeLogValue(fields) as Record<string, unknown>),
  }
  const line = JSON.stringify(entry)
  if (level === 'error') {
    console.error(line)
  } else if (level === 'warn') {
    console.warn(line)
  } else {
    console.info(line)
  }
}
