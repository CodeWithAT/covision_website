export type CookieCategory = 'necessary' | 'functional' | 'analytics' | 'marketing'
export type ConsentSource = 'accept_all' | 'reject_optional' | 'custom'

export interface CookieConsentPreferences {
  version: string
  updatedAt: string
  expiresAt: string
  necessary: true
  functional: boolean
  analytics: boolean
  marketing: boolean
  source?: ConsentSource
}

export interface CookieDeclarationItem {
  name: string
  category: CookieCategory
  categoryLabel: string
  purpose: string
  duration: string
  storage: string
}

export interface BrowserPrivacySignal {
  gpc: boolean
  dnt: boolean
}

export const COOKIE_CONSENT_STORAGE_KEY = 'covision_cookie_consent_v1'
export const COOKIE_CONSENT_COOKIE_NAME = 'covision_cookie_consent'
export const ANALYTICS_COOKIE_NAME = '_covision_analytics'
export const ANALYTICS_STORAGE_KEY = 'covision_analytics_session'
export const MARKETING_COOKIE_NAME = '_covision_campaign'
export const MARKETING_STORAGE_KEY = 'covision_marketing_attribution'
export const RECENTLY_VIEWED_COOKIE_CLEAR_KEYS = ['covision_recently_viewed_v1']

export const COOKIE_CONSENT_VERSION = '2026.1'
export const COOKIE_CONSENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 180
export const COOKIE_CONSENT_UPDATED_EVENT = 'covision:cookie-consent-updated'
export const COOKIE_PREFERENCES_OPEN_EVENT = 'covision:open-cookie-preferences'
export const COOKIE_BANNER_VISIBILITY_EVENT = 'covision:cookie-bar-visibility'

export const COOKIE_DECLARATION_INVENTORY: CookieDeclarationItem[] = [
  {
    name: COOKIE_CONSENT_COOKIE_NAME,
    category: 'necessary',
    categoryLabel: 'Strictly Necessary',
    purpose: 'Stores your privacy consent selections across visits.',
    duration: '180 days',
    storage: 'Cookie & LocalStorage',
  },
  {
    name: 'covision_preview_sid / covision_admin_sid',
    category: 'necessary',
    categoryLabel: 'Strictly Necessary',
    purpose: 'Secures form submissions, admin preview sessions, and CSRF protection.',
    duration: 'Session (HttpOnly)',
    storage: 'HTTP Cookie',
  },
  {
    name: 'covision_recently_viewed_v1',
    category: 'functional',
    categoryLabel: 'Functional',
    purpose: 'Remembers up to 5 recently explored non-sensitive pages locally with automatic 24-hour cleanup.',
    duration: '24 hours (Auto-Cleaned)',
    storage: 'LocalStorage',
  },
  {
    name: ANALYTICS_COOKIE_NAME,
    category: 'analytics',
    categoryLabel: 'Analytics',
    purpose: 'Measures anonymous page navigation and loading performance (opt-in only).',
    duration: '30 days',
    storage: 'First-Party Cookie & Storage',
  },
  {
    name: MARKETING_COOKIE_NAME,
    category: 'marketing',
    categoryLabel: 'Marketing',
    purpose: 'Remembers referral UTM campaign tags when visiting from partner links (opt-in only).',
    duration: '30 days',
    storage: 'First-Party Cookie & Storage',
  },
]

declare global {
  interface Window {
    __covisionConsent?: {
      necessary: 'granted'
      functional: 'granted' | 'denied'
      analytics: 'granted' | 'denied'
      marketing: 'granted' | 'denied'
      security_storage: 'granted'
      functionality_storage: 'granted' | 'denied'
      personalization_storage: 'granted' | 'denied'
      analytics_storage: 'granted' | 'denied'
      ad_storage: 'granted' | 'denied'
      gpc: boolean
      version: string
    }
  }
}

export function detectBrowserPrivacySignal(): BrowserPrivacySignal {
  if (typeof navigator === 'undefined') {
    return { gpc: false, dnt: false }
  }
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string }
  const gpc = Boolean(nav.globalPrivacyControl)
  const dntRaw =
    nav.doNotTrack ||
    (typeof window !== 'undefined'
      ? (window as Window & { doNotTrack?: string }).doNotTrack
      : undefined) ||
    nav.msDoNotTrack
  const dnt = dntRaw === '1' || dntRaw === 'yes'
  return { gpc, dnt }
}

function getCookieSecuritySuffix(): string {
  if (typeof window !== 'undefined' && window.location.protocol === 'https:') {
    return '; Secure'
  }
  return ''
}

function readBrowserCookieValue(name: string): string | null {
  if (typeof document === 'undefined' || !document.cookie) return null
  const parts = document.cookie.split(';')
  for (const part of parts) {
    const trimmed = part.trim()
    if (!trimmed.startsWith(`${name}=`)) continue
    return trimmed.slice(name.length + 1)
  }
  return null
}

function writeFirstPartyCookie(name: string, value: string, maxAgeSeconds: number): void {
  if (typeof document === 'undefined') return
  const encoded = encodeURIComponent(value)
  document.cookie = `${name}=${encoded}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax${getCookieSecuritySuffix()}`
}

function deleteFirstPartyCookie(name: string): void {
  if (typeof document === 'undefined') return
  document.cookie = `${name}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax${getCookieSecuritySuffix()}`
}

function isConsentExpiredOrStale(record: Partial<CookieConsentPreferences>): boolean {
  if (record.version && record.version !== COOKIE_CONSENT_VERSION) return true
  if (typeof record.expiresAt === 'string') {
    const expiryMs = Date.parse(record.expiresAt)
    if (!Number.isNaN(expiryMs) && Date.now() > expiryMs) return true
  }
  return false
}

export function readCookieConsent(): CookieConsentPreferences | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CookieConsentPreferences>
      if (
        typeof parsed.functional === 'boolean' &&
        typeof parsed.analytics === 'boolean' &&
        typeof parsed.marketing === 'boolean' &&
        !isConsentExpiredOrStale(parsed)
      ) {
        const updatedAt =
          typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString()
        const expiresAt =
          typeof parsed.expiresAt === 'string'
            ? parsed.expiresAt
            : new Date(Date.now() + COOKIE_CONSENT_MAX_AGE_SECONDS * 1000).toISOString()
        return {
          version: COOKIE_CONSENT_VERSION,
          updatedAt,
          expiresAt,
          necessary: true,
          functional: parsed.functional,
          analytics: parsed.analytics,
          marketing: parsed.marketing,
          source: parsed.source,
        }
      }
      window.localStorage.removeItem(COOKIE_CONSENT_STORAGE_KEY)
    }

    // Fallback to document.cookie if localStorage was cleared cleanly
    const cookieRaw = readBrowserCookieValue(COOKIE_CONSENT_COOKIE_NAME)
    if (cookieRaw) {
      const decoded = JSON.parse(decodeURIComponent(cookieRaw)) as {
        v?: string
        f?: number
        a?: number
        m?: number
        u?: string
        e?: string
        s?: ConsentSource
      }
      if (
        typeof decoded.f === 'number' &&
        typeof decoded.a === 'number' &&
        typeof decoded.m === 'number'
      ) {
        const hydrated: CookieConsentPreferences = {
          version: decoded.v || COOKIE_CONSENT_VERSION,
          updatedAt: decoded.u || new Date().toISOString(),
          expiresAt:
            decoded.e || new Date(Date.now() + COOKIE_CONSENT_MAX_AGE_SECONDS * 1000).toISOString(),
          necessary: true,
          functional: decoded.f === 1,
          analytics: decoded.a === 1,
          marketing: decoded.m === 1,
          source: decoded.s,
        }
        if (!isConsentExpiredOrStale(hydrated)) {
          window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(hydrated))
          return hydrated
        }
        deleteFirstPartyCookie(COOKIE_CONSENT_COOKIE_NAME)
      }
    }
    return null
  } catch {
    return null
  }
}

export function syncConsentRuntimeState(consent: CookieConsentPreferences | null): void {
  if (typeof window === 'undefined') return
  const signals = detectBrowserPrivacySignal()
  const functionalGranted = consent?.functional === true
  const analyticsGranted = consent?.analytics === true && !signals.gpc
  const marketingGranted = consent?.marketing === true && !signals.gpc

  window.__covisionConsent = {
    necessary: 'granted',
    functional: functionalGranted ? 'granted' : 'denied',
    analytics: analyticsGranted ? 'granted' : 'denied',
    marketing: marketingGranted ? 'granted' : 'denied',
    security_storage: 'granted',
    functionality_storage: functionalGranted ? 'granted' : 'denied',
    personalization_storage: functionalGranted ? 'granted' : 'denied',
    analytics_storage: analyticsGranted ? 'granted' : 'denied',
    ad_storage: marketingGranted ? 'granted' : 'denied',
    gpc: signals.gpc,
    version: COOKIE_CONSENT_VERSION,
  }
}

export function enforceCookieCategoryRules(consent: CookieConsentPreferences | null): void {
  if (typeof window === 'undefined') return
  const signals = detectBrowserPrivacySignal()
  const allowAnalytics = Boolean(consent?.analytics && !signals.gpc)
  const allowMarketing = Boolean(consent?.marketing && !signals.gpc)
  try {
    if (consent && !consent.functional) {
      for (const key of RECENTLY_VIEWED_COOKIE_CLEAR_KEYS) {
        window.localStorage.removeItem(key)
        window.sessionStorage.removeItem(key)
      }
    }

    if (!allowAnalytics) {
      window.localStorage.removeItem(ANALYTICS_STORAGE_KEY)
      deleteFirstPartyCookie(ANALYTICS_COOKIE_NAME)
    }

    if (!allowMarketing) {
      window.localStorage.removeItem(MARKETING_STORAGE_KEY)
      deleteFirstPartyCookie(MARKETING_COOKIE_NAME)
    }
  } catch {
    // Ignore restricted storage exceptions cleanly
  }
}

export function syncRouteConsentEffects(pathname: string, search = ''): void {
  if (typeof window === 'undefined') return
  const consent = readCookieConsent()
  const signals = detectBrowserPrivacySignal()
  syncConsentRuntimeState(consent)
  enforceCookieCategoryRules(consent)

  if (!consent) return

  if (consent.analytics && !signals.gpc) {
    try {
      const existingRaw = window.localStorage.getItem(ANALYTICS_STORAGE_KEY)
      const parsed = existingRaw
        ? (JSON.parse(existingRaw) as { pageViews?: number; paths?: string[] })
        : {}
      const pageViews = typeof parsed.pageViews === 'number' ? parsed.pageViews + 1 : 1
      const paths = Array.isArray(parsed.paths) ? parsed.paths : []
      const cleanPath = pathname || '/'
      const nextPaths = [cleanPath, ...paths.filter((p) => p !== cleanPath)].slice(0, 10)
      const payload = { pageViews, paths: nextPaths, updatedAt: Date.now() }
      window.localStorage.setItem(ANALYTICS_STORAGE_KEY, JSON.stringify(payload))
      writeFirstPartyCookie(
        ANALYTICS_COOKIE_NAME,
        JSON.stringify({ pv: pageViews, lp: cleanPath }),
        60 * 60 * 24 * 30,
      )
    } catch {
      // Ignore storage quota exceptions
    }
  }

  if (consent.marketing && !signals.gpc && search) {
    try {
      const params = new URLSearchParams(search)
      const utmSource = params.get('utm_source')
      const utmMedium = params.get('utm_medium')
      const utmCampaign = params.get('utm_campaign')
      const ref = params.get('ref')
      if (utmSource || utmMedium || utmCampaign || ref) {
        const attribution = {
          utmSource: utmSource || undefined,
          utmMedium: utmMedium || undefined,
          utmCampaign: utmCampaign || undefined,
          ref: ref || undefined,
          capturedAt: new Date().toISOString(),
        }
        window.localStorage.setItem(MARKETING_STORAGE_KEY, JSON.stringify(attribution))
        writeFirstPartyCookie(
          MARKETING_COOKIE_NAME,
          JSON.stringify(attribution),
          60 * 60 * 24 * 30,
        )
      }
    } catch {
      // Ignore invalid query string exceptions
    }
  }
}

export function hasCategoryConsent(category: CookieCategory): boolean {
  if (category === 'necessary') return true
  const consent = readCookieConsent()
  if (!consent) return false
  if ((category === 'analytics' || category === 'marketing') && detectBrowserPrivacySignal().gpc) {
    return false
  }
  return Boolean(consent[category])
}

export function saveCookieConsent(input: {
  functional: boolean
  analytics: boolean
  marketing: boolean
  source?: ConsentSource
}): CookieConsentPreferences {
  const now = new Date()
  const expires = new Date(now.getTime() + COOKIE_CONSENT_MAX_AGE_SECONDS * 1000)
  const record: CookieConsentPreferences = {
    version: COOKIE_CONSENT_VERSION,
    updatedAt: now.toISOString(),
    expiresAt: expires.toISOString(),
    necessary: true,
    functional: Boolean(input.functional),
    analytics: Boolean(input.analytics),
    marketing: Boolean(input.marketing),
    source: input.source,
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(record))
      writeFirstPartyCookie(
        COOKIE_CONSENT_COOKIE_NAME,
        JSON.stringify({
          v: record.version,
          f: record.functional ? 1 : 0,
          a: record.analytics ? 1 : 0,
          m: record.marketing ? 1 : 0,
          u: record.updatedAt,
          e: record.expiresAt,
          s: record.source,
        }),
        COOKIE_CONSENT_MAX_AGE_SECONDS,
      )
      syncRouteConsentEffects(window.location.pathname, window.location.search)
      window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_UPDATED_EVENT, { detail: record }))
    } catch {
      // Ignore storage quota or private browsing errors gracefully
    }
  }
  return record
}

export function openCookiePreferences(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(COOKIE_PREFERENCES_OPEN_EVENT))
  }
}

export function notifyCookieBarVisibility(visible: boolean): void {
  if (typeof window === 'undefined') return
  document.body.dataset.cookieBarVisible = visible ? 'true' : 'false'
  window.dispatchEvent(
    new CustomEvent(COOKIE_BANNER_VISIBILITY_EVENT, { detail: { visible } }),
  )
}
