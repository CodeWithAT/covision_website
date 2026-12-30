import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi, afterEach } from 'vitest'
import {
  isAnalyticsAllowed,
  rateWebVitalMetric,
  reportRuntimeError,
  sanitizeAnalyticsProperties,
  trackAnalyticsEvent,
} from '../src/lib/analytics'
import {
  ANALYTICS_STORAGE_KEY,
  COOKIE_CONSENT_STORAGE_KEY,
  hasCategoryConsent,
  MARKETING_STORAGE_KEY,
  syncRouteConsentEffects,
} from '../src/lib/cookie-consent'
import { TelemetryEventSchema } from '../src/routes/api/telemetry'
import { getObservabilityReadiness } from '../src/server/observability/error-alerts'

describe('Consent-Gated Analytics & Real-Device CWV Helpers (Roadmap Sec 12, 16, 18.14)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('scrubs PII keys and enforces whitelisted scalar properties only', () => {
    const clean = sanitizeAnalyticsProperties({
      intent: 'demo',
      product_slug: 'cocommerce',
      metric_value: 1420.123456,
      // PII fields that must NEVER be forwarded
      email: 'buyer@secret.example',
      workEmail: 'buyer@secret.example',
      fullName: 'Confidential Name',
      phone: '+91-9999999999',
      message: 'Private project notes',
      ip: '203.0.113.10',
      arbitraryExtraKey: 'should-drop',
    })

    expect(clean).toEqual({
      intent: 'demo',
      product_slug: 'cocommerce',
      metric_value: 1420.1235,
    })
    expect(Object.keys(clean)).not.toContain('email')
    expect(Object.keys(clean)).not.toContain('fullName')
    expect(Object.keys(clean)).not.toContain('phone')
    expect(Object.keys(clean)).not.toContain('message')
    expect(Object.keys(clean)).not.toContain('arbitraryExtraKey')
  })

  it('classifies LCP, INP, and CLS metrics against Roadmap Section 12 good thresholds', () => {
    expect(rateWebVitalMetric('LCP', 2200)).toBe('good')
    expect(rateWebVitalMetric('LCP', 2800)).toBe('needs-improvement')
    expect(rateWebVitalMetric('LCP', 4500)).toBe('poor')

    expect(rateWebVitalMetric('INP', 120)).toBe('good')
    expect(rateWebVitalMetric('INP', 250)).toBe('needs-improvement')
    expect(rateWebVitalMetric('INP', 600)).toBe('poor')

    expect(rateWebVitalMetric('CLS', 0.05)).toBe('good')
    expect(rateWebVitalMetric('CLS', 0.15)).toBe('needs-improvement')
    expect(rateWebVitalMetric('CLS', 0.3)).toBe('poor')
  })

  it('blocks analytics when running without browser window consent or when GPC/DNT is enabled', () => {
    expect(isAnalyticsAllowed()).toBe(false)
    expect(trackAnalyticsEvent('lead_form_submitted', { intent: 'project' })).toBe(false)

    // Mock window + navigator with GPC=true and granted storage: must still block
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () =>
          JSON.stringify({
            version: '2026.1',
            functional: true,
            analytics: true,
            marketing: false,
          }),
      },
      location: { protocol: 'https:', pathname: '/' },
      dispatchEvent: vi.fn(),
    })
    vi.stubGlobal('navigator', { globalPrivacyControl: true, doNotTrack: null })

    expect(isAnalyticsAllowed()).toBe(false)
    expect(trackAnalyticsEvent('page_view', { page_path: '/' })).toBe(false)
  })

  it('BUG-01: enforces Global Privacy Control across cookie consent effects and storage cleanup', () => {
    const store = new Map<string, string>([
      [
        COOKIE_CONSENT_STORAGE_KEY,
        JSON.stringify({
          version: '2026.1',
          functional: true,
          analytics: true,
          marketing: true,
        }),
      ],
      [ANALYTICS_STORAGE_KEY, JSON.stringify({ pageViews: 3, paths: ['/'] })],
      [MARKETING_STORAGE_KEY, JSON.stringify({ utmSource: 'stale' })],
    ])
    const cookieWrites: string[] = []
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v)
        },
        removeItem: (k: string) => {
          store.delete(k)
        },
      },
      sessionStorage: {
        getItem: () => null,
        setItem: vi.fn(),
        removeItem: vi.fn(),
      },
      location: { protocol: 'https:', pathname: '/services', search: '?utm_source=partner' },
      dispatchEvent: vi.fn(),
    })
    vi.stubGlobal('document', {
      get cookie() {
        return ''
      },
      set cookie(val: string) {
        cookieWrites.push(val)
      },
    })
    vi.stubGlobal('navigator', { globalPrivacyControl: true, doNotTrack: null })

    expect(hasCategoryConsent('necessary')).toBe(true)
    expect(hasCategoryConsent('functional')).toBe(true)
    expect(hasCategoryConsent('analytics')).toBe(false)
    expect(hasCategoryConsent('marketing')).toBe(false)

    syncRouteConsentEffects('/services', '?utm_source=partner&utm_campaign=launch')
    expect(store.has(ANALYTICS_STORAGE_KEY)).toBe(false)
    expect(store.has(MARKETING_STORAGE_KEY)).toBe(false)
    expect(cookieWrites.some((c) => c.startsWith('_covision_analytics=') && c.includes('Max-Age=0'))).toBe(true)
    expect(cookieWrites.some((c) => c.startsWith('_covision_campaign=') && c.includes('Max-Age=0'))).toBe(true)
    expect(cookieWrites.some((c) => c.startsWith('_covision_analytics=') && !c.includes('Max-Age=0'))).toBe(false)
    expect(cookieWrites.some((c) => c.startsWith('_covision_campaign=') && !c.includes('Max-Age=0'))).toBe(false)
  })

  it('forwards zero-PII events via sendBeacon when analytics consent is granted and validates telemetry schema', () => {
    const sendBeacon = vi.fn().mockReturnValue(true)
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) =>
          k === 'covision_cookie_consent_v1'
            ? JSON.stringify({
                version: '2026.1',
                functional: true,
                analytics: true,
                marketing: false,
              })
            : null,
        setItem: vi.fn(),
      },
      location: { protocol: 'https:', pathname: '/contact' },
      dispatchEvent: vi.fn(),
    })
    vi.stubGlobal('navigator', {
      globalPrivacyControl: false,
      doNotTrack: null,
      sendBeacon,
    })

    const tracked = trackAnalyticsEvent('web_vital_reported', {
      metric_name: 'INP',
      metric_value: 84,
      metric_rating: 'good',
      page_path: '/contact',
      email: 'should-be-stripped@example.com',
    })
    expect(tracked).toBe(true)
    expect(sendBeacon).toHaveBeenCalledTimes(1)
    expect(sendBeacon.mock.calls[0]?.[0]).toBe('/api/telemetry')

    expect(
      TelemetryEventSchema.safeParse({
        event: 'web_vital_reported',
        props: { metric_name: 'INP', metric_value: 84, metric_rating: 'good', page_path: '/contact' },
      }).success,
    ).toBe(true)
    expect(
      TelemetryEventSchema.safeParse({
        event: 'web_vital_reported',
        props: { email: 'leak@example.com' },
      }).success,
    ).toBe(false)

    expect(
      TelemetryEventSchema.safeParse({
        event: 'client_error',
        props: { category: 'error_boundary', field: 'TypeError', page_path: '/contact' },
      }).success,
    ).toBe(true)

    expect(reportRuntimeError('error_boundary', new TypeError('Secret email@test.com crashed'))).toBe(true)
    expect(sendBeacon).toHaveBeenCalledTimes(2)
  })

  it('supports zero-PII product scroll depth and lead attribution fields while rejecting invalid or PII values (Roadmap Sec 16)', () => {
    const clean = sanitizeAnalyticsProperties({
      intent: 'demo',
      page_path: '/contact',
      service_slug: 'ai-automation',
      product_slug: 'multi-tenant-crm',
      source_channel: 'linkedin',
      scroll_depth_pct: 75,
      cta_location: 'saas_detail_overview',
      email: 'must-not-pass@example.com',
    })
    expect(clean).toEqual({
      intent: 'demo',
      page_path: '/contact',
      service_slug: 'ai-automation',
      product_slug: 'multi-tenant-crm',
      source_channel: 'linkedin',
      scroll_depth_pct: 75,
      cta_location: 'saas_detail_overview',
    })

    expect(
      TelemetryEventSchema.safeParse({
        event: 'product_page_scroll_depth',
        props: {
          product_slug: 'multi-tenant-crm',
          page_path: '/saas/multi-tenant-crm',
          scroll_depth_pct: 75,
        },
      }).success,
    ).toBe(true)

    expect(
      TelemetryEventSchema.safeParse({
        event: 'product_page_scroll_depth',
        props: { scroll_depth_pct: 150 },
      }).success,
    ).toBe(false)

    expect(
      TelemetryEventSchema.safeParse({
        event: 'lead_form_submitted',
        props: {
          intent: 'project',
          page_path: '/contact',
          service_slug: 'software-engineering',
          source_channel: 'direct',
          replayed: false,
        },
      }).success,
    ).toBe(true)
  })

  it('reports honest observability & Search Console readiness and wires admin funnel breakdown', () => {
    expect(
      getObservabilityReadiness({
        VITE_PLAUSIBLE_DOMAIN: '',
        VITE_GA_MEASUREMENT_ID: '',
        VITE_GSC_VERIFICATION: '',
        ALERT_WEBHOOK_URL: '',
        SENTRY_DSN: '',
        DATABASE_URL: '',
      }),
    ).toMatchObject({
      analyticsProvider: 'first-party-only',
      ga4Configured: false,
      plausibleConfigured: false,
      gscMetaTokenConfigured: false,
      alertWebhookConfigured: false,
      sentryConfigured: false,
      databaseConfigured: false,
    })

    expect(
      getObservabilityReadiness({
        VITE_PLAUSIBLE_DOMAIN: 'covisioninfotech.com',
        VITE_GSC_VERIFICATION: 'gsc-token-123',
        ALERT_WEBHOOK_URL: 'https://hooks.slack.com/services/T1/B1/S1',
        SENTRY_DSN: 'https://pub@o1.ingest.sentry.io/123',
        DATABASE_URL: 'postgres://localhost/db',
      }),
    ).toMatchObject({
      analyticsProvider: 'plausible',
      plausibleConfigured: true,
      gscMetaTokenConfigured: true,
      alertWebhookConfigured: true,
      sentryConfigured: true,
      databaseConfigured: true,
    })

    const analyticsService = fs.readFileSync(
      path.resolve(__dirname, '../src/server/admin/analytics-service.ts'),
      'utf8',
    )
    expect(analyticsService).toContain('completionRatePercent')
    expect(analyticsService).toContain('serviceBreakdown')
    expect(analyticsService).toContain('sourceBreakdown')
    expect(analyticsService).toContain('recentClientErrors')

    const adminUi = fs.readFileSync(
      path.resolve(__dirname, '../src/components/admin/AnalyticsSearchSection.tsx'),
      'utf8',
    )
    expect(adminUi).toContain('Telemetry, Search Console &amp; Alerting Readiness Matrix')
    expect(adminUi).toContain('Lead Attribution by Service &amp; Channel')
    expect(adminUi).toContain('Recent Zero-PII Runtime Exceptions')
  })
})
