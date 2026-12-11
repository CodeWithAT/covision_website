import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { ShieldCheck } from 'lucide-react'
import { motion } from 'framer-motion'
import { isPubliclyRenderable, PageBuilderBlockSchema } from '@covision/shared'
import { ArchitecturalContactSection } from '../components/contact/ArchitecturalContactSection'
import { PageBuilderRenderer } from '../components/blocks/PageBuilderRenderer'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { ContinueExploringStrip } from '../components/shared/ContinueExploringStrip'
import { SaaSProductComparisonMatrix } from '../components/shared/SaaSProductComparisonMatrix'
import { SaaSProductShowcaseSection } from '../components/shared/SaaSProductShowcaseSection'
import { CmsEmptyState, CmsErrorBanner } from '../components/ui/CmsStates'
import { CtaPill } from '../components/ui/CtaPill'
import { HoverArrow } from '../components/ui/HoverArrow'
import { SafeMediaImage } from '../components/ui/SafeMediaImage'
import { SectionEyebrow } from '../components/ui/SectionEyebrow'
import { SmartLink } from '../components/ui/SmartLink'
import {
  filterPublicTechnologies,
  getProductMaturity,
  sanitizePublicClaimText,
  sanitizeSaasMetrics,
} from '../lib/credibility-governance'
import { resolvePublicMediaBaseUrl } from '../lib/media-url'
import { buildHeadMeta } from '../lib/seo'
import {
  fetchPublishedPageBySlug,
  fetchPublishedSaaSProducts,
  fetchPublishedServices,
  fetchSiteChromeGlobals,
} from '../server/cms/content-api'

const getSaaSIndexFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [chrome, pageRes, productsRes, servicesRes] = await Promise.all([
    fetchSiteChromeGlobals(),
    fetchPublishedPageBySlug('saas'),
    fetchPublishedSaaSProducts(),
    fetchPublishedServices(),
  ])
  return {
    chrome,
    page: pageRes.page,
    products: productsRes.products,
    services: servicesRes.services,
    cmsUnavailable: chrome.cmsUnavailable || pageRes.cmsUnavailable || productsRes.cmsUnavailable,
  }
})

export const Route = createFileRoute('/saas/')({
  loader: () => getSaaSIndexFn(),
  head: ({ loaderData }) => {
    const page = loaderData?.page
    const chrome = loaderData?.chrome
    const seo = buildHeadMeta({
      title: page?.seo?.metaTitle || page?.title || 'SaaS Platforms Suite',
      description: page?.seo?.metaDescription || page?.summary,
      pathname: '/saas',
      seo: page?.seo,
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: SaaSIndexPage,
})

type SaaSCategoryFilter = 'all' | 'ai' | 'commerce' | 'data_cloud'

function classifySaaSProduct(prod: { slug: string; name: string; badge?: string | null }): SaaSCategoryFilter {
  const hay = `${prod.slug} ${prod.name} ${prod.badge || ''}`.toLowerCase()
  if (hay.includes('ai') || hay.includes('cogni')) return 'ai'
  if (hay.includes('commerce') || hay.includes('lattice') || hay.includes('design')) return 'commerce'
  if (hay.includes('edge') || hay.includes('data') || hay.includes('bi') || hay.includes('fabric')) {
    return 'data_cloud'
  }
  return 'commerce'
}

function SaaSIndexPage() {
  const { chrome, page, products, services, cmsUnavailable } = Route.useLoaderData()
  const [selectedFilter, setSelectedFilter] = useState<SaaSCategoryFilter>('all')
  const publicMediaBaseUrl = chrome.publicMediaBaseUrl
  const filteredProducts =
    selectedFilter === 'all'
      ? products
      : products.filter((prod) => classifySaaSProduct(prod) === selectedFilter)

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
        eyebrow={heroBlock?.eyebrow || 'SaaS Platforms Suite'}
        headline={heroBlock?.headline || page?.title || 'Proprietary Platforms. Built for Scale.'}
        subheadline={sanitizePublicClaimText(heroBlock?.subheadline || page?.summary)}
        heroMedia={heroBlock?.media}
        publicMediaBaseUrl={publicMediaBaseUrl}
        canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Products' }]}
        tone="dark"
        layoutVariant="hero-overlay-left"
        hideScrollPrompt
        glowColor="rgba(0,82,203,0.22)"
      />

      {/* Interactive Vercel-Style SaaS Workbench */}
      <SaaSProductShowcaseSection
        products={products}
        publicMediaBaseUrl={publicMediaBaseUrl}
        sectionNumber="01"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-2 pb-16 md:pb-20 space-y-10">
        {/* Inline Recently Viewed / Continue Exploring Strip (Roadmap Section 9.1) */}
        <ContinueExploringStrip contextTitle="Continue Exploring Products & Pages" />

        {Array.isArray(page?.sections) && page.sections.length > 1 && products.length === 0 ? (
          <PageBuilderRenderer
            blocks={page.sections.slice(1)}
            publicMediaBaseUrl={publicMediaBaseUrl}
          />
        ) : null}

        <section id="products" className="space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <SectionEyebrow number="02" label="Platform Bento Directory" />
              <h2 className="mt-4 font-bricolage text-3xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#0A1628] dark:text-white leading-[1.06]">
                Explore Every{' '}
                <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#E5C07B]">
                  Enterprise Platform.
                </span>
              </h2>
              <p className="mt-3 text-base text-[#425466] dark:text-zinc-300 leading-relaxed">
                Filter our suite by operational domain, compare runtime stack architecture, and open each platform&apos;s interactive specification dossier.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href="#compare"
                className="group inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0052cb] hover:bg-[#003da8] text-white text-xs font-semibold transition-colors"
              >
                <span>Compare Side-by-Side</span>
                <HoverArrow />
              </a>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white dark:bg-[#111114] border border-slate-200 dark:border-white/15 text-xs font-mono font-semibold text-slate-700 dark:text-zinc-200 shadow-2xs">
                <span className="size-2 rounded-full bg-[#0052cb] dark:bg-[#E5C07B]" aria-hidden="true" />
                <span>{products.length} Software Platforms</span>
              </div>
            </div>
          </div>

          {/* Vercel 1px Hairline Architecture Standards Bar */}
          <div className="grid grid-cols-1 md:grid-cols-3 rounded-2xl vercel-grid-frame bg-white dark:bg-[#111114] divide-y md:divide-y-0 md:divide-x divide-slate-200/90 dark:divide-white/15 overflow-hidden">
            {[
              {
                label: 'Built-In AI Workflow Readiness',
                detail: 'Connect smart search, assisted reporting, and process automation smoothly without rebuilding from zero.',
              },
              {
                label: 'Dedicated Branded Environments',
                detail: 'Each product runs in an isolated cloud environment with high-availability architecture and staged updates.',
              },
              {
                label: 'Private Data & Full Ownership',
                detail: 'Complete tenant isolation, modern governance controls, and full intellectual property rights.',
              },
            ].map((spec) => (
              <div key={spec.label} className="p-5 sm:p-6 space-y-1">
                <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-zinc-200">
                  {spec.label}
                </div>
                <p className="text-xs sm:text-sm text-[#425466] dark:text-zinc-300 leading-relaxed">{spec.detail}</p>
              </div>
            ))}
          </div>

          {/* Interactive SaaS Focus Filter */}
          {products.length > 0 ? (
            <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-full bg-white dark:bg-[#111114] border border-slate-200/90 dark:border-white/15 shadow-xs">
              {(
                [
                  ['all', `All Platforms (${products.length})`],
                  ['ai', 'AI & Workflow Automation'],
                  ['commerce', 'Digital Commerce & UX'],
                  ['data_cloud', 'Cloud Edge & BI Data'],
                ] as const
              ).map(([key, label]) => {
                const isSelected = selectedFilter === key
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedFilter(key)}
                    className={`relative rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      isSelected ? 'text-white' : 'text-[#425466] dark:text-zinc-300 hover:text-[#0A1628] dark:hover:text-white'
                    }`}
                  >
                    {isSelected ? (
                      <motion.span
                        layoutId="saas-filter-pill"
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute inset-0 rounded-full bg-[#0052cb] shadow-xs"
                      />
                    ) : null}
                    <span className="relative z-10">{label}</span>
                  </button>
                )
              })}
            </div>
          ) : null}

          {filteredProducts.length === 0 ? (
            products.length > 0 ? (
              <CmsEmptyState
                badge="Filter Active"
                title="No Platforms Match This Focus Filter"
                description="Switch back to view all published enterprise SaaS platforms in this portfolio."
                action={
                  <button
                    type="button"
                    onClick={() => setSelectedFilter('all')}
                    className="inline-flex items-center gap-2 rounded-full bg-[#0052cb] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#003da8] cursor-pointer"
                  >
                    Show All {products.length} Platforms
                  </button>
                }
              />
            ) : (
              <CmsEmptyState
                badge="SaaS Portfolio Under Owner Verification"
                title="Enterprise SaaS Platforms Await Domain & Metric Confirmation"
                description="CoVision SaaS platforms undergo domain confirmation and readiness checks prior to public release. Request a private walkthrough with our team."
                action={
                  <CtaPill href="/contact?service=SaaS+Platforms" variant="brand">
                    Request Private SaaS Demo
                  </CtaPill>
                }
              />
            )
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-6 gap-6 items-stretch">
              {filteredProducts.map((prod, idx) => {
                const total = filteredProducts.length
                const colSpanClass =
                  total === 1
                    ? 'md:col-span-6'
                    : total === 2 || total === 4
                      ? 'md:col-span-3'
                      : total === 5
                        ? idx < 2
                          ? 'md:col-span-3'
                          : 'md:col-span-2'
                        : 'md:col-span-2'
                const isWideBento = colSpanClass === 'md:col-span-3' || colSpanClass === 'md:col-span-6'
                const isVerifiedProduct = isPubliclyRenderable(prod, { requireVerified: true })
                const isVerifiedUrl = isVerifiedProduct && Boolean(prod.productUrl)
                const routeLabel = isVerifiedUrl
                  ? prod.productUrl!.replace(/^https?:\/\//, '').replace(/\/+$/, '')
                  : `saas/${prod.slug}`
                const maturity = getProductMaturity(prod.slug)
                const safeTagline = sanitizePublicClaimText(prod.tagline)
                const safeSummary = sanitizePublicClaimText(prod.summary)
                const techNames = filterPublicTechnologies(prod.technologies)
                  .filter((t): t is Exclude<typeof t, string | number> => Boolean(t) && typeof t === 'object')
                  .slice(0, 3)
                  .map((t) => t.name)
                const safeMetrics = sanitizeSaasMetrics(prod.metrics)
                const topMetric = safeMetrics[0] ?? null

                return (
                  <article
                    key={prod.slug}
                    className={`${colSpanClass} group bg-white dark:bg-[#111114] rounded-3xl stripe-card vercel-grid-frame p-6 sm:p-7 flex flex-col justify-between overflow-hidden`}
                  >
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-mono font-bold ${maturity.badgeClasses}`}
                          >
                            <span className={`size-1.5 rounded-full ${maturity.dotClass}`} aria-hidden="true" />
                            <span>{maturity.status}</span>
                          </span>
                          {prod.badge ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-[#18181C] border border-slate-200 dark:border-white/15 text-slate-700 dark:text-zinc-200 text-[11px] font-semibold">
                              <ShieldCheck className="size-3 text-[#0052cb] dark:text-zinc-200" aria-hidden="true" />
                              <span>{prod.badge}</span>
                            </span>
                          ) : null}
                        </div>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F8FAFC] dark:bg-[#18181C] border border-slate-200 dark:border-white/15 text-[11px] font-mono text-slate-600 dark:text-zinc-300 truncate max-w-[190px]">
                          <span className={`size-1.5 rounded-full ${maturity.dotClass} shrink-0`} />
                          <span>{routeLabel}</span>
                        </span>
                      </div>

                      <div className={isWideBento ? 'grid grid-cols-1 sm:grid-cols-12 gap-5 items-center' : 'space-y-4'}>
                        <div
                          className={`${
                            isWideBento ? 'sm:col-span-5 h-44 sm:h-48' : 'w-full h-48'
                          } relative rounded-2xl overflow-hidden bg-[#0A1628] border border-slate-200/80 dark:border-white/15`}
                        >
                          <SafeMediaImage
                            media={prod.heroImage || prod.logo}
                            publicMediaBaseUrl={publicMediaBaseUrl}
                            fallbackAlt={prod.name}
                            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                          />
                          {topMetric ? (
                            <div className="absolute bottom-2.5 left-2.5 rounded-lg bg-[#09090B]/90 backdrop-blur-md border border-white/15 px-2.5 py-1 text-white">
                              <span className="font-mono text-[10px] text-[#E5C07B] font-bold">
                                {topMetric.value}
                              </span>{' '}
                              <span className="text-[10px] text-slate-300">{topMetric.label}</span>
                            </div>
                          ) : null}
                        </div>

                        <div className={isWideBento ? 'sm:col-span-7 space-y-2' : 'space-y-2'}>
                          <h3 className="font-bricolage text-xl sm:text-2xl font-bold text-[#0A1628] dark:text-white group-hover:text-[#0052cb] dark:group-hover:text-[#E5C07B] transition-colors">
                            {prod.name}
                          </h3>
                          {safeTagline ? (
                            <p className="text-xs font-semibold text-[#0052cb] dark:text-zinc-200">{safeTagline}</p>
                          ) : null}
                          <p className="text-xs sm:text-sm text-[#425466] dark:text-zinc-300 leading-relaxed line-clamp-3">
                            {safeSummary}
                          </p>
                          {techNames.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {techNames.map((t) => (
                                <span
                                  key={t}
                                  className="px-2 py-0.5 rounded-md bg-[#F8FAFC] dark:bg-[#18181C] border border-slate-200 dark:border-white/15 font-mono text-[10px] font-medium text-slate-700 dark:text-zinc-300"
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-dashed border-slate-200 dark:border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#0052cb] dark:text-zinc-200">
                      <SmartLink
                        href={`/saas/${prod.slug}`}
                        className="inline-flex items-center gap-1.5 hover:underline"
                      >
                        <span>Inspect Platform Specs</span>
                        <HoverArrow />
                      </SmartLink>
                      <SmartLink
                        href={`/contact?intent=demo&product=${encodeURIComponent(prod.slug)}&service=${encodeURIComponent(prod.name)}`}
                        className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300 hover:text-[#0052cb] dark:hover:text-[#E5C07B] transition-colors"
                      >
                        {maturity.tailoredCta} &rarr;
                      </SmartLink>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </div>

      {/* Interactive SaaS Product Comparison Matrix (Roadmap Section 9.2 High Priority) */}
      <SaaSProductComparisonMatrix products={products} sectionNumber="03" />

      <ArchitecturalContactSection
        companyInfo={chrome.companyInfo}
        services={services}
        defaultService="SaaS Platform Enterprise Licensing"
        sectionNumber="04"
      />
    </div>
  )
}
