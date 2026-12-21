import { createFileRoute, notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { setResponseStatus } from '@tanstack/react-start/server'
import { extractAllowedVideoEmbedUrl, serializeJsonLdSafe } from '@covision/shared'
import { LexicalRenderer } from '../components/LexicalRenderer'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { CmsEmptyState } from '../components/ui/CmsStates'
import { resolveMediaUrl, resolvePublicMediaBaseUrl } from '../lib/media-url'
import { buildHeadMeta } from '../lib/seo'
import { fetchPublishedVideoBySlug, fetchSiteChromeGlobals } from '../server/cms/content-api'

const getVideoBySlugFn = createServerFn({ method: 'GET' })
  .validator((input: { slug: string }) => input)
  .handler(async ({ data }) => {
    const [chrome, res] = await Promise.all([
      fetchSiteChromeGlobals(),
      fetchPublishedVideoBySlug(data.slug),
    ])
    if (!res.video && !res.cmsUnavailable) {
      setResponseStatus(404, 'Not Found')
    }
    return {
      chrome,
      video: res.video,
      cmsUnavailable: chrome.cmsUnavailable || res.cmsUnavailable,
    }
  })

export const Route = createFileRoute('/videos/$slug')({
  loader: async ({ params }) => {
    const data = await getVideoBySlugFn({ data: { slug: params.slug } })
    if (!data.video && !data.cmsUnavailable) {
      throw notFound()
    }
    return data
  },
  head: ({ loaderData, params }) => {
    const vid = loaderData?.video
    const chrome = loaderData?.chrome
    const seo = buildHeadMeta({
      title: vid?.seo?.metaTitle || vid?.title || 'Engineering Video',
      description: vid?.seo?.metaDescription || vid?.summary,
      pathname: `/videos/${vid?.slug || params.slug}`,
      seo: vid?.seo,
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
      ogType: 'video.other',
      forceNoIndex: !vid,
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: VideoDetailPage,
})

function VideoDetailPage() {
  const { chrome, video } = Route.useLoaderData()
  if (!video) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <CmsEmptyState
          title="Video Unavailable"
          description="Unable to load this video briefing right now."
        />
      </div>
    )
  }

  const publicMediaBaseUrl = chrome.publicMediaBaseUrl
  const embedUrl = extractAllowedVideoEmbedUrl(video.videoUrl)
  const thumbUrl = resolveMediaUrl(video.thumbnail, publicMediaBaseUrl)

  const videoJsonLd = embedUrl
    ? {
        '@context': 'https://schema.org',
        '@type': 'VideoObject',
        name: video.title,
        description: video.summary,
        embedUrl,
        ...(thumbUrl ? { thumbnailUrl: thumbUrl } : {}),
        ...(video.publishedAt ? { uploadDate: video.publishedAt } : {}),
      }
    : null

  return (
    <div className="w-full overflow-x-clip">
      {videoJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(videoJsonLd) }}
        />
      ) : null}

      <PageHeroBanner
        eyebrow="Video Session"
        headline={video.title}
        subheadline={video.summary}
        heroMedia={video.thumbnail}
        publicMediaBaseUrl={publicMediaBaseUrl}
        canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Resources', href: '/insights' },
          { label: 'Videos', href: '/videos' },
          { label: video.title },
        ]}
        backLabel="All Videos"
        backHref="/videos"
        tone="dark"
        layoutVariant="hero-overlay-left"
      />

      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        {embedUrl ? (
          <div className="overflow-hidden rounded-3xl border border-neutral-200 dark:border-[#3A506B]/85 aspect-video bg-black shadow-lg">
            <iframe
              src={embedUrl}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>
        ) : (
          <CmsEmptyState
            title="Video Embed URL Restricted"
            description="Only verified YouTube or Vimeo embed URLs are permitted by platform security policy."
          />
        )}

        {video.transcript ? (
          <div className="rounded-3xl bg-white dark:bg-[#1C2541] border border-neutral-200 dark:border-[#3A506B]/85 p-6 sm:p-10 space-y-4">
            <h2 className="font-bricolage text-xl font-bold text-ink">Session Transcript</h2>
            <LexicalRenderer content={video.transcript} />
          </div>
        ) : null}
      </div>
    </div>
  )
}
