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
  | 'product_demo_cta_clicked'
  | 'recently_viewed_opened'
  | 'recently_viewed_clicked'
  | 'global_search_selected'
  | 'web_vital_reported'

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
  'replayed',
])

const PII_KEY_PATTERN = /(email|name|phone|mobile|address|message|token|secret|password|ip|cookie|user_id)/i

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

/** Classifies vitals using Roadmap Section 12 target thresholds (LCP <= 2.5s, INP <= 200ms, CLS <= 0.1). */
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
): boolean {
  if (!isAnalyticsAllowed()) return false

  const safeProps = sanitizeAnalyticsProperties(properties)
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

    if (typeof window.gtag === 'function') {
      window.gtag('event', event, safeProps)
    }
    if (typeof window.plausible === 'function') {
      window.plausible(event, { props: safeProps })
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
          PerformanceEntry & { duration?: number }
        >) {
          if (typeof entry.duration === 'number' && entry.duration > inpValue) {
            inpValue = Math.round(entry.duration)
          }
        }
      })
      inpObs.observe({ type: 'event', buffered: true })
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
