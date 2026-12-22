import { createFileRoute, notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { setResponseStatus } from '@tanstack/react-start/server'
import { Download } from 'lucide-react'
import { serializeJsonLdSafe } from '@covision/shared'
import { LexicalRenderer } from '../components/LexicalRenderer'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { CmsEmptyState } from '../components/ui/CmsStates'
import { resolveMediaUrl, resolvePublicMediaBaseUrl } from '../lib/media-url'
import { buildHeadMeta, buildWebPageSchema, resolveCanonicalBaseUrl } from '../lib/seo'
import { fetchPublishedResourceBySlug, fetchSiteChromeGlobals } from '../server/cms/content-api'

const getResourceBySlugFn = createServerFn({ method: 'GET' })
  .validator((input: { slug: string }) => input)
  .handler(async ({ data }) => {
    const [chrome, res] = await Promise.all([
      fetchSiteChromeGlobals(),
      fetchPublishedResourceBySlug(data.slug),
    ])
    if (!res.resource && !res.cmsUnavailable) {
      setResponseStatus(404, 'Not Found')
    }
    return {
      chrome,
      resource: res.resource,
      cmsUnavailable: chrome.cmsUnavailable || res.cmsUnavailable,
    }
  })

export const Route = createFileRoute('/resources/$slug')({
  loader: async ({ params }) => {
    const data = await getResourceBySlugFn({ data: { slug: params.slug } })
    if (!data.resource && !data.cmsUnavailable) {
      throw notFound()
    }
    return data
  },
  head: ({ loaderData, params }) => {
    const res = loaderData?.resource
    const chrome = loaderData?.chrome
    const seo = buildHeadMeta({
      title: res?.seo?.metaTitle || res?.title || 'Resource',
      description: res?.seo?.metaDescription || res?.summary,
      pathname: `/resources/${res?.slug || params.slug}`,
      seo: res?.seo,
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
      forceNoIndex: !res,
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: ResourceDetailPage,
})

function ResourceDetailPage() {
  const { chrome, resource } = Route.useLoaderData()
  if (!resource) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <CmsEmptyState
          title="Resource Unavailable"
          description="Unable to load requested resource right now."
        />
      </div>
    )
  }

  const attachmentUrl = resolveMediaUrl(resource.attachment, chrome.publicMediaBaseUrl)

  const resourceJsonLd = buildWebPageSchema({
    name: resource.title,
    description: resource.summary,
    pathname: `/resources/${resource.slug}`,
    canonicalBaseUrl: resolveCanonicalBaseUrl(chrome.globalSeo),
    dateModified: resource.updatedAt,
  })

  return (
    <div className="w-full overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(resourceJsonLd) }}
      />
      <PageHeroBanner
        eyebrow={resource.resourceType}
        headline={resource.title}
        subheadline={resource.summary}
        heroMedia={resource.coverImage}
        publicMediaBaseUrl={chrome.publicMediaBaseUrl}
        canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Resources', href: '/insights' },
          { label: 'Guides', href: '/resources' },
          { label: resource.title },
        ]}
        backLabel="All Resources"
        backHref="/resources"
        tone="dark"
        layoutVariant="hero-overlay-left"
      />

      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        {attachmentUrl ? (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 px-5 py-4">
            <span className="text-sm font-medium text-[#0A1628] dark:text-white">
              Downloadable PDF / Reference Guide
            </span>
            <a
              href={attachmentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-shimmer-cobalt inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-semibold text-white"
            >
              <Download className="size-4" aria-hidden="true" />
              <span>Download Attachment</span>
            </a>
          </div>
        ) : null}

        <div className="rounded-3xl bg-white dark:bg-[#1C2541] border border-neutral-200 dark:border-[#3A506B]/85 p-6 sm:p-10 shadow-xs">
          <LexicalRenderer content={resource.body} />
        </div>
      </div>
    </div>
  )
}
