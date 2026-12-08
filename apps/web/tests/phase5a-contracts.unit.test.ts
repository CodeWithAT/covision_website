import { describe, expect, it } from 'vitest'
import {
  extractAllowedVideoEmbedUrl,
  isPubliclyRenderable,
  normalizeServiceSlug,
  PageBuilderBlockSchema,
  resolveLegacyHashRedirect,
  sanitizeLinkUrl,
  serializeJsonLdSafe,
} from '@covision/shared'

describe('Phase 5A Shared Contracts & Routing Integrity', () => {
  it('resolves known legacy SPA hash fragments to canonical clean paths', () => {
    expect(resolveLegacyHashRedirect('#services')).toBe('/services')
    expect(resolveLegacyHashRedirect('#/services/application-development')).toBe(
      '/services/app-development',
    )
    expect(resolveLegacyHashRedirect('#ai')).toBe('/ai')
    expect(resolveLegacyHashRedirect('#ecommerce')).toBe('/ai')
    expect(resolveLegacyHashRedirect('#living-tech')).toBe('/living-tech')
    expect(resolveLegacyHashRedirect('#about')).toBe('/about')
    expect(resolveLegacyHashRedirect('#contact')).toBe('/contact')
  })

  it('preserves normal in-page element anchor hashes without redirecting', () => {
    expect(resolveLegacyHashRedirect('#capabilities-grid')).toBeNull()
    expect(resolveLegacyHashRedirect('#faq-1')).toBeNull()
    expect(resolveLegacyHashRedirect('#main-content')).toBeNull()
    expect(resolveLegacyHashRedirect('')).toBeNull()
  })

  it('normalizes legacy application-development slug to app-development', () => {
    expect(normalizeServiceSlug('application-development')).toBe('app-development')
    expect(normalizeServiceSlug('Software-Engineering')).toBe('software-engineering')
  })

  it('enforces unified public visibility gating for drafts, visibilityState, and verificationStatus', () => {
    expect(
      isPubliclyRenderable({
        _status: 'published',
        visibilityState: 'active',
        verificationStatus: 'VERIFIED',
      }),
    ).toBe(true)

    expect(
      isPubliclyRenderable({
        _status: 'draft',
        visibilityState: 'active',
        verificationStatus: 'VERIFIED',
      }),
    ).toBe(false)

    expect(
      isPubliclyRenderable({
        _status: 'published',
        visibilityState: 'archived_route',
        verificationStatus: 'VERIFIED',
      }),
    ).toBe(false)

    expect(
      isPubliclyRenderable({
        _status: 'published',
        visibilityState: 'active',
        verificationStatus: 'OBSOLETE',
      }),
    ).toBe(false)

    expect(
      isPubliclyRenderable(
        {
          _status: 'published',
          visibilityState: 'active',
          verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
        },
        { requireVerified: true },
      ),
    ).toBe(false)

    expect(
      isPubliclyRenderable(
        {
          _status: 'draft',
          visibilityState: 'draft_legal',
          verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
        },
        { previewBypass: true },
      ),
    ).toBe(true)
  })

  it('parses all 13 documented PageBuilder block schemas safely', () => {
    const blocks = [
      { blockType: 'hero', headline: 'Enterprise Systems' },
      { blockType: 'rich-text', heading: 'Overview', body: null },
      { blockType: 'image-and-text', heading: 'Architecture', body: null, mediaPosition: 'left' },
      { blockType: 'cta', headline: 'Start', primaryLabel: 'Book', primaryHref: '/contact' },
      { blockType: 'video', heading: 'Demo' },
      { blockType: 'services-grid', heading: 'Services', services: [] },
      { blockType: 'product-grid', heading: 'Products', products: [] },
      { blockType: 'statistics', heading: 'Metrics', items: [] },
      { blockType: 'client-logos', heading: 'Clients', clients: [] },
      { blockType: 'case-studies', heading: 'Case Studies', caseStudies: [] },
      { blockType: 'testimonials', heading: 'Voices', testimonials: [] },
      { blockType: 'faqs', heading: 'FAQs', faqs: [] },
      { blockType: 'resource-listing', heading: 'Resources', resources: [] },
    ]
    for (const block of blocks) {
      expect(PageBuilderBlockSchema.safeParse(block).success).toBe(true)
    }
  })

  it('validates safe external video embeds and neutralizes XSS vectors in JSON-LD/links', () => {
    expect(extractAllowedVideoEmbedUrl('https://youtu.be/dQw4w9WgXcQ')).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    )
    expect(extractAllowedVideoEmbedUrl('https://vimeo.com/12345678')).toBe(
      'https://player.vimeo.com/video/12345678',
    )
    expect(extractAllowedVideoEmbedUrl('http://evil.example.com/embed')).toBeNull()
    expect(sanitizeLinkUrl('javascript:alert(1)')).toBeNull()
    expect(sanitizeLinkUrl('//evil.com')).toBeNull()
    expect(sanitizeLinkUrl('/services')).toBe('/services')
    expect(serializeJsonLdSafe({ name: '</script><script>alert(1)</script>' })).not.toContain('</script>')
  })
})
