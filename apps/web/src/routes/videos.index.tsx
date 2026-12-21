import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { Play } from 'lucide-react'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { CmsEmptyState, CmsErrorBanner } from '../components/ui/CmsStates'
import { SafeMediaImage } from '../components/ui/SafeMediaImage'
import { SmartLink } from '../components/ui/SmartLink'
import { getBalancedGridClass } from '../lib/layout-grid'
import { resolvePublicMediaBaseUrl } from '../lib/media-url'
import { buildHeadMeta } from '../lib/seo'
import { fetchPublishedVideos, fetchSiteChromeGlobals } from '../server/cms/content-api'

const getVideosIndexFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [chrome, videosRes] = await Promise.all([
    fetchSiteChromeGlobals(),
    fetchPublishedVideos({ limit: 50 }),
  ])
  return {
    chrome,
    videos: videosRes.videos,
    cmsUnavailable: chrome.cmsUnavailable || videosRes.cmsUnavailable,
  }
})

export const Route = createFileRoute('/videos/')({
  loader: () => getVideosIndexFn(),
  head: ({ loaderData }) => {
    const chrome = loaderData?.chrome
    const seo = buildHeadMeta({
      title: 'Engineering Video Briefings',
      description: 'Architecture walkthroughs and technical product sessions from CoVision Infotech.',
      pathname: '/videos',
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: VideosIndexPage,
})

function VideosIndexPage() {
  const { chrome, videos, cmsUnavailable } = Route.useLoaderData()
  const publicMediaBaseUrl = chrome.publicMediaBaseUrl

  return (
    <div className="w-full overflow-x-clip">
      {cmsUnavailable ? <CmsErrorBanner /> : null}

      <PageHeroBanner
        eyebrow="Video Briefings"
        headline="Architecture Walkthroughs & Technical Sessions"
        subheadline="Executive video walkthroughs, product briefings, and transformation transcripts from our senior practitioners."
        heroMedia={chrome.websiteSettings?.brandLogo}
        publicMediaBaseUrl={publicMediaBaseUrl}
        canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Resources', href: '/insights' },
          { label: 'Video Briefings' },
        ]}
        backLabel="Insights Hub"
        backHref="/insights"
        tone="dark"
        layoutVariant="hero-overlay-left"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        {videos.length === 0 ? (
          <CmsEmptyState
            title="No Video Briefings Published Yet"
            description="New architecture walkthroughs and product briefings appear here once released."
          />
        ) : (
          <div
            className={`grid ${getBalancedGridClass(videos.length, 3)} ${
              videos.length === 1 ? 'max-w-2xl' : ''
            } gap-6`}
          >
            {videos.map((video) => (
              <SmartLink
                key={video.slug}
                href={`/videos/${video.slug}`}
                className="group rounded-3xl bg-white dark:bg-[#1C2541] stripe-card overflow-hidden flex flex-col justify-between"
              >
                <div className="relative aspect-video bg-[#0B132B]">
                  <SafeMediaImage
                    media={video.thumbnail}
                    publicMediaBaseUrl={publicMediaBaseUrl}
                    fallbackAlt={video.title}
                    className="w-full h-full object-cover opacity-80"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="size-12 rounded-full bg-[#0052cb] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B] grid place-items-center shadow-lg group-hover:scale-105 transition-transform">
                      <Play className="size-5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
                <div className="p-6 space-y-2">
                  <h2 className="font-bricolage text-xl font-bold text-ink">{video.title}</h2>
                  <p className="text-sm text-neutral-600 dark:text-slate-300 line-clamp-3">{video.summary}</p>
                </div>
              </SmartLink>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
