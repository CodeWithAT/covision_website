import React, { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  CheckCircle2,
  Cpu,
  Globe,
  Lock,
  ShieldCheck,
} from 'lucide-react'
import { isPubliclyRenderable, type SaaSProductDto } from '@covision/shared'
import { trackAnalyticsEvent } from '../../lib/analytics'
import {
  filterPublicTechnologies,
  getProductMaturity,
  sanitizePublicClaimText,
  sanitizeSaasMetrics,
} from '../../lib/credibility-governance'
import { HoverArrow } from '../ui/HoverArrow'
import { SafeMediaImage } from '../ui/SafeMediaImage'
import { SectionEyebrow } from '../ui/SectionEyebrow'
import { SmartLink } from '../ui/SmartLink'

interface SaaSProductShowcaseSectionProps {
  products: SaaSProductDto[]
  publicMediaBaseUrl: string
  sectionNumber?: string
  compactOnHome?: boolean
}

type WorkbenchTab = 'preview' | 'architecture'

export const SaaSProductShowcaseSection: React.FC<SaaSProductShowcaseSectionProps> = ({
  products,
  publicMediaBaseUrl,
  sectionNumber = '04',
  compactOnHome = false,
}) => {
  const [selectedSlug, setSelectedSlug] = useState<string>(products[0]?.slug || '')
  const [windowTab, setWindowTab] = useState<WorkbenchTab>('preview')

  const activeProduct = useMemo(() => {
    if (!products || products.length === 0) return null
    return products.find((p) => p.slug === selectedSlug) ?? products[0]
  }, [products, selectedSlug])

  if (!activeProduct) return null

  const isVerifiedProduct = isPubliclyRenderable(activeProduct, { requireVerified: true })
  const isVerifiedUrl = isVerifiedProduct && Boolean(activeProduct.productUrl)
  const routeDisplay = isVerifiedUrl
    ? activeProduct.productUrl!.replace(/^https?:\/\//, '').replace(/\/+$/, '')
    : `saas/${activeProduct.slug}`

  const maturity = getProductMaturity(activeProduct.slug)
  const safeTagline = sanitizePublicClaimText(activeProduct.tagline)
  const safeSummary = sanitizePublicClaimText(activeProduct.summary)
  const capabilities = (activeProduct.capabilities || []).slice(0, 5)
  const safeMetrics = sanitizeSaasMetrics(activeProduct.metrics)
  const technologies = filterPublicTechnologies(activeProduct.technologies)
    .filter((t): t is Exclude<typeof t, string | number> => Boolean(t) && typeof t === 'object')
    .slice(0, 12)

  return (
    <section
      id="saas-workbench"
      className="section-y bg-paper relative border-t border-slate-200/80 dark:border-white/10 text-[#0A1628] dark:text-zinc-100 font-inter-tight"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl space-y-3">
            <SectionEyebrow
              number={sectionNumber}
              label="CoVision SaaS Product Suite"
              tone="dark"
            />
            <h2 className="font-bricolage text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] text-[#0A1628] dark:text-white leading-[1.06]">
              Ready-to-deploy software products,{' '}
              <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#E5C07B]">
                engineered like developer platforms.
              </span>
            </h2>
            <p className="text-sm sm:text-base text-[#425466] dark:text-zinc-300 leading-relaxed max-w-2xl">
              Explore production software platforms built to streamline client communication workflows,
              unify HRMS and recruitment operations, and power scalable FinTech investment infrastructure.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <SmartLink
              href="/saas#compare"
              className="group inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F8FAFC] dark:bg-[#18181C] hover:bg-blue-50 dark:hover:bg-[#222228] border border-slate-200 dark:border-white/15 hover:border-[#0052cb]/40 dark:hover:border-white/30 text-xs font-semibold text-[#0A1628] dark:text-zinc-100 hover:text-[#0052cb] dark:hover:text-[#E5C07B] transition-colors"
            >
              <span>Compare All {products.length} Platforms</span>
              <HoverArrow />
            </SmartLink>

            {compactOnHome ? (
              <SmartLink
                href="/saas"
                className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0A1628] dark:bg-white hover:bg-[#0052cb] dark:hover:bg-zinc-200 text-white dark:text-[#0A1628] text-xs font-semibold transition-colors"
              >
                <span>Open Full SaaS Hub</span>
                <HoverArrow />
              </SmartLink>
            ) : null}
          </div>
        </div>

        {/* Clean Vercel-Inspired Hairline Product Workbench Frame */}
        <div className="relative rounded-3xl bg-white dark:bg-[#111114] vercel-grid-frame overflow-hidden">
          {/* Top Platform Tabs Strip */}
          <div className="border-b border-slate-200/90 dark:border-white/10 bg-[#F8FAFC] dark:bg-[#0E0E11] px-4 sm:px-6 pt-2.5 overflow-x-auto no-scrollbar">
            <div className="flex items-center justify-between gap-2 min-w-max">
              {products.map((prod) => {
                const isSelected = prod.slug === activeProduct.slug
                return (
                  <button
                    key={prod.slug}
                    type="button"
                    onClick={() => setSelectedSlug(prod.slug)}
                    className={`relative px-4 py-3 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-2 ${
                      isSelected ? 'text-[#0A1628] dark:text-white' : 'text-[#425466] dark:text-zinc-400 hover:text-[#0A1628] dark:hover:text-slate-200'
                    }`}
                  >
                    <span
                      className={`size-1.5 rounded-full ${
                        isSelected ? 'bg-[#0052cb] dark:bg-[#E5C07B]' : 'bg-slate-300 dark:bg-zinc-700'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{prod.name}</span>
                    {isSelected ? (
                      <motion.span
                        layoutId="vercel-saas-tab-indicator"
                        className="absolute inset-x-2 bottom-0 h-[2px] bg-[#0052cb] dark:bg-[#E5C07B] rounded-full"
                        transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      />
                    ) : null}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Main 2-Column Split Workbench */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeProduct.slug}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200/90 dark:divide-white/10"
            >
              {/* Left Specification Column */}
              <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between space-y-6 bg-white dark:bg-[#111114]">
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-mono font-bold ${maturity.badgeClasses}`}
                      >
                        <span className={`size-1.5 rounded-full ${maturity.dotClass}`} aria-hidden="true" />
                        <span>{maturity.status}</span>
                      </span>
                      {activeProduct.badge ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-[#18181C] border border-slate-200 dark:border-white/15 text-slate-700 dark:text-zinc-200 text-[11px] font-semibold">
                          <ShieldCheck className="size-3 text-[#0052cb] dark:text-zinc-200" aria-hidden="true" />
                          <span>{activeProduct.badge}</span>
                        </span>
                      ) : null}
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F8FAFC] dark:bg-[#18181C] border border-slate-200 dark:border-white/15 font-mono text-[11px] text-slate-600 dark:text-zinc-300">
                      <Globe className="size-3 text-slate-400" aria-hidden="true" />
                      <span className="truncate max-w-[160px]">{routeDisplay}</span>
                    </span>
                  </div>

                  <div>
                    <h3 className="font-bricolage text-2xl sm:text-3xl font-bold text-[#0A1628] dark:text-white tracking-tight">
                      {activeProduct.name}
                    </h3>
                    {safeTagline ? (
                      <p className="mt-1 text-xs sm:text-sm font-semibold text-[#0052cb] dark:text-zinc-200">
                        {safeTagline}
                      </p>
                    ) : null}
                    <p className="mt-3 text-sm text-[#425466] dark:text-zinc-300 leading-relaxed">
                      {safeSummary}
                    </p>
                    <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#F8FAFC] dark:bg-[#18181C] border border-slate-200 dark:border-white/15 text-[11.5px] font-medium text-slate-600 dark:text-zinc-300">
                      <span className={`size-1.5 rounded-full ${maturity.dotClass} shrink-0`} aria-hidden="true" />
                      <span>{maturity.offeringType}</span>
                    </div>
                  </div>

                  {/* 1px Hairline Capability Bento Matrix */}
                  {capabilities.length > 0 ? (
                    <div className="rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-200/80 dark:bg-white/10 grid grid-cols-1 sm:grid-cols-2 gap-px overflow-hidden">
                      {capabilities.map((cap, idx) => (
                        <div
                          key={`${cap.title}-${idx}`}
                          className={`bg-white dark:bg-[#18181C] p-3.5 flex items-start gap-2.5 ${
                            capabilities.length === 5 && idx === 4 ? 'sm:col-span-2' : ''
                          }`}
                        >
                          <CheckCircle2
                            className="size-4 text-[#0052cb] dark:text-zinc-200 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <div className="font-bricolage text-xs sm:text-[13px] font-bold text-[#0A1628] dark:text-zinc-100 leading-snug">
                            {sanitizePublicClaimText(cap.title)}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>

                {/* Action Row */}
                <div className="pt-4 border-t border-dashed border-slate-200 dark:border-white/15 flex flex-wrap items-center justify-between gap-3">
                  <SmartLink
                    href={`/saas/${activeProduct.slug}`}
                    className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0052cb] hover:bg-[#003da8] text-white text-xs sm:text-sm font-semibold shadow-2xs transition-colors"
                  >
                    <span>Inspect Platform Specs</span>
                    <HoverArrow />
                  </SmartLink>

                  <SmartLink
                    href={`/contact?intent=demo&product=${encodeURIComponent(activeProduct.slug)}&service=${encodeURIComponent(activeProduct.name)}`}
                    onClick={() =>
                      trackAnalyticsEvent('product_demo_cta_clicked', {
                        product_slug: activeProduct.slug,
                        cta_location: 'home_showcase',
                      })
                    }
                    className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A1628] dark:text-zinc-200 hover:text-[#0052cb] dark:hover:text-[#E5C07B] transition-colors"
                  >
                    <span>{maturity.tailoredCta}</span>
                    <HoverArrow />
                  </SmartLink>
                </div>
              </div>

              {/* Right Clean Product Preview & Architecture Frame */}
              <div className="lg:col-span-7 bg-[#F8FAFC] dark:bg-[#0E0E11] p-5 sm:p-7 flex flex-col">
                <div className="rounded-2xl vercel-window text-white overflow-hidden flex flex-col flex-1">
                  {/* Clean Header Bar (No fake macOS dots or fake CLI) */}
                  <div className="px-4 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-white/[0.02]">
                    <div className="flex items-center gap-2">
                      <span className={`size-2 rounded-full ${maturity.dotClass}`} aria-hidden="true" />
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                        {activeProduct.name} · {maturity.status}
                      </span>
                    </div>

                    {/* Clean 2-Mode Switcher */}
                    <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-white/[0.06] border border-white/10">
                      {(
                        [
                          ['preview', 'Overview'],
                          ['architecture', 'Architecture & Stack'],
                        ] as const
                      ).map(([modeKey, modeLabel]) => {
                        const isModeActive = windowTab === modeKey
                        return (
                          <button
                            key={modeKey}
                            type="button"
                            onClick={() => setWindowTab(modeKey)}
                            className={`relative px-3 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                              isModeActive ? 'text-[#0A1628]' : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            {isModeActive ? (
                              <motion.span
                                layoutId="vercel-window-mode-pill"
                                className="absolute inset-0 rounded-md bg-white"
                                transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                              />
                            ) : null}
                            <span className="relative z-10">{modeLabel}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Interactive Stage Body */}
                  <div className="p-5 sm:p-6 min-h-[300px] flex flex-col flex-1 justify-between">
                    {windowTab === 'preview' ? (
                      <div className="flex flex-col flex-1">
                        <div className="relative flex-1 min-h-60 sm:min-h-72 rounded-xl overflow-hidden border border-white/10 bg-[#0A1628]">
                          <SafeMediaImage
                            media={activeProduct.heroImage || activeProduct.logo}
                            publicMediaBaseUrl={publicMediaBaseUrl}
                            fallbackAlt={activeProduct.name}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-transparent to-[#09090B]/20 pointer-events-none" />
                          <div className="absolute top-3 left-3 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#09090B]/85 backdrop-blur-md border border-white/15 text-[11px] font-mono text-zinc-300">
                            <span className={`size-1.5 rounded-full ${maturity.dotClass}`} />
                            <span>{maturity.status} · Dedicated Environment</span>
                          </div>
                          <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-end justify-between gap-3">
                            <div>
                              <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-300">
                                {activeProduct.badge || 'Managed Platform'}
                              </div>
                              <div className="font-bricolage text-base sm:text-lg font-bold text-white leading-tight">
                                {safeTagline || activeProduct.name}
                              </div>
                            </div>
                            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 border border-white/15 font-mono text-[10px] text-slate-200 shrink-0">
                              <Lock className="size-3 text-zinc-300" aria-hidden="true" />
                              <span>Tenant Isolated</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {windowTab === 'architecture' ? (
                      <div className="space-y-5 my-auto">
                        <div className="flex items-center justify-between border-b border-white/10 pb-3">
                          <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-zinc-300">
                            <Activity className="size-4" aria-hidden="true" />
                            <span>Architecture Targets &amp; Deployment Profile</span>
                          </div>
                          <span className="text-[11px] font-mono text-slate-300">
                            Client-Owned IP
                          </span>
                        </div>

                        {safeMetrics.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-3 rounded-xl border border-white/10 bg-white/[0.03] divide-y sm:divide-y-0 sm:divide-x divide-white/10 overflow-hidden">
                            {safeMetrics.map((m, idx) => (
                              <div key={`${m.label}-${idx}`} className="p-4">
                                <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                                  {m.label}
                                </div>
                                <div className="font-bricolage text-lg font-extrabold text-white mt-1 tabular-nums">
                                  {m.value}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-xs text-slate-300 leading-relaxed">
                            Availability targets, telemetry, and integration scopes are finalised during
                            discovery based on your workload and deployment environment.
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                          {[
                            { title: 'Staged Blue/Green Rollouts', note: 'Controlled release switching' },
                            { title: 'Isolated VPC Option', note: 'AWS, Azure & GCP ready' },
                            { title: 'Full Audit Trail', note: 'SSO + role-based policy' },
                          ].map((guard) => (
                            <div
                              key={guard.title}
                              className="rounded-xl bg-white/[0.04] border border-white/10 p-3 space-y-0.5"
                            >
                              <div className="font-semibold text-white">{guard.title}</div>
                              <div className="text-[11px] text-slate-400">{guard.note}</div>
                            </div>
                          ))}
                        </div>

                        {technologies.length > 0 ? (
                          <div className="pt-2 flex flex-wrap gap-2">
                            {technologies.map((t) => (
                              <span
                                key={t.slug}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.06] border border-white/10 text-[11px] text-slate-200"
                              >
                                <Cpu className="size-3 text-zinc-300" aria-hidden="true" />
                                <span>{t.name}</span>
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
