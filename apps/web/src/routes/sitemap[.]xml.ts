import { createFileRoute } from '@tanstack/react-router'
import { STATIC_INDEXABLE_ROUTES } from '@covision/shared'
import {
  fetchPublishedBlogPosts,
  fetchPublishedCaseStudies,
  fetchPublishedCategories,
  fetchPublishedPageBySlug,
  fetchPublishedResources,
  fetchPublishedSaaSProducts,
  fetchPublishedServices,
  fetchPublishedVideos,
  fetchSiteChromeGlobals,
} from '../server/cms/content-api'

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

interface SitemapEntry {
  loc: string
  lastmod?: string
  changefreq: 'daily' | 'weekly' | 'monthly'
  priority: string
}

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: async () => {
        const [
          chrome,
          servicesRes,
          saasRes,
          caseStudiesRes,
          postsRes,
          videosRes,
          resourcesRes,
          categoriesRes,
          homePageRes,
        ] = await Promise.all([
          fetchSiteChromeGlobals(),
          fetchPublishedServices(),
          fetchPublishedSaaSProducts(),
          fetchPublishedCaseStudies(),
          fetchPublishedBlogPosts({ limit: 100 }),
          fetchPublishedVideos({ limit: 100 }),
          fetchPublishedResources({ limit: 100 }),
          fetchPublishedCategories(),
          fetchPublishedPageBySlug('home'),
        ])

        const baseUrl = (
          chrome.globalSeo?.canonicalBaseUrl ||
          process.env.PUBLIC_WEB_URL ||
          'https://covisioninfotech.com'
        )
          .trim()
          .replace(/\/+$/, '')

        const seenPaths = new Set<string>()
        const entries: SitemapEntry[] = []

        const addEntry = (
          path: string,
          opts: { lastmod?: string; changefreq: SitemapEntry['changefreq']; priority: string },
        ) => {
          if (!path.startsWith('/') || path.includes('#')) return
          const normalized = path === '/' ? '/' : path.replace(/\/+$/, '')
          if (seenPaths.has(normalized)) return
          seenPaths.add(normalized)
          entries.push({
            loc: normalized === '/' ? `${baseUrl}/` : `${baseUrl}${normalized}`,
            lastmod: opts.lastmod,
            changefreq: opts.changefreq,
            priority: opts.priority,
          })
        }

        for (const staticPath of STATIC_INDEXABLE_ROUTES) {
          addEntry(staticPath, {
            lastmod: staticPath === '/' ? homePageRes.page?.updatedAt : undefined,
            changefreq: staticPath === '/' || staticPath === '/insights' ? 'weekly' : 'monthly',
            priority: staticPath === '/' ? '1.0' : '0.8',
          })
        }

        for (const srv of servicesRes.services) {
          if (srv.seo?.noIndex) continue
          addEntry(`/services/${srv.slug}`, {
            lastmod: srv.updatedAt,
            changefreq: 'monthly',
            priority: '0.8',
          })
        }

        for (const prod of saasRes.products) {
          if (prod.seo?.noIndex) continue
          addEntry(`/saas/${prod.slug}`, {
            lastmod: prod.updatedAt,
            changefreq: 'monthly',
            priority: '0.8',
          })
        }

        for (const cs of caseStudiesRes.caseStudies) {
          if (cs.seo?.noIndex) continue
          addEntry(`/case-studies/${cs.slug}`, {
            lastmod: cs.updatedAt,
            changefreq: 'monthly',
            priority: '0.7',
          })
        }

        for (const post of postsRes.posts) {
          if (post.seo?.noIndex) continue
          addEntry(`/blog/${post.slug}`, {
            lastmod: post.updatedAt || post.publishedAt || undefined,
            changefreq: 'weekly',
            priority: '0.7',
          })
        }

        for (const vid of videosRes.videos) {
          if (vid.seo?.noIndex) continue
          addEntry(`/videos/${vid.slug}`, {
            lastmod: vid.updatedAt || vid.publishedAt || undefined,
            changefreq: 'weekly',
            priority: '0.7',
          })
        }

        for (const res of resourcesRes.resources) {
          if (res.seo?.noIndex) continue
          addEntry(`/resources/${res.slug}`, {
            lastmod: res.updatedAt,
            changefreq: 'monthly',
            priority: '0.6',
          })
        }

        const populatedCategorySlugs = new Set<string>()
        const collectCategories = (cats?: Array<string | number | { slug?: string | null }> | null) => {
          for (const c of cats || []) {
            if (c && typeof c === 'object' && typeof c.slug === 'string' && c.slug.trim()) {
              populatedCategorySlugs.add(c.slug.trim())
            }
          }
        }
        for (const post of postsRes.posts) {
          if (!post.seo?.noIndex) collectCategories(post.categories)
        }
        for (const vid of videosRes.videos) {
          if (!vid.seo?.noIndex) collectCategories(vid.categories)
        }
        for (const res of resourcesRes.resources) {
          if (!res.seo?.noIndex) collectCategories(res.categories)
        }

        for (const cat of categoriesRes.categories) {
          if (!populatedCategorySlugs.has(cat.slug)) continue
          addEntry(`/categories/${cat.slug}`, {
            changefreq: 'weekly',
            priority: '0.5',
          })
        }

        const xml = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...entries.map((entry) => {
            const modTag = entry.lastmod
              ? `<lastmod>${escapeXml(entry.lastmod)}</lastmod>`
              : ''
            return `  <url><loc>${escapeXml(entry.loc)}</loc>${modTag}<changefreq>${entry.changefreq}</changefreq><priority>${entry.priority}</priority></url>`
          }),
          '</urlset>',
        ].join('\n')

        return new Response(xml, {
          status: 200,
          headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=300',
          },
        })
      },
    },
  },
})
