import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { BarChart3, Brain, Cloud, Code2, Palette, Smartphone } from 'lucide-react'
import { PageBuilderBlockSchema } from '@covision/shared'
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
import { buildHeadMeta } from '../lib/seo'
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

function getServiceIcon(slug: string) {
  if (slug.includes('software')) return Code2
  if (slug.includes('app')) return Smartphone
  if (slug.includes('data')) return BarChart3
  if (slug.includes('cloud')) return Cloud
  if (slug.includes('ai')) return Brain
  if (slug.includes('ux') || slug.includes('design')) return Palette
  return Code2
}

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

  return (
    <div className="w-full overflow-x-clip bg-paper text-ink">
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
        actions={
          <>
            <a
              href="#capabilities-grid"
              className="group inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0052cb] hover:bg-[#003da8] text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <span>Explore our {services.length} practices</span>
              <HoverArrow />
            </a>
            <SmartLink
              href="/contact?intent=project"
              className="group inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-paper hover:bg-neutral-100 text-neutral-800 border border-ink-line text-xs sm:text-sm font-semibold shadow-xs transition-colors"
            >
              <span>Discuss your project</span>
              <HoverArrow />
            </SmartLink>
          </>
        }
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
                <span className="font-editorial italic font-normal text-[#0052cb]">one delivery team.</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {services.map((card, idx) => {
                const Icon = getServiceIcon(card.slug)
                const num = card.serviceNumber || `0${idx + 1}`
                const summary = getServicePageStandard(card.slug).heroSummary
                return (
                  <SmartLink
                    key={`${card.slug}-${idx}`}
                    href={`/services/${card.slug}`}
                    className="group flex flex-col overflow-hidden rounded-2xl bg-white stripe-card"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-slate-900">
                      <SafeMediaImage
                        media={card.heroImage}
                        publicMediaBaseUrl={publicMediaBaseUrl}
                        fallbackAlt={card.title}
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-6">
                      <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#0052cb]">
                        <Icon className="size-4" aria-hidden="true" />
                        <span>Practice {num}</span>
                      </div>
                      <h3 className="mt-2.5 font-bricolage text-xl font-bold leading-snug text-ink transition-colors group-hover:text-[#0052cb]">
                        {card.title}
                      </h3>
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-neutral-600">{summary}</p>
                      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0052cb]">
                        <span>View practice</span>
                        <HoverArrow />
                      </span>
                    </div>
                  </SmartLink>
                )
              })}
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
