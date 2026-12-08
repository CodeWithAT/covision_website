import { describe, expect, it } from 'vitest'
import { buildCanonicalUrl, buildHeadMeta } from '../src/lib/seo'

describe('Phase 5G Dynamic SEO Metadata & Canonical Rules', () => {
  it('constructs canonical URLs cleanly from GlobalSEOSettings base and paths', () => {
    expect(buildCanonicalUrl('/', 'https://covisioninfotech.com/')).toBe(
      'https://covisioninfotech.com/',
    )
    expect(
      buildCanonicalUrl('/services/software-engineering', 'https://covisioninfotech.com/'),
    ).toBe('https://covisioninfotech.com/services/software-engineering')
  })

  it('builds complete meta + OG + Twitter tags and respects noIndex suppression of canonical link', () => {
    const publicSeo = buildHeadMeta({
      title: 'Software Engineering',
      description: 'Custom enterprise architecture',
      pathname: '/services/software-engineering',
      globalSeo: {
        titleTemplate: '%s | CoVision Infotech',
        canonicalBaseUrl: 'https://covisioninfotech.com',
        defaultMetaDescription: 'Fallback',
        defaultOgImage: null,
        robotsPolicy: null,
      },
      publicMediaBaseUrl: 'https://cdn.covisioninfotech.com',
    })

    expect(publicSeo.resolvedTitle).toBe('Software Engineering | CoVision Infotech')
    expect(publicSeo.noIndex).toBe(false)
    expect(publicSeo.links).toEqual([
      { rel: 'canonical', href: 'https://covisioninfotech.com/services/software-engineering' },
    ])
    expect(publicSeo.meta.find((m) => m.name === 'robots')?.content).toBe('index, follow')

    const hiddenSeo = buildHeadMeta({
      title: 'Draft Policy',
      pathname: '/legal/privacy-policy',
      forceNoIndex: true,
      globalSeo: null,
      publicMediaBaseUrl: 'http://localhost:8081',
    })
    expect(hiddenSeo.noIndex).toBe(true)
    expect(hiddenSeo.links).toEqual([])
    expect(hiddenSeo.meta.find((m) => m.name === 'robots')?.content).toBe('noindex, nofollow')
  })
})
