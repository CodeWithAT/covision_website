import { useEffect, useRef } from 'react'
import { createFileRoute, notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { setResponseStatus } from '@tanstack/react-start/server'
import {
  CheckCircle2,
  ChevronDown,
  Compass,
  FileText,
  Hammer,
  Layers,
  LifeBuoy,
  PenTool,
  Plug,
  Rocket,
  ShieldCheck,
  Target,
} from 'lucide-react'
import { serializeJsonLdSafe } from '@covision/shared'
import { LexicalRenderer } from '../components/LexicalRenderer'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { CmsEmptyState } from '../components/ui/CmsStates'
import { CtaPill } from '../components/ui/CtaPill'
import { HoverArrow } from '../components/ui/HoverArrow'
import { SectionEyebrow } from '../components/ui/SectionEyebrow'
import { SmartLink } from '../components/ui/SmartLink'
import {
  anonymizePendingCaseStudy,
  filterPublicTechnologies,
  getProductMaturity,
  sanitizePublicClaimText,
} from '../lib/credibility-governance'
import { getBalancedGridClass } from '../lib/layout-grid'
import { resolvePublicMediaBaseUrl } from '../lib/media-url'
import { trackAnalyticsEvent } from '../lib/analytics'
import {
  DELIVERY_STAGE_ORDER,
  getServicePageStandard,
  SERVICE_PAGE_PARTS,
  type DeliveryStageName,
} from '../lib/service-page-standard'
import {
  buildCanonicalUrl,
  buildHeadMeta,
  buildOrganizationSchema,
  buildWebPageSchema,
  resolveCanonicalBaseUrl,
} from '../lib/seo'
import {
  fetchPublishedCaseStudies,
  fetchPublishedSaaSProducts,
  fetchPublishedServiceBySlug,
  fetchPublishedServices,
  fetchSiteChromeGlobals,
} from '../server/cms/content-api'

const STAGE_ICONS: Record<DeliveryStageName, typeof Compass> = {
  Discovery: Compass,
  Design: PenTool,
  Build: Hammer,
  'Quality assurance': ShieldCheck,
  Deployment: Rocket,
  Support: LifeBuoy,
}

const getServiceBySlugFn = createServerFn({ method: 'GET' })
  .validator((input: { slug: string }) => input)
  .handler(async ({ data }) => {
    const [chrome, serviceRes, allServicesRes, studiesRes, productsRes] = await Promise.all([
      fetchSiteChromeGlobals(),
      fetchPublishedServiceBySlug(data.slug),
      fetchPublishedServices(),
      fetchPublishedCaseStudies(),
      fetchPublishedSaaSProducts(),
    ])
    if (!serviceRes.service && !serviceRes.cmsUnavailable) {
      setResponseStatus(404, 'Not Found')
    }
    const targetService = serviceRes.service
    const matchedStudies = targetService
      ? studiesRes.caseStudies.filter((cs) =>
          (cs.services || []).some((rel) =>
            typeof rel === 'object' && rel !== null
              ? rel.slug === targetService.slug || rel.id === targetService.id
              : rel === targetService.id,
          ),
        )
      : []
    const proofIsDirect = matchedStudies.length > 0
    const featuredCaseStudies = proofIsDirect
      ? matchedStudies.slice(0, 2)
      : studiesRes.caseStudies.slice(0, 2)
    return {
      chrome,
      service: serviceRes.service,
      normalizedSlug: serviceRes.normalizedSlug,
      siblingServices: allServicesRes.services.filter(
        (s) => s.slug !== serviceRes.normalizedSlug,
      ),
      featuredCaseStudies,
      proofIsDirect,
      products: productsRes.products,
      cmsUnavailable: chrome.cmsUnavailable || serviceRes.cmsUnavailable,
    }
  })

export const Route = createFileRoute('/services/$slug')({
  loader: async ({ params }) => {
    const data = await getServiceBySlugFn({ data: { slug: params.slug } })
    if (!data.service && !data.cmsUnavailable) {
      throw notFound()
    }
    return data
  },
  head: ({ loaderData, params }) => {
    const srv = loaderData?.service
    const chrome = loaderData?.chrome
    const pathSlug = srv?.slug || params.slug
    const standard = getServicePageStandard(pathSlug)
    const seo = buildHeadMeta({
      title: srv?.seo?.metaTitle || srv?.title || 'Engineering Service',
      description: srv?.seo?.metaDescription || standard.heroSummary,
      pathname: `/services/${pathSlug}`,
      seo: srv?.seo,
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
      forceNoIndex: !srv,
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: ServiceDetailPage,
})

function ServiceDetailPage() {
  const { chrome, service, siblingServices, featuredCaseStudies, proofIsDirect, products } =
    Route.useLoaderData()
  const engagedSlugRef = useRef<string | null>(null)
  useEffect(() => {
    const s = service?.slug
    if (!s || engagedSlugRef.current === s) return
    engagedSlugRef.current = s
    trackAnalyticsEvent(
      'service_engaged',
      { service_slug: s, page_path: `/services/${s}`, category: 'services' },
      { dedupeKey: `svc:${s}` },
    )
  }, [service?.slug])

  if (!service) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <CmsEmptyState
          title="Service Unavailable"
          description="Unable to load this engineering practice right now."
        />
      </div>
    )
  }

  const publicMediaBaseUrl = chrome.publicMediaBaseUrl
  const standard = getServicePageStandard(service.slug)
  const techs = filterPublicTechnologies(service.technologies).filter(
    (t): t is Exclude<typeof t, string | number> => Boolean(t) && typeof t === 'object',
  )
  const relatedProduct = standard.relatedProduct
    ? products.find((p) => p.slug === standard.relatedProduct!.slug) ?? null
    : null
  const relatedMaturity = relatedProduct ? getProductMaturity(relatedProduct.slug) : null

  const serviceQuery = encodeURIComponent(service.title)
  const primaryHref = `/contact?intent=${standard.nextStep.intent}&service=${serviceQuery}`
  const technicalHref = `/contact?intent=technical&service=${serviceQuery}`
  const safeSummary = sanitizePublicClaimText(service.summary)
  const safeSla = sanitizePublicClaimText(service.sla)

  const canonicalBase = resolveCanonicalBaseUrl(chrome.globalSeo)
  const pageUrl =
    buildCanonicalUrl(`/services/${service.slug}`, canonicalBase) ||
    `${canonicalBase}/services/${service.slug}`
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildWebPageSchema({
        includeContext: false,
        name: service.title,
        description: standard.heroSummary,
        pathname: `/services/${service.slug}`,
        canonicalBaseUrl: canonicalBase,
        dateModified: service.updatedAt,
      }),
      {
        '@type': 'Service',
        '@id': `${pageUrl}#service`,
        name: service.title,
        serviceType: standard.plainTitle,
        description: standard.heroSummary,
        url: pageUrl,
        provider: buildOrganizationSchema({
          siteName: chrome.websiteSettings?.siteName,
          companyInfo: chrome.companyInfo,
          canonicalBaseUrl: canonicalBase,
        }),
      },
    ],
  }

  return (
    <div className="w-full overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(jsonLd) }}
      />

      <PageHeroBanner
        eyebrow={`Practice ${service.serviceNumber || 'Core'} • ${standard.plainTitle}`}
        headline={service.title}
        subheadline={standard.heroSummary}
        heroMedia={service.heroImage}
        publicMediaBaseUrl={publicMediaBaseUrl}
        canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Services', href: '/services' },
          { label: service.title },
        ]}
        backLabel="All Services Overview"
        backHref="/services"
        tone="dark"
      />

      {/* Sticky section jump bar */}
      <nav
        aria-label="On this page"
        className="sticky top-[70px] z-30 bg-white/95 dark:bg-[#1C2541]/95 backdrop-blur-md border-b border-slate-200/90 dark:border-[#3A506B]/85"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 overflow-x-auto no-scrollbar">
          <ol className="flex items-center gap-1.5 min-w-max py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
            {SERVICE_PAGE_PARTS.map((part) => (
              <li key={part.id}>
                <a
                  href={`#${part.id}`}
                  className="inline-flex items-center min-h-[34px] px-3.5 rounded-full hover:bg-blue-50 dark:hover:bg-[#3A506B]/60 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cb] dark:focus-visible:ring-[#7CD5C7]"
                >
                  <span>{part.label}</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </nav>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-14 stripe-guide-bg">
        {/* Overview & Challenge */}
        <section id="problem" className="scroll-mt-32 rounded-3xl bg-white dark:bg-[#1C2541] stripe-card p-6 sm:p-10 space-y-6">
          <SectionEyebrow label="Challenge & focus" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 space-y-4 flex flex-col justify-center">
              <h2 className="font-bricolage text-2xl sm:text-4xl font-bold tracking-[-0.03em] text-[#0A1628] dark:text-white leading-[1.1]">
                {standard.businessProblem.headline}
              </h2>
              <p className="text-base text-[#425466] dark:text-slate-300 leading-relaxed">{standard.businessProblem.body}</p>
            </div>
            <div className="lg:col-span-5 rounded-2xl bg-[#1C2541] dark:bg-[#1C2541] border border-white/10 text-white p-6 space-y-4 flex flex-col justify-center">
              <div className="font-mono text-[0.6875rem] font-bold uppercase tracking-wider text-zinc-300">
                Common enterprise signals
              </div>
              <ul className="space-y-3">
                {standard.businessProblem.signals.map((signal) => (
                  <li key={signal} className="flex items-start gap-2.5 text-sm text-slate-200 leading-snug">
                    <Target className="size-4 text-zinc-300 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{signal}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Measurable Outcomes Strip */}
        <section id="outcome" className="scroll-mt-32 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <SectionEyebrow label="Target outcomes" />
            <span className="font-mono text-[0.6875rem] text-slate-500 dark:text-slate-300">
              Baselines &amp; targets calibrated during discovery
            </span>
          </div>
          <div className="rounded-3xl bg-white dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-slate-200 dark:divide-[#3A506B]/80 overflow-hidden">
            {standard.outcomes.map((outcome) => (
              <div
                key={outcome.dimension}
                className="p-6 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-[#3A506B]/45 border border-blue-100 dark:border-[#3A506B]/85 font-mono text-[0.65625rem] font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-300">
                    {outcome.dimension}
                  </span>
                  <p className="font-bricolage text-base font-bold text-[#0A1628] dark:text-white leading-snug">
                    {outcome.improvement}
                  </p>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-300 leading-relaxed pt-3 border-t border-dashed border-slate-200 dark:border-[#3A506B]/85">
                  {outcome.measuredBy}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Capabilities Bento Matrix */}
        <section id="capabilities" className="scroll-mt-32 space-y-6">
          <SectionEyebrow label="Core capabilities" />
          <div className="rounded-3xl border border-slate-200 dark:border-[#3A506B]/85 bg-slate-200/80 dark:bg-[#3A506B]/50 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px overflow-hidden shadow-xs">
            {standard.capabilities.map((cap) => (
              <div key={cap.title} className="bg-white dark:bg-[#1C2541] p-6 sm:p-7 space-y-3 flex flex-col justify-between">
                <div className="space-y-2.5">
                  <span className="inline-flex size-8 rounded-lg bg-blue-50 dark:bg-[#3A506B]/45 border border-blue-100 dark:border-[#3A506B]/85 text-[#0052cb] dark:text-slate-200 items-center justify-center">
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                  </span>
                  <h3 className="font-bricolage text-lg font-bold text-[#0A1628] dark:text-white leading-snug">{cap.title}</h3>
                  <p className="text-sm text-[#425466] dark:text-slate-300 leading-relaxed">{cap.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Solution Blueprints */}
        <section id="use-cases" className="scroll-mt-32 space-y-6">
          <SectionEyebrow label="Where this applies" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {standard.useCases.map((uc) => (
              <article key={uc.title} className="rounded-3xl bg-white dark:bg-[#1C2541] stripe-card p-6 sm:p-7 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <span className="inline-block px-2.5 py-1 rounded-full bg-slate-100 dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 text-[0.6875rem] font-semibold text-slate-700 dark:text-slate-300">
                    {uc.buyer}
                  </span>
                  <h3 className="font-bricolage text-xl font-bold text-[#0A1628] dark:text-white leading-snug">{uc.title}</h3>
                  <p className="text-sm text-[#425466] dark:text-slate-300 leading-relaxed">{uc.scenario}</p>
                </div>
                <div className="rounded-xl bg-blue-50/70 dark:bg-[#1C1C22] border border-blue-100 dark:border-[#3A506B]/85 px-4 py-3 text-xs sm:text-sm font-semibold text-[#0A1628] dark:text-slate-100">
                  {uc.result}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Dark High-Contrast Delivery Lifecycle */}
        <section id="delivery" className="scroll-mt-32 rounded-3xl bg-[#1C2541] border border-white/10 text-white p-6 sm:p-10 space-y-7 relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
            <SectionEyebrow label="How we deliver" tone="light" />
            <span className="text-[0.71875rem] font-mono text-zinc-400">
              Structured 6-stage lifecycle · weekly demos &amp; milestones
            </span>
          </div>
          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {DELIVERY_STAGE_ORDER.map((stageName, idx) => {
              const stage = standard.delivery.find((d) => d.stage === stageName)
              if (!stage) return null
              const Icon = STAGE_ICONS[stageName]
              return (
                <li
                  key={stageName}
                  className="rounded-2xl bg-white/[0.06] border border-white/10 p-5 space-y-2.5 backdrop-blur-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[0.6875rem] font-bold text-zinc-300">
                      0{idx + 1} · {stageName}
                    </span>
                    <Icon className="size-4 text-zinc-300" aria-hidden="true" />
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">{stage.summary}</p>
                </li>
              )
            })}
          </ol>
        </section>

        {/* Technology & Integrations */}
        <section id="technology" className="scroll-mt-32 space-y-6">
          <SectionEyebrow label="Technology & integrations" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#1C2541] stripe-card p-6 sm:p-7 space-y-4">
              <div className="font-mono text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                Production engineering stack
              </div>
              {techs.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {techs.map((tech) => (
                    <span
                      key={tech.slug}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 px-3 py-1.5 text-xs font-mono font-semibold text-[#0A1628] dark:text-slate-200"
                    >
                      <Layers className="size-3.5 text-[#0052cb] dark:text-slate-200" aria-hidden="true" />
                      <span>{tech.name}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#425466] dark:text-slate-300">
                  Architecture stack is aligned to your cloud environment and team skills during discovery.
                </p>
              )}
            </div>
            <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#1C2541] stripe-card p-6 sm:p-7 space-y-4">
              <div className="font-mono text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                Integration architecture
              </div>
              <ul className="space-y-2.5">
                {standard.integrationFocus.map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-sm text-[#425466] dark:text-slate-300">
                    <Plug className="size-4 text-[#0052cb] dark:text-slate-200 shrink-0" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Plain-language first, deeper technical detail below (Roadmap Section 3) */}
          {(service.deliverables && service.deliverables.length > 0) || service.detailedModalBody ? (
            <details className="group rounded-2xl bg-white dark:bg-[#1C2541] stripe-card overflow-hidden">
              <summary className="cursor-pointer list-none px-6 py-4 sm:py-5 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/80 dark:hover:bg-[#1C2541]/80 transition-colors">
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="size-9 rounded-xl bg-blue-50 dark:bg-[#3A506B]/45 border border-blue-100 dark:border-[#3A506B]/85 text-[#0052cb] dark:text-slate-200 flex items-center justify-center shrink-0">
                    <FileText className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="font-bricolage text-base font-bold text-[#0A1628] dark:text-white">
                      Technical specification for engineering reviewers
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5">
                      Deliverables breakdown, architectural scope, and review commitment
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 font-mono text-xs font-semibold text-[#0052cb] dark:text-slate-200 shrink-0">
                  <span className="group-open:hidden">Expand</span>
                  <span className="hidden group-open:inline">Collapse</span>
                  <ChevronDown
                    className="size-3.5 transition-transform duration-200 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </span>
              </summary>
              <div className="px-6 pb-6 pt-4 space-y-6 border-t border-slate-100 dark:border-[#3A506B]/65">
                {safeSummary ? (
                  <p className="text-sm text-[#425466] dark:text-slate-300 leading-relaxed">{safeSummary}</p>
                ) : null}
                {safeSla ? (
                  <div className="rounded-xl bg-blue-50 dark:bg-[#3A506B]/45 border border-blue-200 dark:border-[#3A506B]/85 px-4 py-3 flex items-center gap-2 text-xs md:text-sm font-medium text-[#0052cb] dark:text-slate-300">
                    <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                    <span>Delivery commitment: {safeSla}</span>
                  </div>
                ) : null}
                {service.deliverables && service.deliverables.length > 0 ? (
                  <div className={`grid ${getBalancedGridClass(service.deliverables.length, 3)} gap-4`}>
                    {service.deliverables.map((d, idx) => (
                      <div key={`${d.label}-${idx}`} className="rounded-xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 p-4 space-y-1.5">
                        <div className="font-bricolage text-sm font-bold text-[#0A1628] dark:text-white">
                          {sanitizePublicClaimText(d.label)}
                        </div>
                        {d.detail ? (
                          <p className="text-xs text-[#425466] dark:text-slate-300 leading-relaxed">
                            {sanitizePublicClaimText(d.detail)}
                          </p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : null}
                {service.detailedModalBody ? <LexicalRenderer content={service.detailedModalBody} /> : null}
              </div>
            </details>
          ) : null}
        </section>

        {/* 07 Proof */}
        <section id="proof" className="scroll-mt-32 space-y-6">
          <SectionEyebrow number="07" label="Proof" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#1C2541] stripe-card p-6 sm:p-8 flex flex-col justify-between gap-5">
              <div className="space-y-4 flex-1 flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                    {proofIsDirect ? 'Related delivery profiles' : 'Representative delivery profiles'}
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-[#3A506B]/45 border border-blue-100 dark:border-[#3A506B]/85 font-mono text-[0.625rem] font-bold text-[#0052cb] dark:text-slate-300">
                    {proofIsDirect ? 'Representative Profile' : 'Adjacent Profile'}
                  </span>
                </div>

                {featuredCaseStudies.length > 0 ? (
                  <div
                    className={`grid ${getBalancedGridClass(featuredCaseStudies.length, 2)} gap-4 flex-1`}
                  >
                    {featuredCaseStudies.map((cs) => {
                      const safeStudy = anonymizePendingCaseStudy(cs)
                      const isSingleFeatured = featuredCaseStudies.length === 1
                      return (
                        <SmartLink
                          key={cs.slug}
                          href={`/case-studies/${cs.slug}`}
                          className={`group rounded-2xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 hover:border-[#0052cb]/50 dark:hover:border-[#7CD5C7]/70 hover:bg-blue-50/30 dark:hover:bg-[#3A506B] transition-colors flex flex-col justify-between gap-4 ${
                            isSingleFeatured ? 'p-6 sm:p-7' : 'p-5'
                          }`}
                        >
                          <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono text-[0.6875rem] font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-200">
                                {safeStudy.industryLabel}
                              </span>
                              {safeStudy.metricValue ? (
                                <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 font-mono text-[0.65625rem] font-bold text-[#0A1628] dark:text-white">
                                  {safeStudy.metricValue}
                                  {safeStudy.metricLabel ? ` · ${safeStudy.metricLabel}` : ''}
                                </span>
                              ) : null}
                            </div>
                            <h3
                              className={`font-bricolage font-bold text-[#0A1628] dark:text-white group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors leading-snug ${
                                isSingleFeatured ? 'text-lg sm:text-xl' : 'text-base'
                              }`}
                            >
                              {safeStudy.title}
                            </h3>
                            <p
                              className={`text-[#425466] dark:text-slate-300 leading-relaxed ${
                                isSingleFeatured ? 'text-sm' : 'text-xs line-clamp-3'
                              }`}
                            >
                              {sanitizePublicClaimText(safeStudy.summary)}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-slate-200 pt-1">
                            <span>Read engagement profile</span>
                            <HoverArrow />
                          </span>
                        </SmartLink>
                      )
                    })}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 p-6 flex-1 flex items-center">
                    <p className="text-sm text-[#425466] dark:text-slate-300">
                      Approved delivery profiles are published here as clients grant permission.
                    </p>
                  </div>
                )}
              </div>

              <p className="pt-4 border-t border-dashed border-slate-200 dark:border-[#3A506B]/85 text-[0.71875rem] font-mono text-slate-500 dark:text-slate-300">
                {proofIsDirect
                  ? 'Client identities are anonymised unless written approval is on file.'
                  : 'Profiles shown are from adjacent practices and illustrate how we work; client identities are anonymised unless written approval is on file.'}
              </p>
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between gap-5">
              <div className="rounded-3xl bg-white dark:bg-[#1C2541] stripe-card p-6 sm:p-7 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-mono text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                      Sample deliverable
                    </div>
                    <span className="size-8 rounded-lg bg-blue-50 dark:bg-[#3A506B]/45 border border-blue-100 dark:border-[#3A506B]/85 text-[#0052cb] dark:text-slate-200 flex items-center justify-center shrink-0">
                      <FileText className="size-4" aria-hidden="true" />
                    </span>
                  </div>
                  <h3 className="font-bricolage text-lg font-bold text-[#0A1628] dark:text-white leading-snug">
                    See how we scope and document this practice
                  </h3>
                  <p className="text-sm text-[#425466] dark:text-slate-300 leading-relaxed">
                    Request a sample architecture brief or a short walkthrough with the engineers who would lead your work.
                  </p>
                </div>
                <SmartLink
                  href={technicalHref}
                  className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-slate-200"
                >
                  <span>Request a sample brief</span>
                  <HoverArrow />
                </SmartLink>
              </div>

              {relatedProduct && relatedMaturity && standard.relatedProduct ? (
                <SmartLink
                  href={`/saas/${relatedProduct.slug}`}
                  className="group block rounded-3xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 hover:border-[#0052cb]/50 dark:hover:border-[#7CD5C7]/70 p-6 sm:p-7 space-y-2.5 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                      {standard.relatedProduct.caption}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[0.625rem] font-mono font-bold ${relatedMaturity.badgeClasses}`}
                    >
                      <span className={`size-1.5 rounded-full ${relatedMaturity.dotClass}`} />
                      {relatedMaturity.status}
                    </span>
                  </div>
                  <div className="font-bricolage text-lg font-bold text-[#0A1628] dark:text-white group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors">
                    {relatedProduct.name}
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-slate-200">
                    <span>{relatedMaturity.tailoredCta}</span>
                    <HoverArrow />
                  </span>
                </SmartLink>
              ) : null}
            </div>
          </div>
        </section>

        {/* 08 Service-specific next step */}
        <section
          id="next-step"
          className="scroll-mt-32 rounded-3xl bg-[#1C2541] border border-white/10 text-white p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
        >
          <div className="space-y-2 max-w-2xl">
            <div className="font-mono text-[0.6875rem] uppercase tracking-[0.18em] text-zinc-300">
              Next Step
            </div>
            <h2 className="font-bricolage text-2xl sm:text-3xl font-bold">{standard.nextStep.label}</h2>
            <p className="text-sm text-slate-300 leading-relaxed">{standard.nextStep.description}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <CtaPill href={primaryHref} variant="brand">
              {standard.nextStep.label}
            </CtaPill>
            <CtaPill href={technicalHref} variant="glass">
              Book a technical consultation
            </CtaPill>
          </div>
        </section>

        {siblingServices.length > 0 ? (
          <section className="space-y-5 border-t border-neutral-200 dark:border-[#3A506B]/85 pt-10">
            <h2 className="font-bricolage text-2xl font-bold text-ink">Explore related practices</h2>
            <div className={`grid ${getBalancedGridClass(Math.min(siblingServices.length, 3), 3)} gap-4`}>
              {siblingServices.slice(0, 3).map((sib) => {
                const sibStandard = getServicePageStandard(sib.slug)
                return (
                  <SmartLink
                    key={sib.slug}
                    href={`/services/${sib.slug}`}
                    className="rounded-2xl bg-white dark:bg-[#1C2541] border border-neutral-200 dark:border-[#3A506B]/85 p-5 hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 transition-colors space-y-1.5"
                  >
                    <div className="font-mono text-xs text-[#0052cb] dark:text-slate-200 font-bold">
                      Practice {sib.serviceNumber || ''}
                    </div>
                    <div className="font-bricolage text-base font-bold text-ink">{sib.title}</div>
                    <p className="text-xs text-neutral-600 dark:text-slate-300 line-clamp-2">{sibStandard.heroSummary}</p>
                  </SmartLink>
                )
              })}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  )
}
