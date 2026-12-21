import { createFileRoute, notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { setResponseStatus } from '@tanstack/react-start/server'
import { LexicalRenderer } from '../components/LexicalRenderer'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { CmsEmptyState } from '../components/ui/CmsStates'
import { SectionEyebrow } from '../components/ui/SectionEyebrow'
import { SmartLink } from '../components/ui/SmartLink'
import { resolvePublicMediaBaseUrl } from '../lib/media-url'
import { buildHeadMeta } from '../lib/seo'
import {
  fetchPublishedAuthorBySlug,
  fetchPublishedBlogPosts,
  fetchPublishedVideos,
  fetchSiteChromeGlobals,
} from '../server/cms/content-api'

const getAuthorPageFn = createServerFn({ method: 'GET' })
  .validator((input: { slug: string }) => input)
  .handler(async ({ data }) => {
    const [chrome, authorRes, postsRes, videosRes] = await Promise.all([
      fetchSiteChromeGlobals(),
      fetchPublishedAuthorBySlug(data.slug),
      fetchPublishedBlogPosts({ authorSlug: data.slug, limit: 30 }),
      fetchPublishedVideos({ authorSlug: data.slug, limit: 30 }),
    ])
    if (!authorRes.author && !authorRes.cmsUnavailable) {
      setResponseStatus(404, 'Not Found')
    }
    return {
      chrome,
      author: authorRes.author,
      posts: postsRes.posts,
      videos: videosRes.videos,
      cmsUnavailable: chrome.cmsUnavailable || authorRes.cmsUnavailable,
    }
  })

export const Route = createFileRoute('/authors/$slug')({
  loader: async ({ params }) => {
    const data = await getAuthorPageFn({ data: { slug: params.slug } })
    if (!data.author && !data.cmsUnavailable) {
      throw notFound()
    }
    return data
  },
  head: ({ loaderData, params }) => {
    const author = loaderData?.author
    const chrome = loaderData?.chrome
    const seo = buildHeadMeta({
      title: author ? `${author.fullName} — Author Profile` : 'Author',
      description: author?.roleTitle || 'CoVision editorial contributor',
      pathname: `/authors/${author?.slug || params.slug}`,
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
      forceNoIndex: !author,
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: AuthorDetailPage,
})

function AuthorDetailPage() {
  const { chrome, author, posts, videos } = Route.useLoaderData()
  if (!author) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <CmsEmptyState
          title="Author Unavailable"
          description="Unable to load contributor profile right now."
        />
      </div>
    )
  }

  return (
    <div className="w-full overflow-x-clip">
      <PageHeroBanner
        eyebrow="Editorial Author"
        headline={author.fullName}
        subheadline={author.roleTitle}
        heroMedia={author.avatar || chrome.websiteSettings?.brandLogo}
        publicMediaBaseUrl={chrome.publicMediaBaseUrl}
        canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Resources', href: '/insights' },
          { label: author.fullName },
        ]}
        backLabel="Insights Hub"
        backHref="/insights"
        tone="dark"
        layoutVariant="hero-overlay-left"
      />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        {author.bio ? (
          <section className="rounded-3xl bg-white dark:bg-[#1C2541] border border-neutral-200 dark:border-[#3A506B]/85 p-6 sm:p-8 shadow-xs">
            <LexicalRenderer content={author.bio} />
          </section>
        ) : null}

        <section className="space-y-6">
          <SectionEyebrow number="01" label="Published Contributions" />
          {posts.length === 0 && videos.length === 0 ? (
            <CmsEmptyState
              title="No Attributed Publications Yet"
              description="Published articles and video briefings authored by this contributor will appear here."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {posts.map((p) => (
                <SmartLink
                  key={p.slug}
                  href={`/blog/${p.slug}`}
                  className="rounded-2xl bg-white dark:bg-[#1C2541] border border-neutral-200 dark:border-[#3A506B]/85 p-5 hover:border-[#0052cb] dark:hover:border-[#5BC0BE]/70 space-y-2"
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
                  className="rounded-2xl bg-white dark:bg-[#1C2541] border border-neutral-200 dark:border-[#3A506B]/85 p-5 hover:border-[#0052cb] dark:hover:border-[#5BC0BE]/70 space-y-2"
                >
                  <div className="font-mono text-[0.6875rem] uppercase text-[#0052cb] dark:text-slate-200">Video</div>
                  <h2 className="font-bricolage text-lg font-bold text-ink">{v.title}</h2>
                  <p className="text-sm text-neutral-600 dark:text-slate-300 line-clamp-2">{v.summary}</p>
                </SmartLink>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
