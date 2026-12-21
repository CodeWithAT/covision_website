import { useState } from 'react'
import { createFileRoute, notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { setResponseStatus } from '@tanstack/react-start/server'
import { motion } from 'framer-motion'
import {
  CheckCircle2,
  ChevronDown,
  Globe,
  HelpCircle,
  Layers,
  LifeBuoy,
  Milestone,
  Plug,
  Rocket,
  ShieldCheck,
  Terminal,
} from 'lucide-react'
import { isPubliclyRenderable, serializeJsonLdSafe } from '@covision/shared'
import { LexicalRenderer } from '../components/LexicalRenderer'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { CmsEmptyState } from '../components/ui/CmsStates'
import { HoverArrow } from '../components/ui/HoverArrow'
import { SectionEyebrow } from '../components/ui/SectionEyebrow'
import { SmartLink } from '../components/ui/SmartLink'
import {
  getProductMaturity,
  sanitizePublicClaimText,
  sanitizeSaasMetrics,
} from '../lib/credibility-governance'
import { getBalancedDividerGridClass, getBalancedGridClass } from '../lib/layout-grid'
import { getSaasProductDossier } from '../lib/saas-product-dossiers'
import { resolvePublicMediaBaseUrl } from '../lib/media-url'
import { buildHeadMeta } from '../lib/seo'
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
  const [configTab, setConfigTab] = useState<'env' | 'api' | 'audit'>('env')
  const [integrationFilter, setIntegrationFilter] = useState<'all' | 'Native' | 'Custom Service'>(
    'all',
  )
  const [readinessTab, setReadinessTab] = useState<'onboarding' | 'faqs' | 'releases' | 'support'>(
    'onboarding',
  )
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0)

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
  const isVerifiedProduct = isPubliclyRenderable(product, { requireVerified: true })
  const isVerifiedUrl = isVerifiedProduct && Boolean(product.productUrl)
  const routeDisplay = isVerifiedUrl
    ? product.productUrl!.replace(/^https?:\/\//, '').replace(/\/+$/, '')
    : `saas/${product.slug}`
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

  const softwareJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: product.name,
    applicationCategory: maturity.offeringType,
    description: safeSummary || safeTagline,
    provider: {
      '@type': 'Organization',
      name: chrome.websiteSettings?.siteName || 'CoVision Infotech',
    },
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
    <div className="w-full overflow-x-clip bg-paper font-inter-tight text-[#0A1628] dark:text-zinc-100">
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
        eyebrow={`${maturity.status} • ${product.badge || 'SaaS Platform'}`}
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
        {/* Top Telemetry & Maturity Spec Bar */}
        <section className="rounded-3xl bg-white dark:bg-[#111114] vercel-grid-frame grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x sm:divide-dashed divide-slate-200 dark:divide-white/15 overflow-hidden">
          <div className="p-5 sm:p-6">
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Current Maturity Status
            </div>
            <div className="mt-1.5">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-mono font-bold ${maturity.badgeClasses}`}
              >
                <span className={`size-2 rounded-full ${maturity.dotClass}`} aria-hidden="true" />
                <span>{maturity.status}</span>
              </span>
            </div>
            <div className="text-[11px] text-[#425466] dark:text-zinc-300 mt-1.5">{maturity.offeringType}</div>
          </div>

          {safeMetrics.slice(0, 2).map((m, idx) => (
            <div key={`${m.label}-${idx}`} className="p-5 sm:p-6">
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0052cb] dark:text-zinc-200">
                {m.label}
              </div>
              <div className="font-bricolage text-xl sm:text-2xl font-extrabold text-[#0A1628] dark:text-white mt-1 tabular-nums">
                {m.value}
              </div>
              <div className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 mt-0.5">
                Production platform profile
              </div>
            </div>
          ))}

          <div className="p-5 sm:p-6 bg-[#F8FAFC] dark:bg-[#18181C]">
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Platform Endpoint
            </div>
            <div className="mt-1 inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#0A1628] dark:text-white break-all">
              <Globe className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>{routeDisplay}</span>
            </div>
          </div>
        </section>

        {/* Section 01: 6-Question Buyer Fit Overview + Interactive Config Window */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#111114] vercel-grid-frame p-6 sm:p-9 space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              <SectionEyebrow number="01" label="Product Fit & Availability" />
              <p className="font-editorial italic text-lg sm:text-xl text-[#0A1628] dark:text-zinc-100 leading-relaxed">
                {safeSummary}
              </p>

              {/* Plain-Language Answers to Key Buyer Questions (Roadmap Section 8) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {dossier.clientDomain ? (
                  <div className="sm:col-span-2 rounded-2xl bg-[#F8FAFC] dark:bg-[#18181C] border border-slate-200/80 dark:border-white/15 p-4 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-zinc-200">
                      Client Domain
                    </span>
                    <span className="text-xs sm:text-sm font-semibold text-[#0A1628] dark:text-white">
                      {dossier.clientDomain}
                    </span>
                  </div>
                ) : null}

                <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#18181C] border border-slate-200/80 dark:border-white/15 p-4 space-y-1.5">
                  <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-zinc-200">
                    The Challenge (Problem)
                  </div>
                  <p className="text-xs sm:text-[13px] text-[#425466] dark:text-zinc-300 leading-relaxed">
                    {dossier.problemSolved}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#18181C] border border-slate-200/80 dark:border-white/15 p-4 space-y-1.5">
                  <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-zinc-200">
                    Who It Is For
                  </div>
                  <p className="text-xs sm:text-[13px] text-[#425466] dark:text-zinc-300 leading-relaxed">
                    {dossier.intendedUsers}
                  </p>
                </div>

                <div className="sm:col-span-2 rounded-2xl bg-[#F8FAFC] dark:bg-[#18181C] border border-slate-200/80 dark:border-white/15 p-4 space-y-1.5">
                  <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-zinc-200">
                    The Solution &amp; Current Scope ({maturity.status})
                  </div>
                  <p className="text-xs sm:text-[13px] text-[#425466] dark:text-zinc-300 leading-relaxed">
                    {dossier.howItWorks}
                  </p>
                  {dossier.businessImpact ? (
                    <p className="text-xs sm:text-[13px] font-medium text-[#0A1628] dark:text-zinc-100 pt-1.5 border-t border-slate-200/70 dark:border-white/10">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[#0052cb] dark:text-[#E5C07B] mr-1.5">
                        Business Impact:
                      </span>
                      {dossier.businessImpact}
                    </p>
                  ) : null}
                  <p className="text-[11.5px] font-mono text-slate-500 dark:text-zinc-400 pt-1">
                    Availability note: {maturity.readinessNote}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 rounded-2xl border border-slate-200/90 dark:border-white/15 bg-[#F8FAFC] dark:bg-[#18181C] divide-y sm:divide-y-0 sm:divide-x sm:divide-dashed divide-slate-200 dark:divide-white/15 overflow-hidden">
              {dossier.deploymentOptions.slice(0, 3).map((opt, idx) => (
                <div key={opt} className="p-4">
                  <div className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-zinc-200">
                    Deployment Model {idx + 1}
                  </div>
                  <p className="text-xs text-[#425466] dark:text-zinc-300 mt-1 leading-snug">{opt}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-3xl vercel-window text-white overflow-hidden flex flex-col justify-between">
            <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-white/[0.02]">
              <div className="flex items-center gap-2 font-mono text-[11px] text-[#E5C07B] font-bold">
                <Terminal className="size-3.5" aria-hidden="true" />
                <span>{product.slug}.config</span>
              </div>
              <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-white/[0.06] border border-white/10">
                {(
                  [
                    ['env', 'VPC'],
                    ['api', 'Hooks'],
                    ['audit', 'Governance'],
                  ] as const
                ).map(([k, label]) => {
                  const active = configTab === k
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setConfigTab(k)}
                      className={`relative px-2.5 py-1 rounded-md text-[10px] font-mono font-semibold transition-colors cursor-pointer ${
                        active ? 'text-[#0A1628]' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {active ? (
                        <motion.span
                          layoutId="saas-detail-term-pill"
                          className="absolute inset-0 rounded-md bg-white"
                          transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                        />
                      ) : null}
                      <span className="relative z-10">{label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="p-5 sm:p-6 font-mono text-xs text-slate-300 space-y-2 leading-relaxed my-auto">
              {configTab === 'env' ? (
                <>
                  <div className="text-[#E5C07B]">// Illustrative deployment profile (confirmed during discovery)</div>
                  <div>platform: &quot;{product.name}&quot;</div>
                  <div>slug: &quot;{product.slug}&quot;</div>
                  <div>offering: &quot;{maturity.offeringType}&quot;</div>
                  <div>tenantIsolation: &quot;private-vpc&quot;</div>
                  <div>rolloutStrategy: &quot;staged-blue-green&quot;</div>
                  <div className="text-emerald-300 pt-1">maturity: &quot;{maturity.status}&quot;</div>
                </>
              ) : null}
              {configTab === 'api' ? (
                <>
                  <div className="text-[#E5C07B]">// Extensible Enterprise Integrations</div>
                  <div>auth: [&quot;SSO (scoped per deployment)&quot;, &quot;RBAC&quot;]</div>
                  <div>webhooks: &quot;signed webhooks&quot;</div>
                  <div>
                    stack: [
                    {techs
                      .slice(0, 3)
                      .map((t) => `"${t.name}"`)
                      .join(', ') || '"API-First Core"'}
                    ]
                  </div>
                  <div className="text-emerald-300 pt-1">compatibility: REST / GRAPHQL / EVENTS</div>
                </>
              ) : null}
              {configTab === 'audit' ? (
                <>
                  <div className="text-[#E5C07B]">// Ownership &amp; Compliance Guardrails</div>
                  <div>ipRights: &quot;client-owned (per contract)&quot;</div>
                  <div>encryptionAtRest: &quot;confirmed per deployment&quot;</div>
                  <div>auditLogs: &quot;activity logging (scoped per deployment)&quot;</div>
                  <div className="text-emerald-300 pt-1">ndaGovernance: AVAILABLE_FROM_DAY_ONE</div>
                </>
              ) : null}
            </div>

            <div className="px-5 py-3 border-t border-white/10 bg-white/[0.02] flex items-center justify-between text-[11px] font-mono text-slate-400">
              <span>CoVision Managed Delivery</span>
              <span className="text-emerald-300">● {maturity.status}</span>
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
              className={`rounded-3xl border border-slate-200 dark:border-white/15 bg-slate-200/80 dark:bg-white/10 grid ${
                product.capabilities.length === 4
                  ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4'
                  : getBalancedGridClass(product.capabilities.length, 3)
              } gap-px overflow-hidden shadow-xs`}
            >
              {product.capabilities.map((cap, idx) => (
                <div
                  key={`${cap.title}-${idx}`}
                  className={`bg-white dark:bg-[#111114] p-6 sm:p-7 space-y-2.5 flex flex-col justify-between ${
                    product.capabilities && product.capabilities.length === 5 && idx === 4
                      ? 'md:col-span-2 lg:col-span-2'
                      : ''
                  }`}
                >
                  <div className="space-y-2">
                    <span className="inline-flex size-8 rounded-lg bg-blue-50 dark:bg-white/[0.06] border border-blue-100 dark:border-white/15 text-[#0052cb] dark:text-zinc-200 items-center justify-center">
                      <CheckCircle2 className="size-4" aria-hidden="true" />
                    </span>
                    <h3 className="font-bricolage text-lg font-bold text-[#0A1628] dark:text-white leading-snug">
                      {sanitizePublicClaimText(cap.title)}
                    </h3>
                  </div>
                  {cap.description ? (
                    <p className="text-xs sm:text-sm text-[#425466] dark:text-zinc-300 leading-relaxed">
                      {sanitizePublicClaimText(cap.description)}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Section 03: Native vs. Custom Integrations Table (Roadmap Section 8) */}
        <section id="integrations" className="rounded-3xl bg-white dark:bg-[#111114] vercel-grid-frame p-6 sm:p-10 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <SectionEyebrow number="03" label="Supported Integrations" />
              <h2 className="font-bricolage text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#0A1628] dark:text-white">
                Native connectors vs.{' '}
                <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#E5C07B]">
                  custom integration services.
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-[#425466] dark:text-zinc-300 leading-relaxed">
                Out-of-the-box native connectors alongside custom enterprise integrations scoped during onboarding.
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#F8FAFC] dark:bg-[#18181C] border border-slate-200 dark:border-white/15 self-start md:self-auto">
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
                        ? 'bg-[#0052cb] text-white'
                        : 'text-slate-600 dark:text-zinc-300 hover:text-[#0A1628] dark:hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200/90 dark:border-white/15">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F8FAFC] dark:bg-[#18181C] border-b border-slate-200 dark:border-white/15 text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400">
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
              <tbody className="divide-y divide-slate-100 dark:divide-white/10 bg-white dark:bg-[#111114]">
                {filteredIntegrations.map((item) => (
                  <tr key={item.name} className="hover:bg-slate-50/70 dark:hover:bg-[#18181C]/70 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-[#0A1628] dark:text-white align-top">
                      <span className="inline-flex items-center gap-2">
                        <Plug className="size-3.5 text-[#0052cb] dark:text-zinc-200 shrink-0" aria-hidden="true" />
                        <span>{item.name}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-zinc-300 align-top whitespace-nowrap">
                      {item.category}
                    </td>
                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full border font-mono text-[10.5px] font-bold ${
                          item.mode === 'Native'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-700/60 text-emerald-800 dark:text-emerald-300'
                            : 'bg-slate-100 dark:bg-[#18181C] border-slate-200 dark:border-white/15 text-slate-700 dark:text-zinc-300'
                        }`}
                      >
                        {item.mode}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#425466] dark:text-zinc-300 leading-relaxed align-top">
                      {item.notes}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 04: Interactive Product Readiness Center (Onboarding, FAQs, Release Notes, Guided Demo) */}
        <section id="readiness" className="rounded-3xl bg-white dark:bg-[#111114] vercel-grid-frame p-6 sm:p-10 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="space-y-2 max-w-lg">
              <SectionEyebrow number="04" label="Onboarding, FAQs & Release Readiness" />
              <h2 className="font-bricolage text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#0A1628] dark:text-white">
                Everything buyers need to{' '}
                <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#E5C07B]">
                  evaluate and adopt safely.
                </span>
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Product readiness details"
              className="inline-flex flex-wrap lg:flex-nowrap items-center gap-1 p-1 rounded-2xl bg-[#F8FAFC] dark:bg-[#18181C] border border-slate-200 dark:border-white/15 self-start lg:self-auto shrink-0"
            >
              {(
                [
                  ['onboarding', 'Onboarding Steps', Rocket],
                  ['faqs', `FAQs (${dossier.faqs.length})`, HelpCircle],
                  ['releases', 'Release Notes', Milestone],
                  ['support', 'Demo & Support', LifeBuoy],
                ] as const
              ).map(([key, label, Icon]) => {
                const isSelected = readinessTab === key
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setReadinessTab(key)}
                    className={`relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      isSelected ? 'text-white' : 'text-slate-600 dark:text-zinc-300 hover:text-[#0A1628] dark:hover:text-white'
                    }`}
                  >
                    {isSelected ? (
                      <motion.span
                        layoutId="saas-readiness-tab-pill"
                        className="absolute inset-0 rounded-xl bg-[#0052cb] shadow-xs"
                        transition={{ duration: 0.18 }}
                      />
                    ) : null}
                    <Icon className="relative z-10 size-3.5" aria-hidden="true" />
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
                  className="rounded-2xl bg-[#F8FAFC] dark:bg-[#18181C] border border-slate-200/90 dark:border-white/15 p-5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#0052cb] dark:text-zinc-200">
                        Step {st.step}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#111114] border border-slate-200 dark:border-white/15 font-mono text-[10px] text-slate-600 dark:text-zinc-300">
                        {st.duration}
                      </span>
                    </div>
                    <h3 className="font-bricolage text-base font-bold text-[#0A1628] dark:text-white leading-snug">
                      {st.title}
                    </h3>
                  </div>
                  <p className="text-xs text-[#425466] dark:text-zinc-300 leading-relaxed">{st.detail}</p>
                </div>
              ))}
            </div>
          ) : null}

          {readinessTab === 'faqs' ? (
            <div className="divide-y divide-slate-200 dark:divide-white/15 rounded-2xl border border-slate-200 dark:border-white/15 bg-[#F8FAFC]/50 dark:bg-[#18181C]/50 overflow-hidden">
              {dossier.faqs.map((faq, idx) => {
                const isOpen = openFaqIdx === idx
                return (
                  <div key={faq.question} className="bg-white dark:bg-[#111114]">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-[#18181C] transition-colors cursor-pointer"
                    >
                      <span className="font-bricolage text-sm sm:text-base font-bold text-[#0A1628] dark:text-white">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`size-4 text-slate-600 dark:text-zinc-300 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#0052cb] dark:text-zinc-200' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen ? (
                      <div className="px-5 pb-4 text-xs sm:text-sm text-[#425466] dark:text-zinc-300 leading-relaxed border-t border-slate-100 dark:border-white/10 pt-3">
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
                  className="rounded-2xl bg-[#F8FAFC] dark:bg-[#18181C] border border-slate-200/90 dark:border-white/15 p-5 sm:p-6 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bricolage text-base font-bold text-[#0A1628] dark:text-white">
                        {rel.version}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                          rel.stage === 'Current'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-700/60 text-emerald-800 dark:text-emerald-300'
                            : 'bg-blue-50 dark:bg-white/[0.06] border-blue-200 dark:border-white/15 text-[#0052cb] dark:text-zinc-300'
                        }`}
                      >
                        {rel.stage}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">{rel.dateLabel}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#425466] dark:text-zinc-300 leading-relaxed">{rel.summary}</p>
                  <ul className="space-y-1.5 pt-2 border-t border-dashed border-slate-200 dark:border-white/15">
                    {rel.highlights.map((hl) => (
                      <li key={hl} className="flex items-start gap-2 text-xs text-slate-700 dark:text-zinc-300">
                        <CheckCircle2
                          className="size-3.5 text-[#0052cb] dark:text-zinc-200 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : null}

          {readinessTab === 'support' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#18181C] border border-slate-200/90 dark:border-white/15 p-6 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="font-mono text-[11px] uppercase tracking-wider font-bold text-[#0052cb] dark:text-zinc-200">
                    Guided Safe Demo Environment
                  </div>
                  <h3 className="font-bricolage text-lg font-bold text-[#0A1628] dark:text-white">
                    See {product.name} tailored to your workflow
                  </h3>
                  <p className="text-xs sm:text-sm text-[#425466] dark:text-zinc-300 leading-relaxed">
                    {dossier.demoWalkthrough}
                  </p>
                </div>
                <div className="pt-2">
                  <SmartLink
                    href={demoHref}
                    className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0052cb] hover:bg-[#003da8] text-white text-xs font-semibold transition-colors"
                  >
                    <span>{maturity.tailoredCta}</span>
                    <HoverArrow />
                  </SmartLink>
                </div>
              </div>

              <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#18181C] border border-slate-200/90 dark:border-white/15 p-6 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="font-mono text-[11px] uppercase tracking-wider font-bold text-slate-600 dark:text-zinc-300">
                    Support &amp; Technical Documentation
                  </div>
                  <h3 className="font-bricolage text-lg font-bold text-[#0A1628] dark:text-white">
                    Direct engineering onboarding &amp; support
                  </h3>
                  <p className="text-xs sm:text-sm text-[#425466] dark:text-zinc-300 leading-relaxed">
                    {dossier.supportRouteNote}
                  </p>
                </div>
                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <SmartLink
                    href={supportHref}
                    className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-zinc-200"
                  >
                    <span>Contact product support</span>
                    <HoverArrow />
                  </SmartLink>
                  <SmartLink
                    href="/contact?intent=technical"
                    className="text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:text-[#0A1628] dark:hover:text-white"
                  >
                    Request architecture docs &rarr;
                  </SmartLink>
                </div>
              </div>
            </div>
          ) : null}
        </section>

        {/* Section 05: Architecture & Performance Targets */}
        {safeMetrics.length > 0 ? (
          <section className="rounded-3xl bg-white dark:bg-[#111114] vercel-grid-frame p-6 sm:p-10 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SectionEyebrow number="05" label="Architecture & Performance Targets" />
              <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                Benchmarked per workload &amp; cloud deployment
              </span>
            </div>
            <div
              className={`grid ${getBalancedDividerGridClass(safeMetrics.length, 4)} rounded-2xl border border-slate-200 dark:border-white/15 bg-[#F8FAFC] dark:bg-[#18181C] divide-y sm:divide-y-0 sm:divide-x sm:divide-dashed divide-slate-200 dark:divide-white/15 overflow-hidden`}
            >
              {safeMetrics.map((m, idx) => (
                <div key={`${m.label}-${idx}`} className="p-5 sm:p-6">
                  <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-[#0052cb] dark:text-zinc-200">
                    <ShieldCheck className="size-3.5" aria-hidden="true" />
                    <span>{m.label}</span>
                  </div>
                  <div className="font-bricolage text-xl sm:text-2xl font-extrabold text-[#0A1628] dark:text-white mt-1 tabular-nums">
                    {m.value}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Section 06: System Architecture & Underlying Technologies */}
        {product.architectureSummary || techs.length > 0 ? (
          <section className="rounded-3xl bg-white dark:bg-[#111114] vercel-grid-frame p-6 sm:p-10 space-y-6">
            <SectionEyebrow number="06" label="System Architecture & Technology Stack" />
            {product.architectureSummary ? (
              <LexicalRenderer content={product.architectureSummary} />
            ) : null}
            {techs.length > 0 ? (
              <div className="pt-4 border-t border-dashed border-slate-200 dark:border-white/15 flex flex-wrap gap-2">
                {techs.map((tech) => (
                  <span
                    key={tech.slug}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#18181C] border border-slate-200 dark:border-white/15 px-3.5 py-2 text-xs font-mono font-semibold text-[#0A1628] dark:text-zinc-200"
                  >
                    <Layers className="size-3.5 text-[#0052cb] dark:text-zinc-200" aria-hidden="true" />
                    <span>{tech.name}</span>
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
              <SectionEyebrow number="07" label="Explore Companion SaaS Platforms" />
              <SmartLink
                href="/saas#compare"
                className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-zinc-200"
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
                    className="group rounded-2xl bg-white dark:bg-[#111114] stripe-card vercel-grid-frame p-6 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-mono text-[10px] font-bold ${sibMaturity.badgeClasses}`}
                        >
                          <span className={`size-1.5 rounded-full ${sibMaturity.dotClass}`} />
                          <span>{sibMaturity.status}</span>
                        </span>
                        <span className="font-mono text-[10px] text-slate-600 dark:text-zinc-400">saas/{sib.slug}</span>
                      </div>
                      <h3 className="font-bricolage text-lg font-bold text-[#0A1628] dark:text-white group-hover:text-[#0052cb] dark:group-hover:text-[#E5C07B] transition-colors">
                        {sib.name}
                      </h3>
                      <p className="text-xs text-[#425466] dark:text-zinc-300 line-clamp-2 leading-relaxed">
                        {sanitizePublicClaimText(sib.tagline || sib.summary)}
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-zinc-200">
                      <span>Inspect Specs</span>
                      <HoverArrow />
                    </div>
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
