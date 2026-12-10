import React, { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  CheckCircle2,
  Cpu,
  Globe,
  Layers,
  Lock,
  ShieldCheck,
  Terminal,
} from 'lucide-react'
import { isPubliclyRenderable, type SaaSProductDto } from '@covision/shared'
import { trackAnalyticsEvent } from '../../lib/analytics'
import {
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

type WorkbenchTab = 'preview' | 'telemetry' | 'spec'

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
  const capabilities = (activeProduct.capabilities || []).slice(0, 4)
  const safeMetrics = sanitizeSaasMetrics(activeProduct.metrics)
  const technologies = (activeProduct.technologies || [])
    .filter((t): t is Exclude<typeof t, string | number> => Boolean(t) && typeof t === 'object')
    .slice(0, 6)

  return (
    <section
      id="saas-workbench"
      className="section-y bg-paper relative border-t border-slate-200/80 text-[#0A1628] font-inter-tight"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl space-y-3">
            <SectionEyebrow
              number={sectionNumber}
              label="CoVision SaaS Product Suite"
              tone="dark"
            />
            <h2 className="font-bricolage text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] text-[#0A1628] leading-[1.06]">
              Ready-to-deploy software products,{' '}
              <span className="font-editorial italic font-normal text-[#0052cb]">
                engineered like developer platforms.
              </span>
            </h2>
            <p className="text-sm sm:text-base text-[#425466] leading-relaxed max-w-2xl">
              Explore software platforms designed to simplify commerce, automate workflows, improve
              digital experiences and turn operational data into useful decisions. View each product
              to understand its current capabilities and availability.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <SmartLink
              href="/saas#compare"
              className="group inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F8FAFC] hover:bg-blue-50 border border-slate-200 hover:border-[#0052cb]/40 text-xs font-semibold text-[#0A1628] hover:text-[#0052cb] transition-colors"
            >
              <span>Compare All {products.length} Platforms</span>
              <HoverArrow />
            </SmartLink>

            {compactOnHome ? (
              <SmartLink
                href="/saas"
                className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0A1628] hover:bg-[#0052cb] text-white text-xs font-semibold transition-colors"
              >
                <span>Open Full SaaS Hub</span>
                <HoverArrow />
              </SmartLink>
            ) : null}
          </div>
        </div>

        {/* Vercel-Inspired Hairline Blueprint Workbench Frame */}
        <div className="relative rounded-3xl bg-white vercel-grid-frame overflow-hidden">
          {/* Corner Coordinate Crosshairs */}
          <span
            aria-hidden="true"
            className="hidden sm:block absolute top-2 left-2.5 font-mono text-[11px] leading-none text-slate-300 select-none pointer-events-none z-20"
          >
            +
          </span>
          <span
            aria-hidden="true"
            className="hidden sm:block absolute top-2 right-2.5 font-mono text-[11px] leading-none text-slate-300 select-none pointer-events-none z-20"
          >
            +
          </span>

          {/* Top Platform Tabs Strip */}
          <div className="border-b border-slate-200/90 bg-[#F8FAFC] px-4 sm:px-6 pt-3 overflow-x-auto no-scrollbar">
            <div className="flex items-center justify-between gap-2 min-w-max">
              {products.map((prod) => {
                const isSelected = prod.slug === activeProduct.slug
                return (
                  <button
                    key={prod.slug}
                    type="button"
                    onClick={() => setSelectedSlug(prod.slug)}
                    className={`relative px-4 py-3 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-2 ${
                      isSelected ? 'text-[#0A1628]' : 'text-[#425466] hover:text-[#0A1628]'
                    }`}
                  >
                    <span
                      className={`size-1.5 rounded-full ${
                        isSelected ? 'bg-[#0052cb]' : 'bg-slate-300'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{prod.name}</span>
                    {isSelected ? (
                      <motion.span
                        layoutId="vercel-saas-tab-indicator"
                        className="absolute inset-x-2 bottom-0 h-[2px] bg-[#0052cb] rounded-full"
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
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200/90"
            >
              {/* Left Specification Column */}
              <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between space-y-6 bg-white">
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
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-semibold">
                          <ShieldCheck className="size-3 text-[#0052cb]" aria-hidden="true" />
                          <span>{activeProduct.badge}</span>
                        </span>
                      ) : null}
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F8FAFC] border border-slate-200 font-mono text-[11px] text-slate-600">
                      <Globe className="size-3 text-slate-400" aria-hidden="true" />
                      <span className="truncate max-w-[160px]">{routeDisplay}</span>
                    </span>
                  </div>

                  <div>
                    <h3 className="font-bricolage text-2xl sm:text-3xl font-bold text-[#0A1628] tracking-tight">
                      {activeProduct.name}
                    </h3>
                    {safeTagline ? (
                      <p className="mt-1 text-xs sm:text-sm font-semibold text-[#0052cb]">
                        {safeTagline}
                      </p>
                    ) : null}
                    <p className="mt-3 text-sm text-[#425466] leading-relaxed">
                      {safeSummary}
                    </p>
                    <p className="mt-2.5 text-[11px] font-mono text-slate-500 leading-relaxed">
                      {maturity.offeringType} — {maturity.readinessNote}
                    </p>
                  </div>

                  {/* 1px Hairline Capability Bento Matrix */}
                  {capabilities.length > 0 ? (
                    <div className="rounded-2xl border border-slate-200 bg-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-px overflow-hidden">
                      {capabilities.map((cap, idx) => (
                        <div key={`${cap.title}-${idx}`} className="bg-white p-4 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] font-bold text-[#0052cb]">
                              0{idx + 1}
                            </span>
                            <CheckCircle2
                              className="size-3.5 text-emerald-600 shrink-0"
                              aria-hidden="true"
                            />
                          </div>
                          <div className="font-bricolage text-xs sm:text-[13px] font-bold text-[#0A1628] leading-snug">
                            {sanitizePublicClaimText(cap.title)}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>

                {/* Action Row */}
                <div className="pt-4 border-t border-dashed border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <SmartLink
                    href={`/saas/${activeProduct.slug}`}
                    className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0052cb] hover:bg-[#003da8] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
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
                    className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A1628] hover:text-[#0052cb] transition-colors"
                  >
                    <span>{maturity.tailoredCta}</span>
                    <HoverArrow />
                  </SmartLink>
                </div>
              </div>

              {/* Right Vercel Simulated Product Window & Telemetry Canvas */}
              <div className="lg:col-span-7 bg-[#F8FAFC] p-5 sm:p-7 flex flex-col gap-5">
                <div className="rounded-2xl vercel-window text-white overflow-hidden flex flex-col flex-1">
                  {/* Window Top Bar */}
                  <div className="px-4 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-white/[0.02]">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5" aria-hidden="true">
                        <span className="size-2.5 rounded-full bg-rose-400/70" />
                        <span className="size-2.5 rounded-full bg-amber-400/70" />
                        <span className="size-2.5 rounded-full bg-emerald-400/70" />
                      </div>
                      <span className="px-2.5 py-0.5 rounded-md bg-white/[0.06] border border-white/10 font-mono text-[11px] text-slate-300 truncate max-w-[200px] sm:max-w-[260px]">
                        {routeDisplay}
                      </span>
                    </div>

                    {/* Interactive Window Mode Switcher */}
                    <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-white/[0.06] border border-white/10">
                      {(
                        [
                          ['preview', 'Preview Canvas'],
                          ['telemetry', 'Telemetry'],
                          ['spec', 'CLI & Stack'],
                        ] as const
                      ).map(([modeKey, modeLabel]) => {
                        const isModeActive = windowTab === modeKey
                        return (
                          <button
                            key={modeKey}
                            type="button"
                            onClick={() => setWindowTab(modeKey)}
                            className={`relative px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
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
                  <div className="p-5 sm:p-6 min-h-[290px] flex flex-col flex-1 justify-between">
                    {windowTab === 'preview' ? (
                      <div className="flex flex-col flex-1">
                        <div className="relative flex-1 min-h-56 sm:min-h-64 rounded-xl overflow-hidden border border-white/10 bg-[#0A1628]">
                          <SafeMediaImage
                            media={activeProduct.heroImage || activeProduct.logo}
                            publicMediaBaseUrl={publicMediaBaseUrl}
                            fallbackAlt={activeProduct.name}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#060E1B]/90 via-transparent to-[#060E1B]/25 pointer-events-none" />
                          <div className="absolute top-3 left-3 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#060E1B]/85 backdrop-blur-md border border-white/15 text-[11px] font-mono text-sky-200">
                            <span className={`size-1.5 rounded-full ${maturity.dotClass}`} />
                            <span>{maturity.status} · Dedicated Environment</span>
                          </div>
                          <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-3">
                            <div>
                              <div className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
                                {activeProduct.badge || 'Managed Platform'}
                              </div>
                              <div className="font-bricolage text-base sm:text-lg font-bold text-white leading-tight">
                                {safeTagline || activeProduct.name}
                              </div>
                            </div>
                            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 border border-white/15 font-mono text-[10px] text-slate-200 shrink-0">
                              <Lock className="size-3 text-sky-300" aria-hidden="true" />
                              <span>Tenant Isolated</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {windowTab === 'telemetry' ? (
                      <div className="space-y-5 my-auto">
                        <div className="flex items-center justify-between border-b border-white/10 pb-3">
                          <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-sky-300">
                            <Activity className="size-4" aria-hidden="true" />
                            <span>Architecture Targets &amp; Runtime Guardrails</span>
                          </div>
                          <span className="text-[11px] font-mono text-sky-300">
                            ● Scoped per Deployment
                          </span>
                        </div>

                        {safeMetrics.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-3 rounded-xl border border-white/10 bg-white/[0.03] divide-y sm:divide-y-0 sm:divide-x divide-white/10 overflow-hidden">
                            {safeMetrics.map((m, idx) => (
                              <div key={`${m.label}-${idx}`} className="p-4">
                                <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                                  {m.label}
                                </div>
                                <div className="font-bricolage text-xl font-extrabold text-white mt-1 tabular-nums">
                                  {m.value}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-xs text-slate-300">
                            Operational telemetry and availability targets are configured per customer tenant
                            during environment provisioning.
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
                      </div>
                    ) : null}

                    {windowTab === 'spec' ? (
                      <div className="space-y-4 font-mono text-xs my-auto">
                        <div className="flex items-center justify-between border-b border-white/10 pb-3">
                          <div className="flex items-center gap-2 text-sky-300 font-bold uppercase tracking-wider">
                            <Terminal className="size-4" aria-hidden="true" />
                            <span>Deployment Profile • {activeProduct.slug}</span>
                          </div>
                          <span className="text-[11px] text-slate-400">JSON / Runtime Spec</span>
                        </div>

                        <div className="rounded-xl bg-[#040914] border border-white/10 p-4 space-y-1.5 leading-relaxed text-slate-300 overflow-x-auto">
                          <div>
                            <span className="text-sky-400">$</span> covision provision{' '}
                            <span className="text-emerald-300">--platform={activeProduct.slug}</span>{' '}
                            <span className="text-slate-400">--isolation=dedicated</span>
                          </div>
                          <div className="text-slate-400">
                            &gt; Binding modules:{' '}
                            <span className="text-white">
                              {capabilities.map((c) => sanitizePublicClaimText(c.title)).join(', ') || 'Core Platform Suite'}
                            </span>
                          </div>
                          <div className="text-slate-400">
                            &gt; Runtime stack:{' '}
                            <span className="text-sky-200">
                              {technologies.map((t) => t.name).join(' · ') || 'Enterprise Cloud Native'}
                            </span>
                          </div>
                          <div className="text-emerald-300">
                            ✓ Ready at /saas/{activeProduct.slug} (Client-Owned IP)
                          </div>
                        </div>

                        {technologies.length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {technologies.map((t) => (
                              <span
                                key={t.slug}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.06] border border-white/10 text-[11px] text-slate-200"
                              >
                                <Cpu className="size-3 text-sky-300" aria-hidden="true" />
                                <span>{t.name}</span>
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* Bottom Tabular Stack & Ownership Strip */}
                <div className="rounded-xl bg-white border border-slate-200/90 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500">
                      <Layers className="size-3.5 text-[#0052cb]" aria-hidden="true" />
                      <span>Stack:</span>
                    </span>
                    {technologies.slice(0, 4).map((tech) => (
                      <span
                        key={tech.slug}
                        className="px-2.5 py-0.5 rounded-md bg-[#F8FAFC] border border-slate-200 text-xs font-medium text-[#0A1628]"
                      >
                        {tech.name}
                      </span>
                    ))}
                  </div>
                  <span className="text-[11px] font-mono text-slate-500">
                    Client-Owned IP &amp; Private Deployment
                  </span>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Bottom 1px Bordered Quick-Switch Index Bar */}
          {products.length > 1 ? (
            <div className="border-t border-slate-200/90 bg-[#F8FAFC] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/90">
              {products.map((prod, idx) => {
                const isSelected = prod.slug === activeProduct.slug
                return (
                  <button
                    key={prod.slug}
                    type="button"
                    onClick={() => setSelectedSlug(prod.slug)}
                    className={`p-3.5 text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected ? 'bg-white' : 'hover:bg-white/70'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] text-[#0052cb] font-bold">
                        0{idx + 1} • {prod.badge || 'Platform'}
                      </div>
                      <div className="font-bricolage text-xs font-bold text-[#0A1628] truncate mt-0.5">
                        {prod.name}
                      </div>
                    </div>
                    <span
                      className={`size-2 rounded-full shrink-0 ${
                        isSelected ? 'bg-[#0052cb]' : 'bg-slate-300'
                      }`}
                    />
                  </button>
                )
              })}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
