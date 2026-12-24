import {
  ANALYTICS_STORAGE_KEY,
  COOKIE_CONSENT_UPDATED_EVENT,
  detectBrowserPrivacySignal,
  hasCategoryConsent,
} from './cookie-consent'

export type AnalyticsEventName =
  | 'page_view'
  | 'lead_intent_selected'
  | 'lead_form_validation_error'
  | 'lead_form_submitted'
  | 'consultation_requested'
  | 'newsletter_subscribed'
  | 'service_engaged'
  | 'product_engaged'
  | 'product_demo_cta_clicked'
  | 'product_page_scroll_depth'
  | 'article_read'
  | 'cta_clicked'
  | 'recently_viewed_opened'
  | 'recently_viewed_clicked'
  | 'global_search_selected'
  | 'web_vital_reported'
  | 'client_error'

export type WebVitalMetricName = 'LCP' | 'INP' | 'CLS' | 'FCP' | 'TTFB'
export type WebVitalRating = 'good' | 'needs-improvement' | 'poor'

export type AnalyticsPrimitive = string | number | boolean

const ALLOWED_PROPERTY_KEYS = new Set([
  'intent',
  'field',
  'page_path',
  'product_slug',
  'service_slug',
  'category',
  'metric_name',
  'metric_value',
  'metric_rating',
  'result_count',
  'cta_location',
  'scroll_depth_pct',
  'source_channel',
  'replayed',
  'dedupe_key',
])

const PII_KEY_PATTERN = /(email|name|phone|mobile|address|message|token|secret|password|ip|cookie|user_id)/i
const DEDUPE_STORAGE_KEY = 'covision_analytics_dedupe_v1'
const inMemoryDedupeKeys = new Set<string>()

export const ANALYTICS_EVENT_DISPATCHED = 'covision:analytics-event'

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
    dataLayer?: unknown[]
    plausible?: (eventName: string, options?: { props?: Record<string, AnalyticsPrimitive> }) => void
    __covisionAnalyticsEvents?: Array<{
      event: AnalyticsEventName
      props: Record<string, AnalyticsPrimitive>
      ts: number
    }>
  }
}

export function isAnalyticsAllowed(): boolean {
  if (typeof window === 'undefined') return false
  const signals = detectBrowserPrivacySignal()
  if (signals.gpc || signals.dnt) return false
  return hasCategoryConsent('analytics')
}

export function sanitizeAnalyticsProperties(
  props?: Record<string, AnalyticsPrimitive | null | undefined>,
): Record<string, AnalyticsPrimitive> {
  if (!props) return {}
  const clean: Record<string, AnalyticsPrimitive> = {}
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined) continue
    if (PII_KEY_PATTERN.test(key) || !ALLOWED_PROPERTY_KEYS.has(key)) continue
    if (typeof value === 'string') {
      clean[key] = value.trim().slice(0, 120)
    } else if (typeof value === 'number' && Number.isFinite(value)) {
      clean[key] = Number(value.toFixed(4))
    } else if (typeof value === 'boolean') {
      clean[key] = value
    }
  }
  return clean
}

function hasRecordedDedupeKey(fullKey: string): boolean {
  if (inMemoryDedupeKeys.has(fullKey)) return true
  try {
    const raw = window.sessionStorage?.getItem(DEDUPE_STORAGE_KEY)
    if (!raw) return false
    const list = JSON.parse(raw) as unknown
    return Array.isArray(list) && list.includes(fullKey)
  } catch {
    return false
  }
}

function markRecordedDedupeKey(fullKey: string): void {
  inMemoryDedupeKeys.add(fullKey)
  if (inMemoryDedupeKeys.size > 200) {
    const first = inMemoryDedupeKeys.values().next().value
    if (first !== undefined) inMemoryDedupeKeys.delete(first)
  }
  try {
    const raw = window.sessionStorage?.getItem(DEDUPE_STORAGE_KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    const next = Array.isArray(parsed)
      ? [...parsed.filter((k) => typeof k === 'string' && k !== fullKey).slice(-149), fullKey]
      : [fullKey]
    window.sessionStorage?.setItem(DEDUPE_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Non-blocking when storage disabled
  }
}

/** Classifies vitals using target thresholds (LCP <= 2.5s, INP <= 200ms, CLS <= 0.1). */
export function rateWebVitalMetric(name: WebVitalMetricName, value: number): WebVitalRating {
  if (name === 'LCP') return value <= 2500 ? 'good' : value <= 4000 ? 'needs-improvement' : 'poor'
  if (name === 'INP') return value <= 200 ? 'good' : value <= 500 ? 'needs-improvement' : 'poor'
  if (name === 'CLS') return value <= 0.1 ? 'good' : value <= 0.25 ? 'needs-improvement' : 'poor'
  if (name === 'FCP') return value <= 1800 ? 'good' : value <= 3000 ? 'needs-improvement' : 'poor'
  return value <= 800 ? 'good' : value <= 1800 ? 'needs-improvement' : 'poor'
}

export function trackAnalyticsEvent(
  event: AnalyticsEventName,
  properties?: Record<string, AnalyticsPrimitive | null | undefined>,
  options?: { dedupeKey?: string | null },
): boolean {
  if (!isAnalyticsAllowed()) return false
  if (properties?.replayed === true) return false

  const dedupeKey = options?.dedupeKey?.trim() || null
  if (dedupeKey) {
    const scopedKey = `${event}:${dedupeKey}`
    if (hasRecordedDedupeKey(scopedKey)) {
      return false
    }
    markRecordedDedupeKey(scopedKey)
  }

  const safeProps = sanitizeAnalyticsProperties({
    ...properties,
    ...(dedupeKey ? { dedupe_key: dedupeKey } : {}),
  })
  const record = { event, props: safeProps, ts: Date.now() }

  try {
    const queue = Array.isArray(window.__covisionAnalyticsEvents)
      ? window.__covisionAnalyticsEvents
      : []
    window.__covisionAnalyticsEvents = [...queue.slice(-49), record]

    const storedRaw = window.localStorage.getItem(ANALYTICS_STORAGE_KEY)
    const parsed = storedRaw
      ? (JSON.parse(storedRaw) as {
          pageViews?: number
          paths?: string[]
          vitals?: Record<string, { value: number; rating: WebVitalRating }>
        })
      : {}
    if (event === 'web_vital_reported' && typeof safeProps.metric_name === 'string' && typeof safeProps.metric_value === 'number') {
      parsed.vitals = {
        ...(parsed.vitals || {}),
        [safeProps.metric_name]: {
          value: safeProps.metric_value,
          rating: (safeProps.metric_rating as WebVitalRating) || 'good',
        },
      }
      window.localStorage.setItem(ANALYTICS_STORAGE_KEY, JSON.stringify({ ...parsed, updatedAt: Date.now() }))
    }

    if (typeof window.plausible === 'function') {
      window.plausible(event, { props: safeProps })
    } else if (typeof window.gtag === 'function') {
      window.gtag('event', event, safeProps)
    }
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function' && typeof Blob !== 'undefined') {
      const payload = new Blob([JSON.stringify({ event, props: safeProps })], {
        type: 'application/json',
      })
      navigator.sendBeacon('/api/telemetry', payload)
    }
    window.dispatchEvent(new CustomEvent(ANALYTICS_EVENT_DISPATCHED, { detail: record }))
    return true
  } catch {
    return false
  }
}

export function resetAnalyticsDedupeForTesting(): void {
  inMemoryDedupeKeys.clear()
}

let cwvsInitialized = false

/** Starts passive real-device Core Web Vitals measurement when analytics consent is active. */
export function initCoreWebVitalsObserver(): () => void {
  if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') {
    return () => {}
  }

  let lcpValue = 0
  let clsValue = 0
  let inpValue = 0
  let flushed = false
  const observers: PerformanceObserver[] = []

  const flushVitals = () => {
    if (flushed || !isAnalyticsAllowed()) return
    flushed = true
    const pagePath = window.location.pathname || '/'
    if (lcpValue > 0) {
      trackAnalyticsEvent('web_vital_reported', {
        metric_name: 'LCP',
        metric_value: lcpValue,
        metric_rating: rateWebVitalMetric('LCP', lcpValue),
        page_path: pagePath,
      })
    }
    trackAnalyticsEvent('web_vital_reported', {
      metric_name: 'CLS',
      metric_value: clsValue,
      metric_rating: rateWebVitalMetric('CLS', clsValue),
      page_path: pagePath,
    })
    if (inpValue > 0) {
      trackAnalyticsEvent('web_vital_reported', {
        metric_name: 'INP',
        metric_value: inpValue,
        metric_rating: rateWebVitalMetric('INP', inpValue),
        page_path: pagePath,
      })
    }
  }

  const startObservers = () => {
    if (cwvsInitialized || !isAnalyticsAllowed()) return
    cwvsInitialized = true

    try {
      const lcpObs = new PerformanceObserver((list) => {
        const entries = list.getEntries()
        const last = entries[entries.length - 1]
        if (last) lcpValue = Math.round(last.startTime)
      })
      lcpObs.observe({ type: 'largest-contentful-paint', buffered: true })
      observers.push(lcpObs)
    } catch {
      // Unsupported browser metric
    }

    try {
      const clsObs = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<
          PerformanceEntry & { value?: number; hadRecentInput?: boolean }
        >) {
          if (!entry.hadRecentInput && typeof entry.value === 'number') {
            clsValue += entry.value
          }
        }
      })
      clsObs.observe({ type: 'layout-shift', buffered: true })
      observers.push(clsObs)
    } catch {
      // Unsupported browser metric
    }

    try {
      const inpObs = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<
          PerformanceEntry & { duration?: number; interactionId?: number }
        >) {
          if (
            typeof entry.interactionId === 'number' &&
            entry.interactionId > 0 &&
            typeof entry.duration === 'number' &&
            entry.duration > 0 &&
            entry.duration > inpValue
          ) {
            inpValue = Math.round(entry.duration)
          }
        }
      })
      inpObs.observe({
        type: 'event',
        buffered: true,
        durationThreshold: 16,
      } as PerformanceObserverInit)
      observers.push(inpObs)
    } catch {
      // Unsupported browser metric
    }
  }

  startObservers()

  const onVisibilityChange = () => {
    if (document.visibilityState === 'hidden') flushVitals()
  }
  const onConsentUpdated = () => {
    startObservers()
  }

  document.addEventListener('visibilitychange', onVisibilityChange)
  window.addEventListener('pagehide', flushVitals)
  window.addEventListener(COOKIE_CONSENT_UPDATED_EVENT, onConsentUpdated)

  return () => {
    document.removeEventListener('visibilitychange', onVisibilityChange)
    window.removeEventListener('pagehide', flushVitals)
    window.removeEventListener(COOKIE_CONSENT_UPDATED_EVENT, onConsentUpdated)
    for (const obs of observers) {
      obs.disconnect()
    }
    cwvsInitialized = false
  }
}

/**
 * Operational zero-PII client exception telemetry (no cookies, no user IDs, no raw stack text).
 */
export function reportRuntimeError(
  category: 'error_boundary' | 'runtime_error' | 'unhandledrejection',
  error: unknown,
): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false
  const rawName =
    error instanceof Error
      ? error.name || 'Error'
      : typeof error === 'string'
        ? error.slice(0, 40)
        : 'UnknownError'
  const safeField = rawName.replace(/[^a-zA-Z0-9_.:-]/g, '_').slice(0, 56) || 'Error'
  const pagePath = (window.location?.pathname || '/').slice(0, 120)

  try {
    if (typeof navigator.sendBeacon === 'function' && typeof Blob !== 'undefined') {
      const body = JSON.stringify({
        event: 'client_error',
        props: { category, field: safeField, page_path: pagePath },
      })
      return navigator.sendBeacon('/api/telemetry', new Blob([body], { type: 'application/json' }))
    }
  } catch {
    return false
  }
  return false
}

let externalSdksInitialized = false

/**
 * Loads a single approved external analytics provider (Plausible recommended primary; GA4 fallback only
 * if Plausible is unconfigured) strictly when analytics consent is granted and GPC/DNT are inactive.
 */
export function initExternalAnalyticsSdks(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {}

  const maybeLoad = () => {
    if (externalSdksInitialized || !isAnalyticsAllowed()) return
    const plausibleDomain = import.meta.env?.VITE_PLAUSIBLE_DOMAIN?.trim()
    const gaId = import.meta.env?.VITE_GA_MEASUREMENT_ID?.trim()
    if (!plausibleDomain && !gaId) return

    externalSdksInitialized = true
    if (plausibleDomain) {
      if (!document.querySelector('script[data-covision-plausible]')) {
        const s = document.createElement('script')
        s.defer = true
        s.dataset.domain = plausibleDomain
        s.dataset.covisionPlausible = 'true'
        s.src = 'https://plausible.io/js/script.js'
        document.head.appendChild(s)
      }
      return
    }

    if (gaId && /^G-[A-Z0-9]+$/i.test(gaId) && !document.querySelector('script[data-covision-ga]')) {
      const s = document.createElement('script')
      s.async = true
      s.dataset.covisionGa = 'true'
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`
      document.head.appendChild(s)
      window.dataLayer = window.dataLayer || []
      window.gtag = function gtag(...args: unknown[]) {
        window.dataLayer?.push(args)
      }
      window.gtag('js', new Date())
      window.gtag('config', gaId, { anonymize_ip: true })
    }
  }

  maybeLoad()
  window.addEventListener(COOKIE_CONSENT_UPDATED_EVENT, maybeLoad)
  return () => {
    window.removeEventListener(COOKIE_CONSENT_UPDATED_EVENT, maybeLoad)
  }
}
