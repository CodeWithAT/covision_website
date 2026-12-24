import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { resolveMediaDimensions, resolveMediaSrcSet } from '../src/lib/media-url'
import { buildCanonicalUrl, buildHeadMeta } from '../src/lib/seo'
import { buildRobotsTxtContent } from '../src/routes/robots[.]txt'

const WEB_ROOT = path.resolve(__dirname, '..')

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

  it('enforces approved AI search vs training crawler policy in robots.txt and caches /cms-media/', () => {
    const robotsSrc = fs.readFileSync(path.join(WEB_ROOT, 'src/routes/robots[.]txt.ts'), 'utf8')
    for (const allowedBot of ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot', 'Applebot']) {
      expect(robotsSrc).toContain(`'${allowedBot}'`)
    }
    for (const blockedBot of ['GPTBot', 'ClaudeBot', 'Applebot-Extended', 'Google-Extended', 'CCBot']) {
      expect(robotsSrc).toContain(`'${blockedBot}'`)
    }
    expect(robotsSrc).not.toContain('anthropic-ai')
    const renderedRobots = buildRobotsTxtContent({ baseUrl: 'https://covisioninfotech.com' })
    expect(renderedRobots).toContain('Disallow: /admin/')
    expect(renderedRobots).toContain('User-agent: GPTBot\nDisallow: /')

    const vercelCfg = JSON.parse(fs.readFileSync(path.join(WEB_ROOT, 'vercel.json'), 'utf8')) as {
      headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>
    }
    const cmsMediaRule = vercelCfg.headers.find((h) => h.source === '/cms-media/(.*)')
    expect(cmsMediaRule).toBeDefined()
    expect(cmsMediaRule?.headers.find((h) => h.key === 'Cache-Control')?.value).toContain('max-age=')
  })

  it('builds responsive srcSet, intrinsic dimensions, and non-priority lazy loading for CMS media', () => {
    const sampleMedia = {
      url: '/cms-media/sample.jpg',
      width: 1600,
      height: 1000,
      sizes: {
        thumbnail: { url: '/cms-media/sample-400x250.jpg', width: 400, height: 250 },
        hero: { url: '/cms-media/sample-1200x630.jpg', width: 1200, height: 630 },
      },
    }
    expect(resolveMediaSrcSet(sampleMedia, '/')).toBe(
      '/cms-media/sample-400x250.jpg 400w, /cms-media/sample-1200x630.jpg 1200w, /cms-media/sample.jpg 1600w',
    )
    expect(resolveMediaDimensions(sampleMedia)).toEqual({ width: 1600, height: 1000 })
    expect(resolveMediaDimensions(sampleMedia, 'thumbnail')).toEqual({ width: 400, height: 250 })

    const imgSrc = fs.readFileSync(path.join(WEB_ROOT, 'src/components/ui/SafeMediaImage.tsx'), 'utf8')
    expect(imgSrc).toContain("loading={priority ? 'eager' : 'lazy'}")
    expect(imgSrc).toContain('srcSet={srcSet}')

    // Empty category archives must not be indexed or submitted as thin pages in sitemap.xml
    const categorySrc = fs.readFileSync(path.join(WEB_ROOT, 'src/routes/categories.$slug.tsx'), 'utf8')
    expect(categorySrc).toContain('forceNoIndex: !cat || entryCount === 0')
    const sitemapSrc = fs.readFileSync(path.join(WEB_ROOT, 'src/routes/sitemap[.]xml.ts'), 'utf8')
    expect(sitemapSrc).toContain('populatedCategorySlugs')
  })
})
