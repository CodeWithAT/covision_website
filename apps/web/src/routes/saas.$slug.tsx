import { useEffect, useRef, useState } from 'react'
import { createFileRoute, notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { setResponseStatus } from '@tanstack/react-start/server'
import { motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { serializeJsonLdSafe } from '@covision/shared'
import { LexicalRenderer } from '../components/LexicalRenderer'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { ContinueExploringStrip } from '../components/shared/ContinueExploringStrip'
import { CmsEmptyState } from '../components/ui/CmsStates'
import { HoverArrow } from '../components/ui/HoverArrow'
import { SafeMediaImage } from '../components/ui/SafeMediaImage'
import { SectionEyebrow } from '../components/ui/SectionEyebrow'
import { SmartLink } from '../components/ui/SmartLink'
import {
  getProductMaturity,
  sanitizePublicClaimText,
  sanitizeSaasMetrics,
} from '../lib/credibility-governance'
import { trackAnalyticsEvent } from '../lib/analytics'
import { getBalancedDividerGridClass, getBalancedGridClass } from '../lib/layout-grid'
import { getSaasProductDossier } from '../lib/saas-product-dossiers'
import { resolvePublicMediaBaseUrl } from '../lib/media-url'
import {
  buildCanonicalUrl,
  buildHeadMeta,
  buildOrganizationSchema,
  buildWebPageSchema,
  resolveCanonicalBaseUrl,
} from '../lib/seo'
import {
  fetchPublishedSaaSProductBySlug,
  fetchPublishedSaaSProducts,
  fetchSiteChromeGlobals,
} from '../server/cms/content-api'

const getSaaSBySlugFn = createServerFn({ method: 'GET' })
  .validator((input: { slug: string }) => input)
  .handler(async ({ data }) => {
    const [chrome, productRes, allProductsRes] = await Promise.all([
      fetchSiteChromeGlobals(),
      fetchPublishedSaaSProductBySlug(data.slug),
      fetchPublishedSaaSProducts(),
    ])
    if (!productRes.product && !productRes.cmsUnavailable) {
      setResponseStatus(404, 'Not Found')
    }
    const relatedProducts = allProductsRes.products
      .filter((item) => item.slug !== data.slug)
      .slice(0, 3)
    return {
      chrome,
      product: productRes.product,
      relatedProducts,
      cmsUnavailable: chrome.cmsUnavailable || productRes.cmsUnavailable,
    }
  })

export const Route = createFileRoute('/saas/$slug')({
  loader: async ({ params }) => {
    const data = await getSaaSBySlugFn({ data: { slug: params.slug } })
    if (!data.product && !data.cmsUnavailable) {
      throw notFound()
    }
    return data
  },
  head: ({ loaderData, params }) => {
    const prod = loaderData?.product
    const chrome = loaderData?.chrome
    const seo = buildHeadMeta({
      title: prod?.seo?.metaTitle || prod?.name || 'SaaS Platform',
      description: prod?.seo?.metaDescription || prod?.summary,
      pathname: `/saas/${prod?.slug || params.slug}`,
      seo: prod?.seo,
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
      forceNoIndex: !prod,
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: SaaSDetailPage,
})

function SaaSDetailPage() {
  const { chrome, product, relatedProducts } = Route.useLoaderData()
  const [integrationFilter, setIntegrationFilter] = useState<'all' | 'Native' | 'Custom Service'>(
    'all',
  )
  const [readinessTab, setReadinessTab] = useState<'onboarding' | 'faqs' | 'releases' | 'support'>(
    'onboarding',
  )
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0)
  const engagedProdRef = useRef<string | null>(null)

  useEffect(() => {
    const slug = product?.slug
    if (!slug || engagedProdRef.current === slug) return
    engagedProdRef.current = slug
    trackAnalyticsEvent(
      'product_engaged',
      { product_slug: slug, page_path: `/saas/${slug}`, category: 'saas' },
      { dedupeKey: `prod:${slug}` },
    )
  }, [product?.slug])

  useEffect(() => {
    const slug = product?.slug
    if (!slug || typeof window === 'undefined') return
    const reported = new Set<number>()
    const milestones = [50, 75] as const

    const onScroll = () => {
      const docEl = document.documentElement
      const scrollable = Math.max(docEl.scrollHeight - window.innerHeight, 1)
      const pct = Math.min(100, Math.round((window.scrollY / scrollable) * 100))
      for (const milestone of milestones) {
        if (pct >= milestone && !reported.has(milestone)) {
          reported.add(milestone)
          trackAnalyticsEvent('product_page_scroll_depth', {
            product_slug: slug,
            page_path: `/saas/${slug}`,
            scroll_depth_pct: milestone,
          })
        }
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [product?.slug])

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <CmsEmptyState
          title="SaaS Platform Unavailable"
          description="Unable to load platform specification right now."
        />
      </div>
    )
  }

  const publicMediaBaseUrl = chrome.publicMediaBaseUrl
  const maturity = getProductMaturity(product.slug)
  const dossier = getSaasProductDossier(product.slug)
  const safeTagline = sanitizePublicClaimText(product.tagline)
  const safeSummary = sanitizePublicClaimText(product.summary)
  const techs = (product.technologies || []).filter(
    (t): t is Exclude<typeof t, string | number> => Boolean(t) && typeof t === 'object',
  )
  const safeMetrics = sanitizeSaasMetrics(product.metrics)
  const demoHref = `/contact?intent=demo&product=${encodeURIComponent(product.slug)}&service=${encodeURIComponent(product.name)}`
  const supportHref = `/contact?intent=support&product=${encodeURIComponent(product.slug)}&service=${encodeURIComponent(product.name)}`

  const filteredIntegrations =
    integrationFilter === 'all'
      ? dossier.integrations
      : dossier.integrations.filter((item) => item.mode === integrationFilter)

  const canonicalBase = resolveCanonicalBaseUrl(chrome.globalSeo)
  const productUrl =
    buildCanonicalUrl(`/saas/${product.slug}`, canonicalBase) ||
    `${canonicalBase}/saas/${product.slug}`

  const softwareJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildWebPageSchema({
        includeContext: false,
        name: product.name,
        description: safeSummary || safeTagline,
        pathname: `/saas/${product.slug}`,
        canonicalBaseUrl: canonicalBase,
        dateModified: product.updatedAt,
      }),
      {
        '@type': 'SoftwareApplication',
        '@id': `${productUrl}#software`,
        name: product.name,
        applicationCategory: maturity.offeringType,
        operatingSystem: 'Web, Cloud',
        description: safeSummary || safeTagline,
        url: productUrl,
        provider: buildOrganizationSchema({
          siteName: chrome.websiteSettings?.siteName,
          companyInfo: chrome.companyInfo,
          canonicalBaseUrl: canonicalBase,
        }),
      },
    ],
  }

  const faqJsonLd =
    dossier.faqs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: dossier.faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: faq.answer,
            },
          })),
        }
      : null

  return (
    <div className="w-full overflow-x-clip bg-paper font-inter-tight text-[#0A1628] dark:text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(softwareJsonLd) }}
      />
      {faqJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(faqJsonLd) }}
        />
      ) : null}

      <PageHeroBanner
        eyebrow={product.badge || maturity.offeringType}
        headline={product.name}
        subheadline={safeTagline || safeSummary}
        heroMedia={product.heroImage || product.logo}
        publicMediaBaseUrl={publicMediaBaseUrl}
        canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Products', href: '/saas' },
          { label: product.name },
        ]}
        backLabel="All SaaS Platforms"
        backHref="/saas"
        tone="dark"
        layoutVariant="hero-overlay-left"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-12">
        {/* Clean Key Platform Profile Strip */}
        {safeMetrics.length > 0 ? (
          <section
            className={`rounded-3xl bg-white dark:bg-[#1C2541] vercel-grid-frame grid ${getBalancedDividerGridClass(safeMetrics.length, 3)} divide-y sm:divide-y-0 sm:divide-x sm:divide-dashed divide-slate-200 dark:divide-[#3A506B]/80 overflow-hidden`}
          >
            {safeMetrics.slice(0, 3).map((m, idx) => (
              <div key={`${m.label}-${idx}`} className="p-5 sm:p-6">
                <div className="font-mono text-[0.625rem] font-bold uppercase tracking-wider text-[#0052cb] dark:text-[#7CD5C7]">
                  {m.label}
                </div>
                <div className="font-bricolage text-xl sm:text-2xl font-extrabold text-[#0A1628] dark:text-white mt-1 tabular-nums">
                  {m.value}
                </div>
              </div>
            ))}
          </section>
        ) : null}

        {/* Section 01: 6-Question Buyer Fit Overview + Interactive Config Window */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#1C2541] vercel-grid-frame p-6 sm:p-9 space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              <SectionEyebrow number="01" label="Product Fit & Availability" />
              <p className="font-editorial italic text-lg sm:text-xl text-[#0A1628] dark:text-slate-100 leading-relaxed">
                {safeSummary}
              </p>

              {/* Plain-Language Answers to Key Buyer Questions (Roadmap Section 8) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {dossier.clientDomain ? (
                  <div className="sm:col-span-2 rounded-2xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200/80 dark:border-[#3A506B]/85 p-4 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[0.6875rem] font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-200">
                      Client Domain
                    </span>
                    <span className="text-xs sm:text-sm font-semibold text-[#0A1628] dark:text-white">
                      {dossier.clientDomain}
                    </span>
                  </div>
                ) : null}

                <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200/80 dark:border-[#3A506B]/85 p-4 space-y-1.5">
                  <div className="text-[0.6875rem] font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-200">
                    The Challenge (Problem)
                  </div>
                  <p className="text-xs sm:text-[0.8125rem] text-[#425466] dark:text-slate-300 leading-relaxed">
                    {dossier.problemSolved}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200/80 dark:border-[#3A506B]/85 p-4 space-y-1.5">
                  <div className="text-[0.6875rem] font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-200">
                    Who It Is For
                  </div>
                  <p className="text-xs sm:text-[0.8125rem] text-[#425466] dark:text-slate-300 leading-relaxed">
                    {dossier.intendedUsers}
                  </p>
                </div>

                <div className="sm:col-span-2 rounded-2xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200/80 dark:border-[#3A506B]/85 p-4 space-y-1.5">
                  <div className="text-[0.6875rem] font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-200">
                    The Solution &amp; Current Scope ({maturity.status})
                  </div>
                  <p className="text-xs sm:text-[0.8125rem] text-[#425466] dark:text-slate-300 leading-relaxed">
                    {dossier.howItWorks}
                  </p>
                  {dossier.businessImpact ? (
                    <p className="text-xs sm:text-[0.8125rem] font-medium text-[#0A1628] dark:text-slate-100 pt-1.5 border-t border-slate-200/70 dark:border-[#3A506B]/65">
                      <span className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#0052cb] dark:text-[#7CD5C7] mr-1.5">
                        Business Impact:
                      </span>
                      {dossier.businessImpact}
                    </p>
                  ) : null}
                  <p className="text-[0.71875rem] font-mono text-slate-500 dark:text-slate-300 pt-1">
                    Availability note: {maturity.readinessNote}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 rounded-2xl border border-slate-200/90 dark:border-[#3A506B]/85 bg-[#F8FAFC] dark:bg-[#1C2541] divide-y sm:divide-y-0 sm:divide-x sm:divide-dashed divide-slate-200 dark:divide-[#3A506B]/80 overflow-hidden">
              {dossier.deploymentOptions.slice(0, 3).map((opt, idx) => (
                <div key={opt} className="p-4">
                  <div className="text-[0.65625rem] font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-200">
                    Deployment Model {idx + 1}
                  </div>
                  <p className="text-xs text-[#425466] dark:text-slate-300 mt-1 leading-snug">{opt}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#1C2541] vercel-grid-frame overflow-hidden flex flex-col justify-between">
            <div className="relative aspect-[16/10] w-full bg-[#0B132B] overflow-hidden border-b border-slate-200/80 dark:border-[#3A506B]/65">
              <SafeMediaImage
                media={product.heroImage || product.logo}
                publicMediaBaseUrl={publicMediaBaseUrl}
                fallbackAlt={product.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-5">
              <div className="space-y-2.5">
                <div className="font-mono text-[0.6875rem] font-bold uppercase tracking-wider text-[#0052cb] dark:text-[#7CD5C7]">
                  Business Impact
                </div>
                <p className="text-sm sm:text-base font-medium text-[#0A1628] dark:text-slate-100 leading-relaxed">
                  {dossier.businessImpact ||
                    'Built for multi-team operational reliability, clean governance, and predictable enterprise scaling.'}
                </p>
              </div>

              <div className="pt-4 border-t border-dashed border-slate-200 dark:border-[#3A506B]/85 flex flex-wrap items-center gap-3">
                <SmartLink
                  href={demoHref}
                  onClick={() =>
                    trackAnalyticsEvent('product_demo_cta_clicked', {
                      product_slug: product.slug,
                      cta_location: 'saas_detail_overview',
                    })
                  }
                  className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0052cb] hover:bg-[#003da8] text-white dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] dark:text-[#0B132B] text-xs sm:text-sm font-semibold transition-colors"
                >
                  <span>{maturity.tailoredCta}</span>
                  <HoverArrow />
                </SmartLink>
                <SmartLink
                  href="/contact?intent=technical"
                  className="text-xs font-semibold text-[#425466] dark:text-slate-300 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors"
                >
                  Request architecture brief &rarr;
                </SmartLink>
              </div>
            </div>
          </div>
        </section>

        {/* Section 02: Platform Capabilities Matrix */}
        {product.capabilities && product.capabilities.length > 0 ? (
          <section className="space-y-6">
            <div className="space-y-2">
              <SectionEyebrow number="02" label="Platform Capabilities Matrix" />
              <h2 className="font-bricolage text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#0A1628] dark:text-white">
                Core Capabilities &amp; Architecture Modules
              </h2>
            </div>
            <div
              className={`rounded-3xl border border-slate-200 dark:border-[#3A506B]/85 bg-slate-200/80 dark:bg-[#3A506B]/50 grid ${
                product.capabilities.length === 4
                  ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4'
                  : getBalancedGridClass(product.capabilities.length, 3)
              } gap-px overflow-hidden shadow-xs`}
            >
              {product.capabilities.map((cap, idx) => (
                <div
                  key={`${cap.title}-${idx}`}
                  className={`bg-white dark:bg-[#1C2541] p-6 sm:p-7 space-y-2.5 flex flex-col justify-between ${
                    product.capabilities && product.capabilities.length === 5 && idx === 4
                      ? 'md:col-span-2 lg:col-span-2'
                      : ''
                  }`}
                >
                  <div className="space-y-2">
                    <span className="block font-mono text-[0.6875rem] font-semibold tracking-wider text-[#0052cb] dark:text-[#7CD5C7]">
                      0{idx + 1}
                    </span>
                    <h3 className="font-bricolage text-lg font-bold text-[#0A1628] dark:text-white leading-snug">
                      {sanitizePublicClaimText(cap.title)}
                    </h3>
                  </div>
                  {cap.description ? (
                    <p className="text-xs sm:text-sm text-[#425466] dark:text-slate-300 leading-relaxed">
                      {sanitizePublicClaimText(cap.description)}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Section 03: Native vs. Custom Integrations Table (Roadmap Section 8) */}
        <section id="integrations" className="rounded-3xl bg-white dark:bg-[#1C2541] vercel-grid-frame p-6 sm:p-10 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <SectionEyebrow number="03" label="Supported Integrations" />
              <h2 className="font-bricolage text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#0A1628] dark:text-white">
                Native connectors vs.{' '}
                <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#7CD5C7]">
                  custom integration services.
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-[#425466] dark:text-slate-300 leading-relaxed">
                Out-of-the-box native connectors alongside custom enterprise integrations scoped during onboarding.
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 self-start md:self-auto">
              {(
                [
                  ['all', `All (${dossier.integrations.length})`],
                  [
                    'Native',
                    `Native (${dossier.integrations.filter((i) => i.mode === 'Native').length})`,
                  ],
                  [
                    'Custom Service',
                    `Custom (${dossier.integrations.filter((i) => i.mode === 'Custom Service').length})`,
                  ],
                ] as const
              ).map(([mode, label]) => {
                const selected = integrationFilter === mode
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setIntegrationFilter(mode)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#0052cb] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B]'
                        : 'text-slate-600 dark:text-slate-300 hover:text-[#0A1628] dark:hover:text-[#7CD5C7]'
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label="Integrations and connector compatibility table"
            className="overflow-x-auto rounded-2xl border border-slate-200/90 dark:border-[#3A506B]/85"
          >
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F8FAFC] dark:bg-[#1C2541] border-b border-slate-200 dark:border-[#3A506B]/85 text-[0.6875rem] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-300">
                  <th scope="col" className="py-3.5 px-4 font-bold">
                    System / Connector
                  </th>
                  <th scope="col" className="py-3.5 px-4 font-bold">
                    Category
                  </th>
                  <th scope="col" className="py-3.5 px-4 font-bold">
                    Support Type
                  </th>
                  <th scope="col" className="py-3.5 px-4 font-bold">
                    Implementation Scope
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#3A506B]/60 bg-white dark:bg-[#1C2541]">
                {filteredIntegrations.map((item) => (
                  <tr key={item.name} className="hover:bg-slate-50/70 dark:hover:bg-[#1C2541]/70 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-[#0A1628] dark:text-white align-top">
                      {item.name}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 align-top whitespace-nowrap">
                      {item.category}
                    </td>
                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full border font-mono text-[0.65625rem] font-bold ${
                          item.mode === 'Native'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-700/60 text-emerald-800 dark:text-emerald-300'
                            : 'bg-slate-100 dark:bg-[#1C2541] border-slate-200 dark:border-[#3A506B]/85 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {item.mode}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#425466] dark:text-slate-300 leading-relaxed align-top">
                      {item.notes}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F8FAFC] dark:bg-[#0B132B]/70 border border-slate-200/80 dark:border-[#3A506B]/85 px-5 py-3.5 text-xs">
            <span className="text-slate-600 dark:text-slate-300">
              Need full integration scope boundaries, tenant isolation specs, and deployment walkthroughs?
            </span>
            <SmartLink
              href="/resources/multi-tenant-saas-integration-and-deployment-whitepaper"
              className="group inline-flex items-center gap-1.5 font-semibold text-[#0052cb] dark:text-[#7CD5C7] hover:underline"
            >
              <span>Read Integration &amp; Deployment Guide</span>
              <HoverArrow />
            </SmartLink>
          </div>
        </section>

        {/* Section 04: Interactive Product Readiness Center (Onboarding, FAQs, Release Notes, Guided Demo) */}
        <section id="readiness" className="rounded-3xl bg-white dark:bg-[#1C2541] vercel-grid-frame p-6 sm:p-10 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="space-y-2 max-w-lg">
              <SectionEyebrow number="04" label="Onboarding, FAQs & Release Readiness" />
              <h2 className="font-bricolage text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#0A1628] dark:text-white">
                Everything buyers need to{' '}
                <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#7CD5C7]">
                  evaluate and adopt safely.
                </span>
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Product readiness details"
              className="inline-flex flex-wrap lg:flex-nowrap items-center gap-1 p-1 rounded-2xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 self-start lg:self-auto shrink-0"
            >
              {(
                [
                  ['onboarding', 'Onboarding Steps'],
                  ['faqs', `FAQs (${dossier.faqs.length})`],
                  ['releases', 'Release Notes'],
                  ['support', 'Demo & Support'],
                ] as const
              ).map(([key, label]) => {
                const isSelected = readinessTab === key
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setReadinessTab(key)}
                    className={`relative inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      isSelected ? 'text-white dark:text-[#0B132B]' : 'text-slate-600 dark:text-slate-300 hover:text-[#0A1628] dark:hover:text-[#7CD5C7]'
                    }`}
                  >
                    {isSelected ? (
                      <motion.span
                        layoutId="saas-readiness-tab-pill"
                        className="absolute inset-0 rounded-xl bg-[#0052cb] dark:bg-[#7CD5C7] shadow-xs"
                        transition={{ duration: 0.18 }}
                      />
                    ) : null}
                    <span className="relative z-10">{label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {readinessTab === 'onboarding' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {dossier.onboardingSteps.map((st) => (
                <div
                  key={st.step}
                  className="rounded-2xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 p-5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#0052cb] dark:text-slate-200">
                        Step {st.step}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 font-mono text-[0.625rem] text-slate-600 dark:text-slate-300">
                        {st.duration}
                      </span>
                    </div>
                    <h3 className="font-bricolage text-base font-bold text-[#0A1628] dark:text-white leading-snug">
                      {st.title}
                    </h3>
                  </div>
                  <p className="text-xs text-[#425466] dark:text-slate-300 leading-relaxed">{st.detail}</p>
                </div>
              ))}
            </div>
          ) : null}

          {readinessTab === 'faqs' ? (
            <div className="divide-y divide-slate-200 dark:divide-[#3A506B]/80 rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-[#F8FAFC]/50 dark:bg-[#1C2541]/50 overflow-hidden">
              {dossier.faqs.map((faq, idx) => {
                const isOpen = openFaqIdx === idx
                return (
                  <div key={faq.question} className="bg-white dark:bg-[#1C2541]">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-[#1C2541] transition-colors cursor-pointer"
                    >
                      <span className="font-bricolage text-sm sm:text-base font-bold text-[#0A1628] dark:text-white">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`size-4 text-slate-600 dark:text-slate-300 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#0052cb] dark:text-slate-200' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen ? (
                      <div className="px-5 pb-4 text-xs sm:text-sm text-[#425466] dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-[#3A506B]/65 pt-3">
                        {faq.answer}
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </div>
          ) : null}

          {readinessTab === 'releases' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {dossier.releaseNotes.map((rel) => (
                <div
                  key={rel.version}
                  className="rounded-2xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 p-5 sm:p-6 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bricolage text-base font-bold text-[#0A1628] dark:text-white">
                        {rel.version}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[0.625rem] font-mono font-bold border ${
                          rel.stage === 'Current'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-700/60 text-emerald-800 dark:text-emerald-300'
                            : 'bg-blue-50 dark:bg-[#3A506B]/45 border-blue-200 dark:border-[#3A506B]/85 text-[#0052cb] dark:text-slate-300'
                        }`}
                      >
                        {rel.stage}
                      </span>
                    </div>
                    <span className="font-mono text-[0.6875rem] text-slate-500 dark:text-slate-300">{rel.dateLabel}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#425466] dark:text-slate-300 leading-relaxed">{rel.summary}</p>
                  <ul className="list-disc pl-4 space-y-1.5 pt-2 border-t border-dashed border-slate-200 dark:border-[#3A506B]/85 text-xs text-slate-700 dark:text-slate-300">
                    {rel.highlights.map((hl) => (
                      <li key={hl}>{hl}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : null}

          {readinessTab === 'support' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 p-6 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="font-mono text-[0.6875rem] uppercase tracking-wider font-bold text-[#0052cb] dark:text-slate-200">
                    Guided Safe Demo Environment
                  </div>
                  <h3 className="font-bricolage text-lg font-bold text-[#0A1628] dark:text-white">
                    See {product.name} tailored to your workflow
                  </h3>
                  <p className="text-xs sm:text-sm text-[#425466] dark:text-slate-300 leading-relaxed">
                    {dossier.demoWalkthrough}
                  </p>
                </div>
                <div className="pt-2">
                  <SmartLink
                    href={demoHref}
                    onClick={() =>
                      trackAnalyticsEvent('product_demo_cta_clicked', {
                        product_slug: product.slug,
                        cta_location: 'saas_detail_readiness',
                      })
                    }
                    className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0052cb] hover:bg-[#003da8] text-white dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] dark:text-[#0B132B] text-xs font-semibold transition-colors"
                  >
                    <span>{maturity.tailoredCta}</span>
                    <HoverArrow />
                  </SmartLink>
                </div>
              </div>

              <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 p-6 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="font-mono text-[0.6875rem] uppercase tracking-wider font-bold text-slate-600 dark:text-slate-300">
                    Support &amp; Technical Documentation
                  </div>
                  <h3 className="font-bricolage text-lg font-bold text-[#0A1628] dark:text-white">
                    Direct engineering onboarding &amp; support
                  </h3>
                  <p className="text-xs sm:text-sm text-[#425466] dark:text-slate-300 leading-relaxed">
                    {dossier.supportRouteNote}
                  </p>
                  {dossier.documentationScope && dossier.documentationScope.length > 0 ? (
                    <div className="pt-2 space-y-1.5">
                      <div className="font-mono text-[0.65625rem] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                        Documentation Pack Contents (Shared Under Onboarding / NDA)
                      </div>
                      <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                        {dossier.documentationScope.map((docItem) => (
                          <li key={docItem}>{docItem}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <SmartLink
                    href={supportHref}
                    className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-slate-200"
                  >
                    <span>Contact product support</span>
                    <HoverArrow />
                  </SmartLink>
                  <SmartLink
                    href="/resources/multi-tenant-saas-integration-and-deployment-whitepaper"
                    className="text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-[#0052cb] dark:hover:text-[#7CD5C7]"
                  >
                    Integration &amp; deployment guide &rarr;
                  </SmartLink>
                  <SmartLink
                    href="/contact?intent=technical"
                    className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0A1628] dark:hover:text-[#7CD5C7]"
                  >
                    Request architecture docs &rarr;
                  </SmartLink>
                </div>
              </div>
            </div>
          ) : null}
        </section>

        {/* Section 05: System Architecture & Technology Stack */}
        {product.architectureSummary || techs.length > 0 ? (
          <section className="rounded-3xl bg-white dark:bg-[#1C2541] vercel-grid-frame p-6 sm:p-10 space-y-6">
            <SectionEyebrow number="05" label="System Architecture & Technology Stack" />
            {product.architectureSummary ? (
              <LexicalRenderer content={product.architectureSummary} />
            ) : null}
            {techs.length > 0 ? (
              <div className="pt-4 border-t border-dashed border-slate-200 dark:border-[#3A506B]/85 flex flex-wrap gap-2">
                {techs.map((tech) => (
                  <span
                    key={tech.slug}
                    className="rounded-lg bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 px-3.5 py-2 text-xs font-mono font-semibold text-[#0A1628] dark:text-slate-200"
                  >
                    {tech.name}
                  </span>
                ))}
              </div>
            ) : null}
          </section>
        ) : null}

        {/* Section 07: Explore Companion SaaS Platforms */}
        {relatedProducts.length > 0 ? (
          <section className="space-y-5 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SectionEyebrow number="06" label="Explore Companion SaaS Platforms" />
              <SmartLink
                href="/saas#compare"
                className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-slate-200"
              >
                <span>Open Full Comparison Matrix</span>
                <HoverArrow />
              </SmartLink>
            </div>
            <div
              className={`grid ${getBalancedGridClass(relatedProducts.length, 3)} ${
                relatedProducts.length === 1 ? 'max-w-xl' : ''
              } gap-5`}
            >
              {relatedProducts.map((sib) => {
                const sibMaturity = getProductMaturity(sib.slug)
                return (
                  <SmartLink
                    key={sib.slug}
                    href={`/saas/${sib.slug}`}
                    className="group rounded-2xl bg-white dark:bg-[#1C2541] stripe-card vercel-grid-frame p-6 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <div className="font-mono text-[0.65625rem] font-bold uppercase tracking-wider text-[#0052cb] dark:text-[#7CD5C7]">
                        {sib.badge || sibMaturity.offeringType}
                      </div>
                      <h3 className="font-bricolage text-lg font-bold text-[#0A1628] dark:text-white group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors">
                        {sib.name}
                      </h3>
                      <p className="text-xs text-[#425466] dark:text-slate-300 line-clamp-2 leading-relaxed">
                        {sanitizePublicClaimText(sib.tagline || sib.summary)}
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-slate-200">
                      <span>Inspect Specs</span>
                      <HoverArrow />
                    </div>
                  </SmartLink>
                )
              })}
            </div>
          </section>
        ) : null}

        <ContinueExploringStrip contextTitle="Recently Viewed Products & Solutions" />
      </div>
    </div>
  )
}
