import { createFileRoute, notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { setResponseStatus } from '@tanstack/react-start/server'
import { serializeJsonLdSafe } from '@covision/shared'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { CmsEmptyState } from '../components/ui/CmsStates'
import { SectionEyebrow } from '../components/ui/SectionEyebrow'
import { SmartLink } from '../components/ui/SmartLink'
import { getBalancedGridClass } from '../lib/layout-grid'
import { resolvePublicMediaBaseUrl } from '../lib/media-url'
import { buildHeadMeta, buildWebPageSchema, resolveCanonicalBaseUrl } from '../lib/seo'
import {
  fetchPublishedBlogPosts,
  fetchPublishedCategoryBySlug,
  fetchPublishedResources,
  fetchPublishedVideos,
  fetchSiteChromeGlobals,
} from '../server/cms/content-api'

const getCategoryPageFn = createServerFn({ method: 'GET' })
  .validator((input: { slug: string }) => input)
  .handler(async ({ data }) => {
    const [chrome, catRes, postsRes, videosRes, resourcesRes] = await Promise.all([
      fetchSiteChromeGlobals(),
      fetchPublishedCategoryBySlug(data.slug),
      fetchPublishedBlogPosts({ categorySlug: data.slug, limit: 30 }),
      fetchPublishedVideos({ categorySlug: data.slug, limit: 30 }),
      fetchPublishedResources({ categorySlug: data.slug, limit: 30 }),
    ])
    if (!catRes.category && !catRes.cmsUnavailable) {
      setResponseStatus(404, 'Not Found')
    }
    return {
      chrome,
      category: catRes.category,
      posts: postsRes.posts,
      videos: videosRes.videos,
      resources: resourcesRes.resources,
      cmsUnavailable: chrome.cmsUnavailable || catRes.cmsUnavailable,
    }
  })

export const Route = createFileRoute('/categories/$slug')({
  loader: async ({ params }) => {
    const data = await getCategoryPageFn({ data: { slug: params.slug } })
    if (!data.category && !data.cmsUnavailable) {
      throw notFound()
    }
    return data
  },
  head: ({ loaderData, params }) => {
    const cat = loaderData?.category
    const chrome = loaderData?.chrome
    const entryCount =
      (loaderData?.posts?.length ?? 0) +
      (loaderData?.videos?.length ?? 0) +
      (loaderData?.resources?.length ?? 0)
    const seo = buildHeadMeta({
      title: cat ? `${cat.name} — Topic Archive` : 'Topic Category',
      description: cat?.description || 'Filtered engineering publications by topic',
      pathname: `/categories/${cat?.slug || params.slug}`,
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
      forceNoIndex: !cat || entryCount === 0,
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: CategoryDetailPage,
})

function CategoryDetailPage() {
  const { chrome, category, posts, videos, resources } = Route.useLoaderData()
  if (!category) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <CmsEmptyState
          title="Topic Category Unavailable"
          description="Unable to load category metadata right now."
        />
      </div>
    )
  }

  const isEmpty = posts.length === 0 && videos.length === 0 && resources.length === 0

  const categoryJsonLd = buildWebPageSchema({
    type: 'CollectionPage',
    name: `${category.name} — Topic Archive`,
    description: category.description || 'Filtered engineering publications by topic',
    pathname: `/categories/${category.slug}`,
    canonicalBaseUrl: resolveCanonicalBaseUrl(chrome.globalSeo),
    dateModified: category.updatedAt,
  })

  return (
    <div className="w-full overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(categoryJsonLd) }}
      />
      <PageHeroBanner
        eyebrow="Topic Category"
        headline={category.name}
        subheadline={category.description}
        heroMedia={chrome.websiteSettings?.brandLogo}
        publicMediaBaseUrl={chrome.publicMediaBaseUrl}
        canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Resources', href: '/insights' },
          { label: category.name },
        ]}
        backLabel="Insights Hub"
        backHref="/insights"
        tone="dark"
        layoutVariant="hero-overlay-left"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <SectionEyebrow number="01" label={`Published Entries in ${category.name}`} />

        {isEmpty ? (
          <CmsEmptyState
            title={`No Entries Published in ${category.name} Yet`}
            description="Published blog posts, videos, or whitepapers tagged with this topic appear here automatically."
          />
        ) : (
          <div
            className={`grid ${getBalancedGridClass(posts.length + videos.length + resources.length, 3)} ${
              posts.length + videos.length + resources.length === 1 ? 'max-w-2xl' : ''
            } gap-6`}
          >
            {posts.map((p) => (
              <SmartLink
                key={p.slug}
                href={`/blog/${p.slug}`}
                className="rounded-2xl bg-white dark:bg-[#1C2541] border border-neutral-200 dark:border-[#3A506B]/85 p-5 hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 space-y-2"
              >
                <div className="font-mono text-[0.6875rem] uppercase text-[#0052cb] dark:text-slate-200">Article</div>
                <h2 className="font-bricolage text-lg font-bold text-ink">{p.title}</h2>
                <p className="text-sm text-neutral-600 dark:text-slate-300 line-clamp-2">{p.excerpt}</p>
              </SmartLink>
            ))}
            {videos.map((v) => (
              <SmartLink
                key={v.slug}
                href={`/videos/${v.slug}`}
                className="rounded-2xl bg-white dark:bg-[#1C2541] border border-neutral-200 dark:border-[#3A506B]/85 p-5 hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 space-y-2"
              >
                <div className="font-mono text-[0.6875rem] uppercase text-[#0052cb] dark:text-slate-200">Video</div>
                <h2 className="font-bricolage text-lg font-bold text-ink">{v.title}</h2>
                <p className="text-sm text-neutral-600 dark:text-slate-300 line-clamp-2">{v.summary}</p>
              </SmartLink>
            ))}
            {resources.map((r) => (
              <SmartLink
                key={r.slug}
                href={`/resources/${r.slug}`}
                className="rounded-2xl bg-white dark:bg-[#1C2541] border border-neutral-200 dark:border-[#3A506B]/85 p-5 hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 space-y-2"
              >
                <div className="font-mono text-[0.6875rem] uppercase text-[#0052cb] dark:text-slate-200">
                  {r.resourceType}
                </div>
                <h2 className="font-bricolage text-lg font-bold text-ink">{r.title}</h2>
                <p className="text-sm text-neutral-600 dark:text-slate-300 line-clamp-2">{r.summary}</p>
              </SmartLink>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
