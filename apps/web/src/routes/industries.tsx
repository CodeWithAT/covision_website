import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import {
  Activity,
  Building2,
  CheckCircle2,
  Factory,
  Film,
  Layers,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react'
import { serializeJsonLdSafe } from '@covision/shared'
import { ArchitecturalContactSection } from '../components/contact/ArchitecturalContactSection'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { IndustryFootprintSection } from '../components/shared/IndustryFootprintSection'
import { CmsEmptyState, CmsErrorBanner } from '../components/ui/CmsStates'
import { HoverArrow } from '../components/ui/HoverArrow'
import { SectionEyebrow } from '../components/ui/SectionEyebrow'
import { SmartLink } from '../components/ui/SmartLink'
import {
  anonymizePendingCaseStudy,
  getProductMaturity,
  sanitizePublicClaimText,
} from '../lib/credibility-governance'
import { getBalancedGridClass } from '../lib/layout-grid'
import { resolvePublicMediaBaseUrl } from '../lib/media-url'
import { buildHeadMeta } from '../lib/seo'
import {
  fetchMediaAssetByFilename,
  fetchPublishedCaseStudies,
  fetchPublishedIndustries,
  fetchPublishedSaaSProducts,
  fetchPublishedServices,
  fetchSiteChromeGlobals,
} from '../server/cms/content-api'

const getIndustriesPageFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [chrome, industriesRes, caseStudiesRes, servicesRes, productsRes, bannerAsset] =
    await Promise.all([
      fetchSiteChromeGlobals(),
      fetchPublishedIndustries(),
      fetchPublishedCaseStudies(),
      fetchPublishedServices(),
      fetchPublishedSaaSProducts(),
      fetchMediaAssetByFilename('images_banners_case_studies_banner_4k.webp'),
    ])

  return {
    chrome,
    industries: industriesRes.industries,
    caseStudies: caseStudiesRes.caseStudies,
    services: servicesRes.services,
    products: productsRes.products,
    bannerAsset,
    cmsUnavailable: chrome.cmsUnavailable || industriesRes.cmsUnavailable,
  }
})

export const Route = createFileRoute('/industries')({
  loader: () => getIndustriesPageFn(),
  head: ({ loaderData }) => {
    const chrome = loaderData?.chrome
    const seo = buildHeadMeta({
      title: 'Industries We Serve — Enterprise Software, AI & Cloud Solutions',
      description:
        'Explore how CoVision Infotech delivers dependable software engineering, practical AI automation, and cloud modernization across commerce, financial services, healthcare, logistics, media, and manufacturing.',
      pathname: '/industries',
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: IndustriesPage,
})

function getIndustryIcon(slug: string) {
  const lower = slug.toLowerCase()
  if (lower.includes('commerce') || lower.includes('retail')) return ShoppingBag
  if (lower.includes('fin') || lower.includes('bank')) return Building2
  if (lower.includes('health') || lower.includes('life')) return Activity
  if (lower.includes('logistic') || lower.includes('supply')) return Truck
  if (lower.includes('media') || lower.includes('stream')) return Film
  if (lower.includes('manufactur') || lower.includes('iot')) return Factory
  return Layers
}

function IndustriesPage() {
  const { chrome, industries, caseStudies, services, products, bannerAsset, cmsUnavailable } =
    Route.useLoaderData()

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Industries Served by CoVision Infotech',
    description:
      'Sector-focused software engineering, AI automation, and cloud modernization practices tailored to regulated and high-scale enterprises.',
    provider: {
      '@type': 'Organization',
      name: chrome.websiteSettings?.siteName || 'CoVision Infotech',
    },
  }

  return (
    <div className="w-full overflow-x-clip bg-white dark:bg-[#0B132B] text-[#0A1628] dark:text-slate-100 font-inter-tight">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(jsonLd) }}
      />

      {cmsUnavailable ? (
        <div className="mx-auto max-w-7xl px-4 pt-24">
          <CmsErrorBanner />
        </div>
      ) : null}

      <PageHeroBanner
        eyebrow="Industries & Sector Focus"
        headline="Technology built for how your industry operates."
        subheadline="We focus on sectors where operational reliability, data governance, and measurable customer outcomes matter most—delivering tailored software, AI workflows, and cloud foundations."
        heroMedia={bannerAsset || chrome.websiteSettings?.brandLogo}
        publicMediaBaseUrl={chrome.publicMediaBaseUrl}
        canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Industries' }]}
        tone="dark"
        layoutVariant="hero-overlay-left"
      />

      {/* Section 01: Sector Focus Matrix */}
      <section className="relative py-20 md:py-28 bg-[#F8FAFC] dark:bg-[#0B132B] stripe-guide-bg border-b border-slate-200/80 dark:border-[#3A506B]/85">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-4 max-w-3xl">
              <SectionEyebrow number="01" label="Focus Sectors" />
              <h2 className="font-bricolage text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] text-[#0A1628] dark:text-white leading-[1.06]">
                Six core sectors where our{' '}
                <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#7CD5C7]">
                  engineering runs deep.
                </span>
              </h2>
            </div>
            <p className="max-w-md text-sm sm:text-base text-[#425466] dark:text-slate-300 leading-relaxed">
              Rather than claiming every market, we focus on domains where our architecture patterns, integration playbooks, and governance standards directly reduce project risk.
            </p>
          </div>

          {industries.length === 0 ? (
            <CmsEmptyState
              title="Industry Catalog Temporarily Unavailable"
              description="Our sector capabilities are refreshed from the content repository. Contact our team directly to review relevant domain experience."
            />
          ) : (
            <div className={`grid ${getBalancedGridClass(industries.length, 3)} gap-6`}>
              {industries.map((ind, idx) => {
                const Icon = getIndustryIcon(ind.slug)
                const safeSubtitle = sanitizePublicClaimText(ind.subtitle || ind.title)
                const firstParagraph = sanitizePublicClaimText(
                  (ind.overview || '').split(/\n\s*\n/)[0] || '',
                )
                const safeSpecs = (ind.specs || []).slice(0, 3)

                return (
                  <article
                    key={ind.slug}
                    className="rounded-2xl bg-white dark:bg-[#1C2541] stripe-card p-6 sm:p-7 flex flex-col justify-between gap-6"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="size-11 rounded-xl bg-blue-50 dark:bg-[#3A506B]/45 border border-blue-100 dark:border-[#3A506B]/85 text-[#0052cb] dark:text-slate-200 flex items-center justify-center shrink-0">
                          <Icon className="size-5" aria-hidden="true" />
                        </div>
                        <span className="font-mono text-[0.6875rem] font-semibold uppercase tracking-widest text-slate-400">
                          Sector 0{idx + 1}
                        </span>
                      </div>

                      <div className="space-y-2">
                        <h3 className="font-bricolage text-xl font-bold text-[#0A1628] dark:text-white leading-snug">
                          {ind.title}
                        </h3>
                        <p className="text-xs font-semibold text-[#0052cb] dark:text-slate-200 leading-snug">
                          {safeSubtitle}
                        </p>
                      </div>

                      {firstParagraph ? (
                        <p className="text-sm text-[#425466] dark:text-slate-300 leading-relaxed line-clamp-4">
                          {firstParagraph}
                        </p>
                      ) : null}

                      {safeSpecs.length > 0 ? (
                        <ul className="pt-2 border-t border-dashed border-slate-200 dark:border-[#3A506B]/85 space-y-2">
                          {safeSpecs.map((spec, sIdx) => (
                            <li
                              key={`${spec.label}-${sIdx}`}
                              className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300"
                            >
                              <CheckCircle2
                                className="size-3.5 text-[#0052cb] dark:text-slate-200 shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <span>{sanitizePublicClaimText(spec.label)}</span>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>

                    <div className="pt-4 border-t border-slate-100 dark:border-[#3A506B]/65 flex items-center justify-between gap-3">
                      <a
                        href="#industries"
                        className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors"
                      >
                        Inspect blueprint ↓
                      </a>
                      <SmartLink
                        href={`/contact?intent=project&service=${encodeURIComponent(`${ind.title} Consultation`)}`}
                        className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-slate-200"
                      >
                        <span>Discuss scope</span>
                        <HoverArrow />
                      </SmartLink>
                    </div>
                  </article>
                )
              })}
            </div>
          )}

          {/* Sector Governance Note */}
          <div className="rounded-2xl bg-white dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3 text-xs sm:text-sm text-[#425466] dark:text-slate-300">
              <ShieldCheck className="size-4 text-[#0052cb] dark:text-slate-200 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Need compliance documentation, NDA-protected architecture samples, or sector-specific security questionnaires?
              </span>
            </div>
            <SmartLink
              href="/contact?intent=technical"
              className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-slate-200 shrink-0"
            >
              <span>Request technical information</span>
              <HoverArrow />
            </SmartLink>
          </div>
        </div>
      </section>

      {/* Section 02: Deep-Dive Interactive Industry Blueprints */}
      <IndustryFootprintSection industries={industries} sectionNumber="02" />

      {/* Section 03: Relevant Case Studies & SaaS Accelerators */}
      <section className="py-20 md:py-28 bg-white dark:bg-[#1C2541] border-b border-slate-200/80 dark:border-[#3A506B]/85">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-4 max-w-2xl">
              <SectionEyebrow number="03" label="Delivery Proof & Accelerators" />
              <h2 className="font-bricolage text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#0A1628] dark:text-white leading-[1.08]">
                Selected sector engagements &amp;{' '}
                <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#7CD5C7]">
                  reusable platforms.
                </span>
              </h2>
            </div>
            <SmartLink
              href="/case-studies"
              className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 text-xs font-semibold text-[#0A1628] dark:text-white hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors self-start md:self-auto"
            >
              <span>Browse All Case Studies</span>
              <HoverArrow />
            </SmartLink>
          </div>

          {caseStudies.length > 0 ? (
            <div
              className={`grid ${getBalancedGridClass(Math.min(caseStudies.length, 3), 3)} ${
                caseStudies.length === 1 ? 'max-w-2xl' : ''
              } gap-6`}
            >
              {caseStudies.slice(0, 3).map((cs) => {
                const safe = anonymizePendingCaseStudy(cs)
                return (
                  <SmartLink
                    key={cs.slug}
                    href={`/case-studies/${cs.slug}`}
                    className="group rounded-2xl bg-[#F8FAFC] dark:bg-[#1C2541] stripe-card p-6 flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-full bg-blue-50 dark:bg-[#3A506B]/45 border border-blue-100 dark:border-[#3A506B]/85 text-[0.65625rem] font-mono font-semibold text-[#0052cb] dark:text-slate-300">
                          {safe.industryLabel}
                        </span>
                        {safe.metricValue ? (
                          <span className="text-[0.6875rem] font-mono font-bold text-[#0A1628] dark:text-white">
                            {safe.metricValue}
                          </span>
                        ) : null}
                      </div>
                      <h3 className="font-bricolage text-lg font-bold text-[#0A1628] dark:text-white group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors leading-snug">
                        {safe.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#425466] dark:text-slate-300 leading-relaxed line-clamp-3">
                        {safe.summary}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-slate-200/80 dark:border-[#3A506B]/65 flex items-center justify-between text-xs font-semibold text-[#0052cb] dark:text-slate-200">
                      <span>Read Case Study</span>
                      <HoverArrow />
                    </div>
                  </SmartLink>
                )
              })}
            </div>
          ) : null}

          {products.length > 0 ? (
            <div className="rounded-3xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="font-mono text-[0.6875rem] uppercase tracking-widest text-[#0052cb] dark:text-slate-200 font-semibold">
                    Sector-Ready Product Portfolio
                  </span>
                  <h3 className="font-bricolage text-xl sm:text-2xl font-bold text-[#0A1628] dark:text-white mt-1">
                    Accelerate delivery with CoVision SaaS platforms
                  </h3>
                </div>
                <SmartLink
                  href="/saas"
                  className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-slate-200"
                >
                  <span>Compare all platforms</span>
                  <HoverArrow />
                </SmartLink>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {products.slice(0, 5).map((prod) => {
                  const maturity = getProductMaturity(prod.slug)
                  return (
                    <SmartLink
                      key={prod.slug}
                      href={`/saas/${prod.slug}`}
                      className="group rounded-xl bg-white dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 hover:border-[#0052cb]/50 dark:hover:border-[#7CD5C7]/70 p-4 flex flex-col justify-between gap-3 transition-colors"
                    >
                      <div className="space-y-1.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[0.625rem] font-mono font-semibold ${maturity.badgeClasses}`}
                        >
                          <span className={`size-1.5 rounded-full ${maturity.dotClass}`} />
                          {maturity.status}
                        </span>
                        <div className="font-bricolage text-sm font-bold text-[#0A1628] dark:text-white group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors">
                          {prod.name}
                        </div>
                        <p className="text-[0.71875rem] text-slate-600 dark:text-slate-300 line-clamp-2 leading-snug">
                          {maturity.offeringType}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[0.6875rem] font-semibold text-[#0052cb] dark:text-slate-200">
                        <span>View details</span>
                        <HoverArrow />
                      </span>
                    </SmartLink>
                  )
                })}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Section 04: Direct Consultation CTA */}
      <ArchitecturalContactSection
        companyInfo={chrome.companyInfo}
        services={services}
        sectionNumber="04"
      />
    </div>
  )
}
