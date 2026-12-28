import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { PageBuilderBlockSchema, serializeJsonLdSafe } from '@covision/shared'
import { ArchitecturalContactSection } from '../components/contact/ArchitecturalContactSection'
import { PageBuilderRenderer } from '../components/blocks/PageBuilderRenderer'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { EngineeringCapabilitiesBand } from '../components/shared/EngineeringCapabilitiesBand'
import { CmsErrorBanner } from '../components/ui/CmsStates'
import { HoverArrow } from '../components/ui/HoverArrow'
import { SafeMediaImage } from '../components/ui/SafeMediaImage'
import { SectionEyebrow } from '../components/ui/SectionEyebrow'
import { SmartLink } from '../components/ui/SmartLink'
import { getServicePageStandard } from '../lib/service-page-standard'
import { resolvePublicMediaBaseUrl } from '../lib/media-url'
import { buildHeadMeta, buildWebPageSchema, resolveCanonicalBaseUrl } from '../lib/seo'
import {
  fetchPublishedPageBySlug,
  fetchPublishedServices,
  fetchPublishedTechnologies,
  fetchSiteChromeGlobals,
} from '../server/cms/content-api'

const getServicesIndexFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [chrome, pageRes, servicesRes, techRes] = await Promise.all([
    fetchSiteChromeGlobals(),
    fetchPublishedPageBySlug('services'),
    fetchPublishedServices(),
    fetchPublishedTechnologies(),
  ])
  return {
    chrome,
    page: pageRes.page,
    services: servicesRes.services,
    technologies: techRes.technologies,
    cmsUnavailable: chrome.cmsUnavailable || pageRes.cmsUnavailable || servicesRes.cmsUnavailable,
  }
})

export const Route = createFileRoute('/services/')({
  loader: () => getServicesIndexFn(),
  head: ({ loaderData }) => {
    const page = loaderData?.page
    const chrome = loaderData?.chrome
    const seoResult = buildHeadMeta({
      title: page?.seo?.metaTitle || page?.title || 'Enterprise Services & Cloud Engineering',
      description: page?.seo?.metaDescription || page?.summary,
      pathname: '/services',
      seo: page?.seo,
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
    })
    return { meta: seoResult.meta, links: seoResult.links }
  },
  component: ServicesPage,
})

function ServicesPage() {
  const { chrome, page, services, technologies, cmsUnavailable } = Route.useLoaderData()
  const publicMediaBaseUrl = chrome.publicMediaBaseUrl

  const firstHeroParsed =
    Array.isArray(page?.sections) && page.sections[0]
      ? PageBuilderBlockSchema.safeParse(page.sections[0])
      : null
  const heroBlock =
    firstHeroParsed?.success && firstHeroParsed.data.blockType === 'hero'
      ? firstHeroParsed.data
      : null

  const servicesJsonLd = buildWebPageSchema({
    type: 'CollectionPage',
    name: page?.title || 'Enterprise Services & Cloud Engineering',
    description: page?.summary || 'Intelligent software, cloud platforms and AI workflows, delivered through six focused practices.',
    pathname: '/services',
    canonicalBaseUrl: resolveCanonicalBaseUrl(chrome.globalSeo),
    dateModified: page?.updatedAt,
  })

  return (
    <div className="w-full overflow-x-clip bg-paper text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(servicesJsonLd) }}
      />
      {cmsUnavailable ? (
        <div className="mx-auto max-w-7xl px-4 pt-24">
          <CmsErrorBanner />
        </div>
      ) : null}

      <PageHeroBanner
        eyebrow={heroBlock?.eyebrow || 'Services'}
        headline={heroBlock?.headline || page?.title || 'Empowering a Better Tomorrow.'}
        subheadline={
          heroBlock?.subheadline ||
          page?.summary ||
          'Intelligent software, cloud platforms and AI workflows, delivered through six focused practices.'
        }
        heroMedia={heroBlock?.media || services[0]?.heroImage}
        publicMediaBaseUrl={publicMediaBaseUrl}
        canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Services' }]}
        tone="dark"
      />

      {services.length > 0 ? (
        <section
          id="capabilities-grid"
          className="section-y bg-paper border-b border-ink-line font-inter-tight"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <SectionEyebrow number="01" label="Our practices" tone="dark" />
              <h2 className="mt-3 font-bricolage text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-ink leading-[1.08]">
                Six practices,{' '}
                <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#7CD5C7]">one delivery team.</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
              {services.map((card, idx) => {
                const num = card.serviceNumber || `0${idx + 1}`
                const summary = getServicePageStandard(card.slug).heroSummary
                return (
                  <SmartLink
                    key={`${card.slug}-${idx}`}
                    href={`/services/${card.slug}`}
                    className="group flex flex-col"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-slate-900">
                      <SafeMediaImage
                        media={card.heroImage}
                        publicMediaBaseUrl={publicMediaBaseUrl}
                        fallbackAlt={card.title}
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="flex flex-1 flex-col pt-5">
                      <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Practice {num}
                      </span>
                      <h3 className="mt-2 font-bricolage text-xl font-semibold leading-snug text-ink transition-colors group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7]">
                        {card.title}
                      </h3>
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-neutral-600 dark:text-slate-300">{summary}</p>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#0052cb] dark:text-[#7CD5C7]">
                        <span>View practice</span>
                        <HoverArrow />
                      </span>
                    </div>
                  </SmartLink>
                )
              })}
            </div>

            {/* Typical Delivery Pacing & Time-to-Value Overview (Roadmap Sec 5 R145) */}
            <div className="mt-10 rounded-3xl bg-white dark:bg-[#1C2541] stripe-card p-6 sm:p-8 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <span className="font-mono text-[0.6875rem] font-bold uppercase tracking-wider text-[#0052cb] dark:text-[#7CD5C7]">
                    Indicative Time-to-Value
                  </span>
                  <h3 className="mt-1 font-bricolage text-xl sm:text-2xl font-bold text-[#0A1628] dark:text-white">
                    Structured delivery pacing from scoping to handover
                  </h3>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-300">
                  Exact milestones agreed per SOW based on system scope
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  {
                    phase: 'Weeks 1–2 · Discovery & Design',
                    summary: 'Architecture validation, risk mapping, backlog definition, and technical specification sign-off.',
                  },
                  {
                    phase: 'Sprint 1–2 · First Working Release',
                    summary: 'Interactive staging demos every two weeks so stakeholders verify tangible progress early.',
                  },
                  {
                    phase: 'Cutover · Production & Stewardship',
                    summary: 'Verified release gates, full source & schema handover, and optional ongoing maintenance.',
                  },
                ].map((item) => (
                  <div
                    key={item.phase}
                    className="rounded-2xl bg-[#F8FAFC] dark:bg-[#0B132B]/70 border border-slate-200/80 dark:border-[#3A506B]/85 p-4 space-y-1.5"
                  >
                    <div className="font-mono text-[0.6875rem] font-bold uppercase tracking-wider text-[#0052cb] dark:text-[#7CD5C7]">
                      {item.phase}
                    </div>
                    <p className="text-xs sm:text-sm text-[#425466] dark:text-slate-300 leading-relaxed">
                      {item.summary}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {Array.isArray(page?.sections) && page.sections.length > 2 ? (
              <div className="mt-12">
                <PageBuilderRenderer
                  blocks={page.sections.slice(2)}
                  publicMediaBaseUrl={publicMediaBaseUrl}
                />
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      <EngineeringCapabilitiesBand
        services={services}
        technologies={technologies}
        sectionNumber="02"
        contextLabel="Engineering Excellence & Quality Gates"
      />

      <ArchitecturalContactSection
        companyInfo={chrome.companyInfo}
        services={services}
        sectionNumber="03"
      />
    </div>
  )
}
