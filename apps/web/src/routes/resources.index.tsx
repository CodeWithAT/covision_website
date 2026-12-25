import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { FileText } from 'lucide-react'
import { serializeJsonLdSafe } from '@covision/shared'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { ContinueExploringStrip } from '../components/shared/ContinueExploringStrip'
import { CmsEmptyState, CmsErrorBanner } from '../components/ui/CmsStates'
import { PaginationBar } from '../components/ui/PaginationBar'
import { SmartLink } from '../components/ui/SmartLink'
import { getBalancedGridClass } from '../lib/layout-grid'
import { resolvePublicMediaBaseUrl } from '../lib/media-url'
import {
  buildPaginatedSeoPaths,
  paginateItems,
  validateOptionalPageSearch,
} from '../lib/pagination'
import { buildHeadMeta, buildWebPageSchema, resolveCanonicalBaseUrl } from '../lib/seo'
import { fetchPublishedResources, fetchSiteChromeGlobals } from '../server/cms/content-api'

const getResourcesIndexFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [chrome, res] = await Promise.all([
    fetchSiteChromeGlobals(),
    fetchPublishedResources({ limit: 50 }),
  ])
  return {
    chrome,
    resources: res.resources,
    cmsUnavailable: chrome.cmsUnavailable || res.cmsUnavailable,
  }
})

export const Route = createFileRoute('/resources/')({
  validateSearch: validateOptionalPageSearch,
  loaderDeps: ({ search }) => ({ page: search.page ?? 1 }),
  loader: () => getResourcesIndexFn(),
  head: ({ loaderData, match }) => {
    const chrome = loaderData?.chrome
    const canonicalBase = resolveCanonicalBaseUrl(chrome?.globalSeo)
    const paged = paginateItems(loaderData?.resources || [], match.search.page ?? 1)
    const { pathname, prevUrl, nextUrl } = buildPaginatedSeoPaths({
      basePath: '/resources',
      currentPage: paged.currentPage,
      totalPages: paged.totalPages,
      canonicalBaseUrl: canonicalBase,
    })
    const seo = buildHeadMeta({
      title:
        paged.currentPage > 1
          ? `Technical Whitepapers, Guides & Checklists — Page ${paged.currentPage}`
          : 'Technical Whitepapers, Guides & Checklists',
      description:
        'Enterprise playbooks, implementation checklists, and transformation guides curated by CoVision Infotech.',
      pathname,
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
      forceNoIndex: paged.outOfRange,
      prevUrl,
      nextUrl,
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: ResourcesIndexPage,
})

function ResourcesIndexPage() {
  const { chrome, resources, cmsUnavailable } = Route.useLoaderData()
  const { page } = Route.useSearch()
  const [typeFilter, setTypeFilter] = useState<string>('all')

  const filtered =
    typeFilter === 'all' ? resources : resources.filter((r) => r.resourceType === typeFilter)
  const paged = paginateItems(filtered, page ?? 1)
  const visible = paged.items
  const canonicalBase = resolveCanonicalBaseUrl(chrome.globalSeo)
  const collectionSchema = buildWebPageSchema({
    type: 'CollectionPage',
    name: 'Technical Whitepapers, Guides & Checklists',
    description:
      'Enterprise playbooks, implementation checklists, and transformation guides curated by CoVision Infotech.',
    pathname: paged.currentPage > 1 ? `/resources?page=${paged.currentPage}` : '/resources',
    canonicalBaseUrl: canonicalBase,
  })

  return (
    <div className="w-full overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(collectionSchema) }}
      />
      {cmsUnavailable ? <CmsErrorBanner /> : null}

      <PageHeroBanner
        eyebrow="Engineering Resources"
        headline="Whitepapers, Checklists & Architecture Guides"
        subheadline="Practical specifications, readiness checklists, and transformation playbooks for modern teams."
        heroMedia={chrome.websiteSettings?.brandLogo}
        publicMediaBaseUrl={chrome.publicMediaBaseUrl}
        canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Resources', href: '/insights' },
          { label: 'Guides & Playbooks' },
        ]}
        backLabel="Insights Hub"
        backHref="/insights"
        tone="dark"
        layoutVariant="hero-overlay-left"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-8">
        <div className="flex flex-wrap gap-2">
          {(['all', 'whitepaper', 'guide', 'checklist', 'datasheet'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                typeFilter === t
                  ? 'bg-[#0052cb] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B]'
                  : 'bg-white dark:bg-[#1C2541] border border-neutral-200 dark:border-[#3A506B]/85 text-neutral-700 dark:text-slate-300 hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <CmsEmptyState
            title="No Resources Published Yet"
            description="Whitepapers, guides, checklists, and datasheets appear here once approved for release."
          />
        ) : (
          <>
            <div
              className={`grid ${getBalancedGridClass(visible.length, 3)} ${
                visible.length === 1 ? 'max-w-2xl' : ''
              } gap-6`}
            >
              {visible.map((res) => (
                <SmartLink
                  key={res.slug}
                  href={`/resources/${res.slug}`}
                  className="rounded-3xl bg-white dark:bg-[#1C2541] stripe-card p-6 space-y-3"
                >
                  <div className="inline-flex items-center gap-1.5 font-mono text-[0.6875rem] uppercase text-[#0052cb] dark:text-slate-200">
                    <FileText className="size-3.5" aria-hidden="true" />
                    <span>{res.resourceType}</span>
                  </div>
                  <h2 className="font-bricolage text-xl font-bold text-ink">{res.title}</h2>
                  <p className="text-sm text-neutral-600 dark:text-slate-300 line-clamp-3">{res.summary}</p>
                </SmartLink>
              ))}
            </div>
            <PaginationBar basePath="/resources" currentPage={paged.currentPage} totalPages={paged.totalPages} />
          </>
        )}

        <ContinueExploringStrip contextTitle="Continue Exploring Guides & Solutions" />
      </div>
    </div>
  )
}
