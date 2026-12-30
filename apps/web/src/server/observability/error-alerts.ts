import crypto from 'node:crypto'
import { resolveIndexNowConfig } from '../seo/indexnow'
import { writeStructuredLog } from './logger'

export interface ParsedSentryDsn {
  dsn: string
  envelopeUrl: string
  publicKey: string
  projectId: string
}

export interface ErrorAlertConfig {
  webhookUrl: string | null
  sentry: ParsedSentryDsn | null
  environment: string
  cooldownMs: number
}

export interface ErrorAlertInput {
  source: 'client_error' | 'server_error' | 'mail_delivery_failed'
  severity: 'error' | 'warn'
  correlationId?: string | null
  pagePath?: string | null
  category?: string | null
  errorCode?: string | null
  errorName?: string | null
  environment?: string | null
}

export interface ErrorAlertResult {
  alerted: boolean
  channels: Array<'webhook' | 'sentry'>
  skippedReason?: string
}

export interface ObservabilityReadiness {
  ga4Configured: boolean
  plausibleConfigured: boolean
  analyticsProvider: 'plausible' | 'ga4' | 'first-party-only'
  gscMetaTokenConfigured: boolean
  indexNowConfigured: boolean
  alertWebhookConfigured: boolean
  sentryConfigured: boolean
  databaseConfigured: boolean
}

const MAX_CACHE_ENTRIES = 500
const DEFAULT_COOLDOWN_MS = 60_000
const ALERT_TIMEOUT_MS = 3_000
const recentAlertTimestamps = new Map<string, number>()

const BLOCKED_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^0\.0\.0\.0$/,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^\[?::1\]?$/i,
  /^\[?fe80:/i,
  /^\[?fc00:/i,
  /^\[?fd/i,
  /\.local$/i,
  /\.internal$/i,
]

export function isSafeExternalAlertUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim()
  if (!trimmed || trimmed.length > 512) return false
  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return false
  }
  if (parsed.protocol !== 'https:') return false
  if (parsed.username || parsed.password) return false
  const hostname = parsed.hostname.toLowerCase()
  if (!hostname || BLOCKED_HOST_PATTERNS.some((re) => re.test(hostname))) return false
  return true
}

export function sanitizeAlertText(raw?: string | null, maxLen = 120): string | null {
  if (!raw) return null
  const clean = raw
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[redacted-email]')
    .replace(/https?:\/\/[^/\s?#]+:[^@\s]+@/gi, 'https://[redacted]@')
    .replace(/\?[^\s]*/g, '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
  if (!clean) return null
  return clean.slice(0, maxLen)
}

export function parseSentryDsn(rawDsn?: string | null): ParsedSentryDsn | null {
  const trimmed = (rawDsn || '').trim()
  if (!trimmed) return null
  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return null
  }
  if (parsed.protocol !== 'https:') return null
  const publicKey = parsed.username.trim()
  if (!publicKey || parsed.password) return null
  const hostname = parsed.hostname.toLowerCase()
  if (!hostname || BLOCKED_HOST_PATTERNS.some((re) => re.test(hostname))) return null
  const pathParts = parsed.pathname.split('/').filter(Boolean)
  const projectId = pathParts.pop()
  if (!projectId || !/^\d+$/.test(projectId)) return null
  const basePath = pathParts.length > 0 ? `/${pathParts.join('/')}` : ''
  const origin = `${parsed.protocol}//${parsed.host}${basePath}`
  const envelopeUrl = `${origin}/api/${projectId}/envelope/`
  if (!isSafeExternalAlertUrl(envelopeUrl)) return null
  return {
    dsn: trimmed,
    envelopeUrl,
    publicKey,
    projectId,
  }
}

export function resolveErrorAlertConfig(
  env: Record<string, string | undefined> = process.env,
): ErrorAlertConfig {
  const rawWebhook = (env.ALERT_WEBHOOK_URL || '').trim()
  const webhookUrl = isSafeExternalAlertUrl(rawWebhook) ? rawWebhook : null
  const sentry = parseSentryDsn(env.SENTRY_DSN)
  const environment =
    sanitizeAlertText(env.VERCEL_ENV || env.NODE_ENV || 'production', 32) || 'production'
  const cooldownRaw = Number(env.ALERT_COOLDOWN_MS)
  const cooldownMs =
    Number.isFinite(cooldownRaw) && cooldownRaw >= 0 ? Math.min(cooldownRaw, 3_600_000) : DEFAULT_COOLDOWN_MS
  return {
    webhookUrl,
    sentry,
    environment,
    cooldownMs,
  }
}

export function getObservabilityReadiness(
  env: Record<string, string | undefined> = process.env,
): ObservabilityReadiness {
  const plausibleConfigured = Boolean(env.VITE_PLAUSIBLE_DOMAIN?.trim())
  const ga4Configured = Boolean(env.VITE_GA_MEASUREMENT_ID?.trim())
  const gscMetaTokenConfigured = Boolean(env.VITE_GSC_VERIFICATION?.trim())
  const indexNowConfigured = resolveIndexNowConfig().enabled
  const alertCfg = resolveErrorAlertConfig(env)
  const databaseConfigured = Boolean((env.DATABASE_URL || env.APP_DATABASE_URL || '').trim())

  return {
    ga4Configured,
    plausibleConfigured,
    analyticsProvider: plausibleConfigured
      ? 'plausible'
      : ga4Configured
        ? 'ga4'
        : 'first-party-only',
    gscMetaTokenConfigured,
    indexNowConfigured,
    alertWebhookConfigured: Boolean(alertCfg.webhookUrl),
    sentryConfigured: Boolean(alertCfg.sentry),
    databaseConfigured,
  }
}

export function clearErrorAlertDedupeCache(): void {
  recentAlertTimestamps.clear()
}

function shouldThrottleAlert(key: string, cooldownMs: number, nowMs: number): boolean {
  if (cooldownMs <= 0) return false
  const prev = recentAlertTimestamps.get(key)
  if (prev !== undefined && nowMs - prev < cooldownMs) {
    return true
  }
  if (recentAlertTimestamps.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = recentAlertTimestamps.keys().next().value
    if (oldestKey !== undefined) {
      recentAlertTimestamps.delete(oldestKey)
    }
  }
  recentAlertTimestamps.set(key, nowMs)
  return false
}

async function postWithTimeout(
  url: string,
  headers: Record<string, string>,
  body: string,
  fetchImpl: typeof fetch,
): Promise<boolean> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ALERT_TIMEOUT_MS)
  try {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers,
      body,
      signal: controller.signal,
    })
    return res.ok
  } catch {
    return false
  } finally {
    clearTimeout(timer)
  }
}

export async function dispatchErrorAlert(
  input: ErrorAlertInput,
  options: {
    env?: Record<string, string | undefined>
    fetchImpl?: typeof fetch
    nowMs?: number
  } = {},
): Promise<ErrorAlertResult> {
  const env = options.env ?? process.env
  const cfg = resolveErrorAlertConfig(env)
  if (!cfg.webhookUrl && !cfg.sentry) {
    return {
      alerted: false,
      channels: [],
      skippedReason: 'unconfigured',
    }
  }

  const pagePath = sanitizeAlertText(input.pagePath, 120) || '/'
  const category = sanitizeAlertText(input.category, 60) || 'runtime'
  const errorCode = sanitizeAlertText(input.errorCode, 60) || 'RUNTIME_ERROR'
  const errorName = sanitizeAlertText(input.errorName, 80) || 'UnexpectedError'
  const correlationId = sanitizeAlertText(input.correlationId, 64) || 'unknown'
  const environment = sanitizeAlertText(input.environment, 32) || cfg.environment
  const nowMs = options.nowMs ?? Date.now()
  const dedupeKey = `${input.source}:${errorCode}:${errorName}:${pagePath}`

  if (shouldThrottleAlert(dedupeKey, cfg.cooldownMs, nowMs)) {
    return {
      alerted: false,
      channels: [],
      skippedReason: 'throttled',
    }
  }

  const fetchImpl = options.fetchImpl ?? fetch
  const channels: Array<'webhook' | 'sentry'> = []
  const isoTimestamp = new Date(nowMs).toISOString()

  const tasks: Promise<void>[] = []

  if (cfg.webhookUrl) {
    const webhookBody = JSON.stringify({
      text: `[CoVision ${environment}] ${input.severity.toUpperCase()} (${input.source}): ${errorCode} on ${pagePath}`,
      service: 'covision-web',
      environment,
      source: input.source,
      severity: input.severity,
      category,
      errorCode,
      errorName,
      pagePath,
      correlationId,
      timestamp: isoTimestamp,
    })
    tasks.push(
      postWithTimeout(
        cfg.webhookUrl,
        { 'Content-Type': 'application/json' },
        webhookBody,
        fetchImpl,
      ).then((ok) => {
        if (ok) channels.push('webhook')
      }),
    )
  }

  if (cfg.sentry) {
    const eventId = crypto.randomUUID().replace(/-/g, '')
    const eventPayload = JSON.stringify({
      event_id: eventId,
      timestamp: Math.floor(nowMs / 1000),
      platform: 'javascript',
      level: input.severity === 'warn' ? 'warning' : 'error',
      environment,
      message: `${input.source}:${errorCode} (${errorName})`,
      tags: {
        source: input.source,
        category,
        error_code: errorCode,
        page_path: pagePath,
        correlation_id: correlationId,
      },
    })
    const envelopeHeader = JSON.stringify({
      event_id: eventId,
      sent_at: isoTimestamp,
      dsn: cfg.sentry.dsn,
    })
    const itemHeader = JSON.stringify({
      type: 'event',
      content_type: 'application/json',
    })
    const envelopeBody = `${envelopeHeader}\n${itemHeader}\n${eventPayload}\n`
    const sentryAuth = `Sentry sentry_version=7, sentry_client=covision-web/1.0, sentry_key=${cfg.sentry.publicKey}`

    tasks.push(
      postWithTimeout(
        cfg.sentry.envelopeUrl,
        {
          'Content-Type': 'application/x-sentry-envelope',
          'X-Sentry-Auth': sentryAuth,
        },
        envelopeBody,
        fetchImpl,
      ).then((ok) => {
        if (ok) channels.push('sentry')
      }),
    )
  }

  await Promise.allSettled(tasks)

  writeStructuredLog(channels.length > 0 ? 'info' : 'warn', 'observability.error_alert_dispatched', {
    correlationId,
    source: input.source,
    errorCode,
    channels,
  })

  return {
    alerted: channels.length > 0,
    channels,
    ...(channels.length === 0 ? { skippedReason: 'delivery_failed' } : {}),
  }
}
