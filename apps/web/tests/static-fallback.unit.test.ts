import { afterEach, describe, expect, it } from 'vitest'
import { formatMediaUrl } from '@covision/shared'
import { buildHeadMeta } from '../src/lib/seo'
import {
  getPublicCmsUrl,
  getPublicMediaBaseUrl,
  isStaticCmsFallbackEnabled,
} from '../src/server/cms-client'
import { resolveStaticCmsPath } from '../src/server/cms/static-snapshot'
import { consumeInMemoryRateLimit } from '../src/server/db/rate-limiter'
import {
  buildLeadNotificationEmail,
  buildNewsletterNotificationEmail,
  escapeMailHtml,
  readSmtpEnvConfig,
  sanitizeMailHeader,
} from '../src/server/notifications/mailer'

describe('Serverless Static CMS Snapshot Fallback', () => {
  const prevVercel = process.env.VERCEL
  const prevFallback = process.env.CMS_STATIC_FALLBACK
  const prevCmsInternal = process.env.CMS_INTERNAL_URL
  const prevPublicCms = process.env.PUBLIC_CMS_URL
  const prevPublicMedia = process.env.PUBLIC_MEDIA_BASE_URL

  afterEach(() => {
    process.env.VERCEL = prevVercel
    process.env.CMS_STATIC_FALLBACK = prevFallback
    process.env.CMS_INTERNAL_URL = prevCmsInternal
    process.env.PUBLIC_CMS_URL = prevPublicCms
    process.env.PUBLIC_MEDIA_BASE_URL = prevPublicMedia
  })

  it('activates only when CMS_INTERNAL_URL is absent on Vercel or explicit fallback mode', () => {
    delete process.env.CMS_INTERNAL_URL
    delete process.env.PUBLIC_CMS_URL
    delete process.env.PUBLIC_MEDIA_BASE_URL
    process.env.VERCEL = '1'
    expect(isStaticCmsFallbackEnabled()).toBe(true)
    expect(getPublicCmsUrl()).toBe('/')
    expect(getPublicMediaBaseUrl()).toBe('/')

    process.env.CMS_INTERNAL_URL = 'http://cms:3001'
    expect(isStaticCmsFallbackEnabled()).toBe(false)
    expect(getPublicCmsUrl()).toBe('http://localhost:8081')
  })

  it('rewrites /api/media/file paths to /cms-media when using root-relative origin', () => {
    expect(
      formatMediaUrl('/api/media/file/images_services_cloud_infrastructure_isometric.webp', '/'),
    ).toBe('/cms-media/images_services_cloud_infrastructure_isometric.webp')
    expect(formatMediaUrl('/cms-media/hero.webp', '/')).toBe('/cms-media/hero.webp')
    expect(formatMediaUrl('/api/media/file/hero.webp', 'http://localhost:8081')).toBe(
      'http://localhost:8081/api/media/file/hero.webp',
    )
  })

  it('resolves globals and filtered collections cleanly from bundled snapshot', () => {
    const homepage = resolveStaticCmsPath('/api/globals/homepage?depth=2')
    expect(homepage.ok).toBe(true)
    expect(homepage.cmsUnavailable).toBe(false)
    expect(homepage.data).toBeTruthy()

    const services = resolveStaticCmsPath('/api/services?sort=sortOrder&depth=2&limit=50') as {
      ok: boolean
      data: { docs: unknown[] }
    }
    expect(services.ok).toBe(true)
    expect(services.data.docs.length).toBeGreaterThanOrEqual(6)

    const products = resolveStaticCmsPath('/api/saas-products?sort=sortOrder&depth=2&limit=50') as {
      ok: boolean
      data: { docs: Array<{ slug: string }> }
    }
    expect(products.ok).toBe(true)
    expect(products.data.docs).toHaveLength(3)
    expect(products.data.docs.map((p) => p.slug)).toEqual([
      'multi-tenant-crm',
      'enterprise-hrms-ats',
      'wealthfound',
    ])

    const singleService = resolveStaticCmsPath(
      '/api/services?where[slug][equals]=software-engineering&depth=2&limit=1',
    ) as { ok: boolean; data: { docs: Array<{ slug: string }> } }
    expect(singleService.ok).toBe(true)
    expect(singleService.data.docs[0]?.slug).toBe('software-engineering')
  })

  it('normalizes relative OG media paths to absolute canonical HTTPS URLs', () => {
    const seo = buildHeadMeta({
      title: 'Test Page',
      pathname: '/services',
      publicMediaBaseUrl: '/',
      globalSeo: {
        titleTemplate: '%s | CoVision Infotech',
        canonicalBaseUrl: 'https://covisioninfotech.com',
        defaultMetaDescription: 'Enterprise engineering',
        defaultOgImage: {
          id: 1,
          alt: 'Banner',
          url: '/cms-media/hero.webp',
        },
        robotsPolicy: null,
      },
    })
    expect(seo.meta.find((m) => m.property === 'og:image')?.content).toBe(
      'https://covisioninfotech.com/cms-media/hero.webp',
    )
  })

  it('parses Zoho SMTP config from env and sanitizes headers/HTML in notification emails', () => {
    expect(readSmtpEnvConfig({})).toBeNull()
    const cfg = readSmtpEnvConfig({
      SMTP_USER: 'example@zohomail.in',
      SMTP_PASS: 'test-app-pass',
    })
    expect(cfg).toEqual({
      host: 'smtp.zoho.in',
      port: 465,
      secure: true,
      user: 'example@zohomail.in',
      pass: 'test-app-pass',
      from: 'CoVision Infotech <example@zohomail.in>',
    })

    expect(sanitizeMailHeader('Hello\r\nBcc: evil@test.com')).toBe('Hello Bcc: evil@test.com')
    expect(escapeMailHtml('<script>alert("x")</script>')).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;',
    )

    const leadMail = buildLeadNotificationEmail({
      referenceCode: 'COV-2026-ABC123',
      fullName: 'Alice <Ops>',
      workEmail: 'alice@example.com',
      message: 'Need <cloud> migration help',
      sourcePath: '/contact',
    })
    expect(leadMail.subject).toContain('COV-2026-ABC123')
    expect(leadMail.replyTo).toBe('alice@example.com')
    expect(leadMail.html).not.toContain('<cloud>')
    expect(leadMail.html).toContain('&lt;cloud&gt;')

    const newsMail = buildNewsletterNotificationEmail({
      email: 'sub@example.com',
      fullName: 'Sub User',
      sourcePath: '/insights',
      topics: ['ai-architecture'],
    })
    expect(newsMail.subject).toContain('sub@example.com')
    expect(newsMail.replyTo).toBe('sub@example.com')
  })

  it('enforces in-memory rate limit buckets cleanly when DB is unconfigured', () => {
    const key = `test-limit-${Date.now()}`
    const t0 = 1_700_000_000_000
    expect(consumeInMemoryRateLimit({ bucketKey: key, limit: 2, windowMs: 60_000, nowMs: t0 }).allowed).toBe(true)
    expect(consumeInMemoryRateLimit({ bucketKey: key, limit: 2, windowMs: 60_000, nowMs: t0 + 100 }).allowed).toBe(true)
    expect(consumeInMemoryRateLimit({ bucketKey: key, limit: 2, windowMs: 60_000, nowMs: t0 + 200 }).allowed).toBe(false)
    expect(consumeInMemoryRateLimit({ bucketKey: key, limit: 2, windowMs: 60_000, nowMs: t0 + 61_000 }).allowed).toBe(true)
  })
})
