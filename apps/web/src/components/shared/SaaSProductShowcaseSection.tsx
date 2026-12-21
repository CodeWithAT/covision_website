import React, { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2 } from 'lucide-react'
import type { SaaSProductDto } from '@covision/shared'
import { trackAnalyticsEvent } from '../../lib/analytics'
import {
  filterPublicTechnologies,
  getProductMaturity,
  sanitizePublicClaimText,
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

export const SaaSProductShowcaseSection: React.FC<SaaSProductShowcaseSectionProps> = ({
  products,
  publicMediaBaseUrl,
  sectionNumber = '04',
  compactOnHome = false,
}) => {
  const [selectedSlug, setSelectedSlug] = useState<string>(products[0]?.slug || '')

  const activeProduct = useMemo(() => {
    if (!products || products.length === 0) return null
    return products.find((p) => p.slug === selectedSlug) ?? products[0]
  }, [products, selectedSlug])

  if (!activeProduct) return null

  const maturity = getProductMaturity(activeProduct.slug)
  const safeTagline = sanitizePublicClaimText(activeProduct.tagline)
  const safeSummary = sanitizePublicClaimText(activeProduct.summary)
  const capabilities = (activeProduct.capabilities || []).slice(0, 5)
  const technologies = filterPublicTechnologies(activeProduct.technologies)
    .filter((t): t is Exclude<typeof t, string | number> => Boolean(t) && typeof t === 'object')
    .slice(0, 8)

  return (
    <section
      id="saas-workbench"
      className="section-y bg-paper relative border-t border-slate-200/80 dark:border-[#3A506B]/65 text-[#0A1628] dark:text-slate-100 font-inter-tight"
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
              <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#5BC0BE]">
                engineered like developer platforms.
              </span>
            </h2>
            <p className="text-sm sm:text-base text-[#425466] dark:text-slate-300 leading-relaxed max-w-2xl">
              Explore production software platforms built to streamline client communication workflows,
              unify HRMS and recruitment operations, and power scalable FinTech investment infrastructure.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <SmartLink
              href="/saas#compare"
              className="group inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F8FAFC] dark:bg-[#1C2541] hover:bg-blue-50 dark:hover:bg-[#3A506B] border border-slate-200 dark:border-[#3A506B]/85 hover:border-[#0052cb]/40 dark:hover:border-[#5BC0BE]/70 text-xs font-semibold text-[#0A1628] dark:text-slate-100 hover:text-[#0052cb] dark:hover:text-[#5BC0BE] transition-colors"
            >
              <span>Compare All {products.length} Platforms</span>
              <HoverArrow />
            </SmartLink>

            {compactOnHome ? (
              <SmartLink
                href="/saas"
                className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0A1628] dark:bg-[#5BC0BE] hover:bg-[#0052cb] dark:hover:bg-[#72d2d0] text-white dark:text-[#0B132B] text-xs font-semibold transition-colors"
              >
                <span>Open Full SaaS Hub</span>
                <HoverArrow />
              </SmartLink>
            ) : null}
          </div>
        </div>

        {/* Clean Hairline Showcase Frame */}
        <div className="relative rounded-3xl bg-white dark:bg-[#1C2541] vercel-grid-frame overflow-hidden">
          {/* Platform Tabs Strip */}
          <div className="border-b border-slate-200/90 dark:border-[#3A506B]/65 bg-[#F8FAFC] dark:bg-[#0B132B] px-4 sm:px-6 pt-2.5 overflow-x-auto no-scrollbar">
            <div className="flex items-center justify-between gap-2 min-w-max">
              {products.map((prod) => {
                const isSelected = prod.slug === activeProduct.slug
                return (
                  <button
                    key={prod.slug}
                    type="button"
                    onClick={() => setSelectedSlug(prod.slug)}
                    className={`relative px-4 py-3 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-2 ${
                      isSelected ? 'text-[#0A1628] dark:text-white' : 'text-[#425466] dark:text-slate-300 hover:text-[#0A1628] dark:hover:text-zinc-200'
                    }`}
                  >
                    <span
                      className={`size-1.5 rounded-full ${
                        isSelected ? 'bg-[#0052cb] dark:bg-[#5BC0BE]' : 'bg-slate-300 dark:bg-[#3A506B]'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{prod.name}</span>
                    {isSelected ? (
                      <motion.span
                        layoutId="vercel-saas-tab-indicator"
                        className="absolute inset-x-2 bottom-0 h-[2px] bg-[#0052cb] dark:bg-[#5BC0BE] rounded-full"
                        transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      />
                    ) : null}
                  </button>
                )
              })}
            </div>
          </div>

          {/* 2-Column Clean Product Split */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeProduct.slug}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200/90 dark:divide-[#3A506B]/60"
            >
              {/* Left Editorial Overview */}
              <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between space-y-6 bg-white dark:bg-[#1C2541]">
                <div className="space-y-5">
                  <div>
                    <div className="text-[0.6875rem] font-mono uppercase tracking-[0.16em] text-[#0052cb] dark:text-[#5BC0BE] font-semibold">
                      {activeProduct.badge || maturity.offeringType}
                    </div>
                    <h3 className="mt-2 font-bricolage text-2xl sm:text-3xl font-bold text-[#0A1628] dark:text-white tracking-tight">
                      {activeProduct.name}
                    </h3>
                    {safeTagline ? (
                      <p className="mt-1.5 text-xs sm:text-sm font-semibold text-[#0052cb] dark:text-slate-200">
                        {safeTagline}
                      </p>
                    ) : null}
                    <p className="mt-3 text-sm text-[#425466] dark:text-slate-300 leading-relaxed">
                      {safeSummary}
                    </p>
                  </div>

                  {/* Capability Bento Matrix */}
                  {capabilities.length > 0 ? (
                    <div className="rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-slate-200/80 dark:bg-[#3A506B]/50 grid grid-cols-1 sm:grid-cols-2 gap-px overflow-hidden">
                      {capabilities.map((cap, idx) => (
                        <div
                          key={`${cap.title}-${idx}`}
                          className={`bg-white dark:bg-[#1C2541] p-3.5 flex items-start gap-2.5 ${
                            capabilities.length === 5 && idx === 4 ? 'sm:col-span-2' : ''
                          }`}
                        >
                          <CheckCircle2
                            className="size-4 text-[#0052cb] dark:text-[#5BC0BE] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <div className="font-bricolage text-xs sm:text-[0.8125rem] font-bold text-[#0A1628] dark:text-slate-100 leading-snug">
                            {sanitizePublicClaimText(cap.title)}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {technologies.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {technologies.map((t) => (
                        <span
                          key={t.slug}
                          className="px-2.5 py-1 rounded-md bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200/80 dark:border-[#3A506B]/85 font-mono text-[0.65625rem] font-medium text-slate-600 dark:text-slate-300"
                        >
                          {t.name}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>

                {/* Action Row */}
                <div className="pt-4 border-t border-dashed border-slate-200 dark:border-[#3A506B]/85 flex flex-wrap items-center justify-between gap-3">
                  <SmartLink
                    href={`/saas/${activeProduct.slug}`}
                    className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0052cb] hover:bg-[#003da8] text-white dark:bg-[#5BC0BE] dark:hover:bg-[#72d2d0] dark:text-[#0B132B] text-xs sm:text-sm font-semibold shadow-2xs transition-colors"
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
                    className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A1628] dark:text-slate-200 hover:text-[#0052cb] dark:hover:text-[#5BC0BE] transition-colors"
                  >
                    <span>{maturity.tailoredCta}</span>
                    <HoverArrow />
                  </SmartLink>
                </div>
              </div>

              {/* Right Uncluttered Editorial Photography */}
              <div className="lg:col-span-7 bg-[#F8FAFC] dark:bg-[#0B132B] p-5 sm:p-7 flex items-stretch">
                <div className="relative w-full min-h-72 lg:min-h-[420px] rounded-2xl overflow-hidden border border-slate-200/90 dark:border-[#3A506B]/85 bg-[#0B132B]">
                  <SafeMediaImage
                    media={activeProduct.heroImage || activeProduct.logo}
                    publicMediaBaseUrl={publicMediaBaseUrl}
                    fallbackAlt={activeProduct.name}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
