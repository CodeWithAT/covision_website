import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { serializeJsonLdSafe } from '@covision/shared'
import {
  buildCanonicalUrl,
  buildHeadMeta,
  buildOrganizationSchema,
  buildWebPageSchema,
  buildWebSiteSchema,
  formatIso8601Duration,
  resolveCanonicalBaseUrl,
} from '../src/lib/seo'
import {
  buildPaginatedSeoPaths,
  paginateItems,
  parsePageSearchParam,
  validateOptionalPageSearch,
} from '../src/lib/pagination'
import {
  buildRobotsTxtContent,
  parseBooleanEnvFlag,
} from '../src/routes/robots[.]txt'
import {
  buildIndexNowTargetUrls,
  resolveIndexNowConfig,
  submitIndexNowUrls,
} from '../src/server/seo/indexnow'
import {
  initExternalAnalyticsSdks,
  resetAnalyticsDedupeForTesting,
  sanitizeAnalyticsProperties,
  trackAnalyticsEvent,
} from '../src/lib/analytics'
import { COOKIE_CONSENT_COOKIE_NAME } from '../src/lib/cookie-consent'

describe('Phase 7 SEO Helpers, Canonicals & Pagination', () => {
  it('normalizes canonical base URLs and builds absolute canonical/meta tags', () => {
    expect(resolveCanonicalBaseUrl(null)).toBe('https://covisioninfotech.com')
    expect(resolveCanonicalBaseUrl({ canonicalBaseUrl: 'https://covisioninfotech.com/' })).toBe(
      'https://covisioninfotech.com',
    )
    expect(buildCanonicalUrl('/', 'https://covisioninfotech.com/')).toBe(
      'https://covisioninfotech.com/',
    )
    expect(buildCanonicalUrl('/services/software-engineering/', 'https://covisioninfotech.com')).toBe(
      'https://covisioninfotech.com/services/software-engineering',
    )

    const head = buildHeadMeta({
      title: 'Blog | CoVision Infotech',
      description: 'Engineering deep dives',
      pathname: '/blog?page=2',
      globalSeo: {
        titleTemplate: '%s | CoVision Infotech',
        canonicalBaseUrl: 'https://covisioninfotech.com',
      },
      publicMediaBaseUrl: 'https://covisioninfotech.com',
      prevUrl: 'https://covisioninfotech.com/blog',
      nextUrl: 'https://covisioninfotech.com/blog?page=3',
      ogType: 'website',
    })

    expect(head.links.find((l) => l.rel === 'canonical')?.href).toBe(
      'https://covisioninfotech.com/blog?page=2',
    )
    expect(head.links.find((l) => l.rel === 'prev')?.href).toBe(
      'https://covisioninfotech.com/blog',
    )
    expect(head.links.find((l) => l.rel === 'next')?.href).toBe(
      'https://covisioninfotech.com/blog?page=3',
    )
    expect(head.meta.find((m) => m.name === 'twitter:card')?.content).toBe('summary')
    expect(head.meta.find((m) => m.property === 'og:url')?.content).toBe(
      'https://covisioninfotech.com/blog?page=2',
    )
  })

  it('normalizes pagination parameters, canonicalizes page=1, and flags out-of-range pages', () => {
    expect(parsePageSearchParam(undefined)).toBe(1)
    expect(parsePageSearchParam('-3')).toBe(1)
    expect(parsePageSearchParam('2')).toBe(2)
    expect(validateOptionalPageSearch({})).toEqual({})
    expect(validateOptionalPageSearch({ page: '1' })).toEqual({})
    expect(validateOptionalPageSearch({ page: '2' })).toEqual({ page: 2 })

    const items = Array.from({ length: 12 }, (_, idx) => ({ id: idx + 1 }))
    const page1 = paginateItems(items, 1, 9)
    expect(page1.totalPages).toBe(2)
    expect(page1.items.length).toBe(9)
    expect(page1.outOfRange).toBe(false)

    const pageOob = paginateItems(items, 5, 9)
    expect(pageOob.outOfRange).toBe(true)
    expect(pageOob.currentPage).toBe(2)

    const page1Seo = buildPaginatedSeoPaths({
      basePath: '/blog',
      currentPage: 1,
      totalPages: 3,
      canonicalBaseUrl: 'https://covisioninfotech.com',
    })
    expect(page1Seo.pathname).toBe('/blog')
    expect(page1Seo.prevUrl).toBeNull()
    expect(page1Seo.nextUrl).toBe('https://covisioninfotech.com/blog?page=2')

    const page2Seo = buildPaginatedSeoPaths({
      basePath: '/blog',
      currentPage: 2,
      totalPages: 3,
      canonicalBaseUrl: 'https://covisioninfotech.com',
    })
    expect(page2Seo.pathname).toBe('/blog?page=2')
    expect(page2Seo.prevUrl).toBe('https://covisioninfotech.com/blog')
    expect(page2Seo.nextUrl).toBe('https://covisioninfotech.com/blog?page=3')
  })

  it('formats positive numeric seconds into ISO 8601 VideoObject durations', () => {
    expect(formatIso8601Duration(870)).toBe('PT14M30S')
    expect(formatIso8601Duration(3912)).toBe('PT1H5M12S')
    expect(formatIso8601Duration(45)).toBe('PT45S')
    expect(formatIso8601Duration(0)).toBeUndefined()
    expect(formatIso8601Duration(null)).toBeUndefined()
  })
})

describe('Phase 7 JSON-LD Structured Data Integrity', () => {
  it('builds factual Organization, WebSite, and WebPage schemas without fabricated ratings', () => {
    const org = buildOrganizationSchema({
      siteName: 'CoVision Infotech',
      canonicalBaseUrl: 'https://covisioninfotech.com',
      logoUrl: 'https://covisioninfotech.com/brand-logo.png',
      companyInfo: {
        legalEntityName: 'CoVision Infotech Private Limited',
        primaryContactEmail: 'covisioninfotech@zohomail.in',
        secondaryEmails: [],
        phones: [],
        offices: [
          {
            city: 'Ahmedabad',
            country: 'India',
            streetAddress: 'Corporate House',
            verificationStatus: 'VERIFIED',
          },
        ],
        regionalHubs: [],
        slaCommitments: [],
        socialProfiles: [
          {
            platform: 'LinkedIn',
            url: 'https://linkedin.com/company/covision',
            verificationStatus: 'VERIFIED',
          },
        ],
      },
    })

    const site = buildWebSiteSchema({
      siteName: 'CoVision Infotech',
      canonicalBaseUrl: 'https://covisioninfotech.com',
      description: 'Enterprise software engineering and SaaS platforms.',
    })

    const page = buildWebPageSchema({
      includeContext: false,
      type: 'WebPage',
      name: 'CoVision Infotech',
      description: 'Home </script><script>alert(1)</script>',
      pathname: '/',
      canonicalBaseUrl: 'https://covisioninfotech.com',
    })

    const serialized = serializeJsonLdSafe({
      '@context': 'https://schema.org',
      '@graph': [org, site, page],
    })
    expect(serialized).not.toContain('AggregateRating')
    expect(serialized).not.toContain('</script>')
    expect(serialized).toContain('covisioninfotech@zohomail.in')
    expect(serialized).toContain('https://linkedin.com/company/covision')
  })
})

describe('Phase 7 & 7.1 AI Search & Crawler Robots Policy', () => {
  it('safely parses boolean flags and never treats "false" or invalid strings as true', () => {
    expect(parseBooleanEnvFlag(undefined)).toBeUndefined()
    expect(parseBooleanEnvFlag('')).toBeUndefined()
    expect(parseBooleanEnvFlag('false')).toBe(false)
    expect(parseBooleanEnvFlag('FALSE')).toBe(false)
    expect(parseBooleanEnvFlag('0')).toBe(false)
    expect(parseBooleanEnvFlag('no')).toBe(false)
    expect(parseBooleanEnvFlag('invalid')).toBe(false)
    expect(parseBooleanEnvFlag('true')).toBe(true)
    expect(parseBooleanEnvFlag(' TRUE ')).toBe(true)
  })

  it('allows search & user retrieval crawlers and blocks every model-training crawler by default without duplicates', () => {
    const robots = buildRobotsTxtContent({
      baseUrl: 'https://covisioninfotech.com',
      allowTrainingCrawlers: parseBooleanEnvFlag('false'),
      allowGptBotTraining: parseBooleanEnvFlag('false'),
      allowClaudeBotTraining: parseBooleanEnvFlag('false'),
      allowAppleBotExtendedTraining: parseBooleanEnvFlag('false'),
      allowGoogleExtendedTraining: parseBooleanEnvFlag('false'),
      allowCcBotTraining: parseBooleanEnvFlag('false'),
    })

    // Obsolete token removed
    expect(robots.toLowerCase()).not.toContain('anthropic-ai')

    // Zero duplicate User-agent blocks
    const agents = Array.from(robots.matchAll(/^User-agent:\s*(.+)$/gm)).map((m) =>
      m[1].trim().toLowerCase(),
    )
    expect(agents.length).toBe(new Set(agents).size)

    // Required allowed search & assistant crawlers with private path exclusions
    for (const bot of [
      '*',
      'Googlebot',
      'Bingbot',
      'OAI-SearchBot',
      'ChatGPT-User',
      'PerplexityBot',
      'Claude-SearchBot',
      'Claude-User',
      'Applebot',
    ]) {
      expect(robots).toContain(
        `User-agent: ${bot}\nAllow: /\nDisallow: /admin\nDisallow: /admin/\nDisallow: /api/\nDisallow: /preview/\n`,
      )
    }

    // Required blocked model-training crawlers (full disallow by default)
    for (const trainingBot of [
      'GPTBot',
      'ClaudeBot',
      'Applebot-Extended',
      'Google-Extended',
      'CCBot',
    ]) {
      expect(robots).toContain(`User-agent: ${trainingBot}\nDisallow: /\n`)
    }

    expect(robots).toContain('Sitemap: https://covisioninfotech.com/sitemap.xml')
  })

  it('gates each training bot independently while still keeping private paths disallowed when enabled', () => {
    const robots = buildRobotsTxtContent({
      baseUrl: 'https://covisioninfotech.com',
      allowTrainingCrawlers: true,
      allowClaudeBotTraining: false,
      allowAppleBotExtendedTraining: false,
      allowGoogleExtendedTraining: false,
      allowCcBotTraining: false,
    })

    // Only GPTBot inherits global true override, and STILL excludes private paths
    expect(robots).toContain(
      'User-agent: GPTBot\nAllow: /\nDisallow: /admin\nDisallow: /admin/\nDisallow: /api/\nDisallow: /preview/\n',
    )
    expect(robots).toContain('User-agent: ClaudeBot\nDisallow: /\n')
    expect(robots).toContain('User-agent: Applebot-Extended\nDisallow: /\n')
    expect(robots).toContain('User-agent: Google-Extended\nDisallow: /\n')
    expect(robots).toContain('User-agent: CCBot\nDisallow: /\n')
  })
})

describe('Phase 7 IndexNow Safe Submission', () => {
  it('excludes non-indexable prefixes and drafts, and handles unconfigured keys safely', async () => {
    expect(
      buildIndexNowTargetUrls({
        collection: 'pages',
        slug: 'admin',
        event: 'publish',
        publicBaseUrl: 'https://covisioninfotech.com',
      }),
    ).toEqual([])

    expect(
      buildIndexNowTargetUrls({
        collection: 'blog-posts',
        slug: 'internal-draft-only',
        event: 'publish',
        publicBaseUrl: 'https://covisioninfotech.com',
      }),
    ).toEqual(['https://covisioninfotech.com/blog'])

    const urls = buildIndexNowTargetUrls({
      collection: 'blog-posts',
      slug: 'enterprise-ai-workflow',
      event: 'publish',
      publicBaseUrl: 'https://covisioninfotech.com',
    })
    expect(urls).toEqual([
      'https://covisioninfotech.com/blog',
      'https://covisioninfotech.com/blog/enterprise-ai-workflow',
    ])

    const skipped = await submitIndexNowUrls(urls, {
      config: {
        enabled: false,
        key: null,
        endpoint: 'https://api.indexnow.org/indexnow',
        publicBaseUrl: 'https://covisioninfotech.com',
        host: 'covisioninfotech.com',
      },
    })
    expect(skipped.attempted).toBe(false)
    expect(skipped.skippedReason).toBe('INDEXNOW_UNCONFIGURED')
  })

  it('submits indexable URLs cleanly and never throws on provider HTTP failures', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response('', { status: 202 }))
    const res = await submitIndexNowUrls(['https://covisioninfotech.com/blog/test'], {
      config: {
        enabled: true,
        key: 'abcdef1234567890abcdef1234567890',
        endpoint: 'https://api.indexnow.org/indexnow',
        publicBaseUrl: 'https://covisioninfotech.com',
        host: 'covisioninfotech.com',
      },
      fetchImpl: fetchMock as unknown as typeof fetch,
    })
    expect(res.attempted).toBe(true)
    expect(res.ok).toBe(true)
    expect(res.status).toBe(202)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    const failFetch = vi.fn().mockRejectedValueOnce(new Error('network timeout'))
    const failRes = await submitIndexNowUrls(['https://covisioninfotech.com/blog/test'], {
      config: {
        enabled: true,
        key: 'abcdef1234567890abcdef1234567890',
        endpoint: 'https://api.indexnow.org/indexnow',
        publicBaseUrl: 'https://covisioninfotech.com',
        host: 'covisioninfotech.com',
      },
      fetchImpl: failFetch as unknown as typeof fetch,
    })
    expect(failRes.attempted).toBe(true)
    expect(failRes.ok).toBe(false)
    expect(failRes.error).not.toContain('abcdef1234567890')
  })

  it('resolves valid env keys only when 8-128 alphanumeric/hyphen characters', () => {
    const prev = process.env.INDEXNOW_KEY
    process.env.INDEXNOW_KEY = 'bad key!'
    expect(resolveIndexNowConfig().enabled).toBe(false)
    process.env.INDEXNOW_KEY = 'valid-indexnow-key-1234'
    expect(resolveIndexNowConfig().enabled).toBe(true)
    if (prev === undefined) delete process.env.INDEXNOW_KEY
    else process.env.INDEXNOW_KEY = prev
  })
})

function buildConsentedFakeBrowser(options?: { gpc?: boolean; analyticsConsent?: boolean }) {
  const sendBeaconMock = vi.fn((_url: string | URL, _data?: BodyInit | null) => true)
  const localMap = new Map<string, string>()
  const sessionMap = new Map<string, string>()
  const appendedScripts: Array<{ src: string; dataset: Record<string, string> }> = []
  const analyticsGranted = options?.analyticsConsent ?? true
  const cookiePayload = encodeURIComponent(
    JSON.stringify({ v: '2026.1', f: 1, a: analyticsGranted ? 1 : 0, m: 0 }),
  )

  const fakeWin = {
    navigator: {
      globalPrivacyControl: Boolean(options?.gpc),
      doNotTrack: '0',
      sendBeacon: sendBeaconMock,
    },
    location: { pathname: '/contact', href: 'https://covisioninfotech.com/contact' },
    document: {
      cookie: `${COOKIE_CONSENT_COOKIE_NAME}=${cookiePayload}`,
      querySelector: vi.fn(() => null),
      createElement: vi.fn(() => {
        const el = { src: '', defer: false, async: false, dataset: {} as Record<string, string> }
        return el
      }),
      head: {
        appendChild: vi.fn((el: { src: string; dataset: Record<string, string> }) => {
          appendedScripts.push(el)
          return el
        }),
      },
    },
    localStorage: {
      getItem: (k: string) => localMap.get(k) ?? null,
      setItem: (k: string, v: string) => {
        localMap.set(k, v)
      },
      removeItem: (k: string) => {
        localMap.delete(k)
      },
    },
    sessionStorage: {
      getItem: (k: string) => sessionMap.get(k) ?? null,
      setItem: (k: string, v: string) => {
        sessionMap.set(k, v)
      },
    },
    dispatchEvent: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    __covisionAnalyticsEvents: [] as Array<{
      event: string
      props: Record<string, string | number | boolean>
      ts: number
    }>,
  }

  return { fakeWin, sendBeaconMock, appendedScripts }
}

describe('Phase 7 Privacy, Single Analytics Provider & Conversion Deduplication', () => {
  beforeEach(() => {
    resetAnalyticsDedupeForTesting()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('strips all PII and non-allowlisted fields from analytics properties', () => {
    const clean = sanitizeAnalyticsProperties({
      email: 'victim@example.com',
      phone: '+91-9999999999',
      fullName: 'Test User',
      companyName: 'Secret Corp',
      service_slug: 'software-engineering',
      cta_location: 'hero-primary',
      metric_value: 250,
    })
    expect(clean).toEqual({
      service_slug: 'software-engineering',
      cta_location: 'hero-primary',
      metric_value: 250,
    })
  })

  it('injects only Plausible (never GA4 alongside it) when both env vars exist and consent is granted', () => {
    vi.stubEnv('VITE_PLAUSIBLE_DOMAIN', 'covisioninfotech.com')
    vi.stubEnv('VITE_GA_MEASUREMENT_ID', 'G-TEST123456')

    const { fakeWin, appendedScripts } = buildConsentedFakeBrowser({
      gpc: false,
      analyticsConsent: true,
    })
    vi.stubGlobal('window', fakeWin)
    vi.stubGlobal('navigator', fakeWin.navigator)
    vi.stubGlobal('document', fakeWin.document)

    const cleanup = initExternalAnalyticsSdks()
    cleanup()

    expect(appendedScripts).toHaveLength(1)
    expect(appendedScripts[0]?.src).toBe('https://plausible.io/js/script.js')
    expect(appendedScripts[0]?.dataset.covisionPlausible).toBe('true')
    expect(appendedScripts[0]?.dataset.covisionGa).toBeUndefined()
  })

  it('blocks telemetry under GPC even when consent cookie exists, and deduplicates conversions', async () => {
    const gpcBrowser = buildConsentedFakeBrowser({ gpc: true, analyticsConsent: true })
    vi.stubGlobal('window', gpcBrowser.fakeWin)
    vi.stubGlobal('navigator', gpcBrowser.fakeWin.navigator)
    vi.stubGlobal('document', gpcBrowser.fakeWin.document)
    vi.stubGlobal('Blob', globalThis.Blob)

    expect(trackAnalyticsEvent('lead_form_submitted', { page_path: '/contact' }, { dedupeKey: 'gpc-1' })).toBe(
      false,
    )
    expect(gpcBrowser.sendBeaconMock).toHaveBeenCalledTimes(0)

    const browser = buildConsentedFakeBrowser({ gpc: false, analyticsConsent: true })
    vi.stubGlobal('window', browser.fakeWin)
    vi.stubGlobal('navigator', browser.fakeWin.navigator)
    vi.stubGlobal('document', browser.fakeWin.document)

    const replayed = trackAnalyticsEvent(
      'lead_form_submitted',
      { replayed: true, page_path: '/contact' },
      { dedupeKey: 'lead:1' },
    )
    expect(replayed).toBe(false)
    expect(browser.sendBeaconMock).toHaveBeenCalledTimes(0)

    const first = trackAnalyticsEvent(
      'lead_form_submitted',
      { page_path: '/contact', email: 'should-not-send@example.com' },
      { dedupeKey: 'lead:idemp-100' },
    )
    const duplicate = trackAnalyticsEvent(
      'lead_form_submitted',
      { page_path: '/contact' },
      { dedupeKey: 'lead:idemp-100' },
    )

    expect(first).toBe(true)
    expect(duplicate).toBe(false)
    expect(browser.sendBeaconMock).toHaveBeenCalledTimes(1)

    const beaconBlob = browser.sendBeaconMock.mock.calls[0]?.[1]
    expect(beaconBlob).toBeInstanceOf(Blob)
    const sentText = await (beaconBlob as Blob).text()
    expect(sentText).not.toContain('should-not-send@example.com')
    expect(sentText).toContain('lead:idemp-100')
  })
})
