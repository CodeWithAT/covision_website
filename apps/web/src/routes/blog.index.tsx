import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { BookOpen, Clock } from 'lucide-react'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { CmsEmptyState, CmsErrorBanner } from '../components/ui/CmsStates'
import { HoverArrow } from '../components/ui/HoverArrow'
import { SafeMediaImage } from '../components/ui/SafeMediaImage'
import { SmartLink } from '../components/ui/SmartLink'
import { getBalancedGridClass } from '../lib/layout-grid'
import { resolveMediaUrl, resolvePublicMediaBaseUrl } from '../lib/media-url'
import { buildHeadMeta } from '../lib/seo'
import {
  fetchPublishedBlogPosts,
  fetchPublishedCategories,
  fetchSiteChromeGlobals,
} from '../server/cms/content-api'

const getBlogIndexFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [chrome, postsRes, categoriesRes] = await Promise.all([
    fetchSiteChromeGlobals(),
    fetchPublishedBlogPosts({ limit: 50 }),
    fetchPublishedCategories(),
  ])
  return {
    chrome,
    posts: postsRes.posts,
    categories: categoriesRes.categories,
    cmsUnavailable: chrome.cmsUnavailable || postsRes.cmsUnavailable,
  }
})

export const Route = createFileRoute('/blog/')({
  loader: () => getBlogIndexFn(),
  head: ({ loaderData }) => {
    const chrome = loaderData?.chrome
    const seo = buildHeadMeta({
      title: 'Engineering Blog & Architecture Briefs',
      description: 'Articles on resilient software engineering, cloud-native systems, and autonomous AI.',
      pathname: '/blog',
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: BlogIndexPage,
})

function BlogIndexPage() {
  const { chrome, posts, categories, cmsUnavailable } = Route.useLoaderData()
  const publicMediaBaseUrl = chrome.publicMediaBaseUrl

  return (
    <div className="w-full overflow-x-clip">
      {cmsUnavailable ? <CmsErrorBanner /> : null}

      <PageHeroBanner
        eyebrow="Engineering Blog"
        headline="Architecture & Systems Notes"
        subheadline="Long-form engineering perspectives, practical AI strategies, and leadership notes from CoVision Infotech."
        heroMedia={chrome.websiteSettings?.brandLogo}
        publicMediaBaseUrl={publicMediaBaseUrl}
        canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Resources', href: '/insights' },
          { label: 'Technical Articles' },
        ]}
        backLabel="Insights Hub"
        backHref="/insights"
        tone="dark"
        layoutVariant="hero-overlay-left"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-10">
        {categories.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <SmartLink
                key={cat.slug}
                href={`/categories/${cat.slug}`}
                className="rounded-full bg-white dark:bg-[#1C2541] border border-neutral-200 dark:border-[#3A506B]/85 px-3.5 py-1.5 text-xs font-medium text-neutral-700 dark:text-slate-300 hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 hover:text-[#0052cb] dark:hover:text-[#7CD5C7]"
              >
                {cat.name}
              </SmartLink>
            ))}
          </div>
        ) : null}

        {posts.length === 0 ? (
          <CmsEmptyState
            title="No Blog Posts Published Yet"
            description="New editorial articles and engineering perspectives appear here once approved for publication."
          />
        ) : (
          <div
            className={`grid ${getBalancedGridClass(posts.length, 3)} ${
              posts.length === 1 ? 'max-w-2xl' : ''
            } gap-6`}
          >
            {posts.map((post) => {
              const authorObj =
                post.author && typeof post.author === 'object' ? post.author : null
              const hasCover = Boolean(resolveMediaUrl(post.coverImage, publicMediaBaseUrl))
              return (
                <article
                  key={post.slug}
                  className="rounded-3xl bg-white dark:bg-[#1C2541] stripe-card overflow-hidden flex flex-col justify-between"
                >
                  {hasCover ? (
                    <div className="aspect-[16/10] bg-[#F8FAFC] dark:bg-[#1C2541]">
                      <SafeMediaImage
                        media={post.coverImage}
                        publicMediaBaseUrl={publicMediaBaseUrl}
                        fallbackAlt={post.title}
                      />
                    </div>
                  ) : (
                    <div className="h-28 bg-[#1C2541] border border-white/10 p-5 flex items-end justify-between text-white">
                      <span className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-zinc-300">
                        CoVision Perspectives
                      </span>
                      <BookOpen className="size-4 text-zinc-300" aria-hidden="true" />
                    </div>
                  )}
                  <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-3 font-mono text-[0.6875rem] text-neutral-500 dark:text-slate-300">
                        {post.publishedAt ? (
                          <span>
                            {new Date(post.publishedAt).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </span>
                        ) : null}
                        {post.readingMinutes ? (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="size-3" aria-hidden="true" />
                            <span>{post.readingMinutes} min read</span>
                          </span>
                        ) : null}
                      </div>
                      <h2 className="font-bricolage text-xl font-bold text-ink">
                        <SmartLink
                          href={`/blog/${post.slug}`}
                          className="hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors"
                        >
                          {post.title}
                        </SmartLink>
                      </h2>
                      <p className="text-sm text-neutral-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                        {post.excerpt}
                      </p>
                    </div>
                    <div className="pt-4 border-t border-neutral-100 dark:border-[#3A506B]/65 flex items-center justify-between gap-2 text-xs">
                      {authorObj ? (
                        <SmartLink
                          href={`/authors/${authorObj.slug}`}
                          className="font-semibold text-neutral-700 dark:text-slate-300 hover:text-[#0052cb] dark:hover:text-[#7CD5C7]"
                        >
                          {authorObj.fullName}
                        </SmartLink>
                      ) : (
                        <span className="text-neutral-500 dark:text-slate-300">CoVision Editorial</span>
                      )}
                      <SmartLink
                        href={`/blog/${post.slug}`}
                        className="group inline-flex items-center gap-1.5 font-semibold text-[#0052cb] dark:text-slate-200 hover:underline"
                      >
                        <span>Read</span>
                        <HoverArrow />
                      </SmartLink>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
