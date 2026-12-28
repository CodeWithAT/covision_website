import React, { useMemo, useState } from 'react'
import { Check } from 'lucide-react'
import type { SaaSProductDto } from '@covision/shared'
import { trackAnalyticsEvent } from '../../lib/analytics'
import { getProductMaturity, sanitizePublicClaimText } from '../../lib/credibility-governance'
import { HoverArrow } from '../ui/HoverArrow'
import { SafeMediaImage } from '../ui/SafeMediaImage'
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
}) => {
  const [selectedSlug, setSelectedSlug] = useState<string>(products[0]?.slug || '')

  const activeProduct = useMemo(() => {
    if (!products || products.length === 0) return null
    return products.find((p) => p.slug === selectedSlug) ?? products[0]
  }, [products, selectedSlug])

  if (!activeProduct) return null

  const maturity = getProductMaturity(activeProduct.slug)
  const safeSummary = sanitizePublicClaimText(activeProduct.summary)
  const capabilities = (activeProduct.capabilities || []).slice(0, 3)

  return (
    <section
      id="saas-workbench"
      className="section-y bg-[#F8FAFC] dark:bg-[#1C2541]/40 border-y border-slate-200/70 dark:border-[#3A506B]/60 text-[#0A1628] dark:text-slate-100 font-inter-tight"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0052cb] dark:text-[#7CD5C7]">
              Platforms
            </p>
            <h2 className="font-bricolage text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-[-0.025em] text-[#0A1628] dark:text-white leading-[1.1]">
              Ready-to-deploy software products.
            </h2>
            <p className="text-base text-[#425466] dark:text-slate-300 leading-relaxed">
              Production software platforms built for client workflows, unified HR operations, and FinTech infrastructure.
            </p>
          </div>

          <SmartLink
            href="/saas"
            className="group shrink-0 inline-flex items-center gap-2 text-sm font-semibold text-[#0052cb] dark:text-[#7CD5C7] hover:underline"
          >
            <span>Compare Platforms</span>
            <HoverArrow />
          </SmartLink>
        </div>

        {/* Clean Underline Product Selector */}
        <div
          role="tablist"
          aria-label="CoVision software platforms"
          className="flex items-center gap-6 sm:gap-8 border-b border-slate-200 dark:border-[#3A506B]/70 overflow-x-auto no-scrollbar"
        >
          {products.map((prod) => {
            const isSelected = prod.slug === activeProduct.slug
            return (
              <button
                key={prod.slug}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedSlug(prod.slug)}
                className={`relative pb-4 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'text-[#0052cb] dark:text-[#7CD5C7]'
                    : 'text-slate-500 dark:text-slate-400 hover:text-[#0A1628] dark:hover:text-white'
                }`}
              >
                {prod.name}
                {isSelected ? (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0052cb] dark:bg-[#7CD5C7]" />
                ) : null}
              </button>
            )
          })}
        </div>

        {/* Minimal 2-Column Content Split */}
        <div className="pt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <h3 className="font-bricolage text-2xl sm:text-3xl font-semibold text-[#0A1628] dark:text-white tracking-tight leading-tight">
                {activeProduct.name}
              </h3>
              <p className="text-sm sm:text-base text-[#425466] dark:text-slate-300 leading-relaxed">
                {safeSummary}
              </p>
            </div>

            {capabilities.length > 0 ? (
              <ul className="space-y-2.5">
                {capabilities.map((cap, idx) => (
                  <li
                    key={`${cap.title}-${idx}`}
                    className="flex items-start gap-2.5 text-sm text-[#0A1628] dark:text-slate-200"
                  >
                    <Check
                      className="size-4 text-[#0052cb] dark:text-[#7CD5C7] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{sanitizePublicClaimText(cap.title)}</span>
                  </li>
                ))}
              </ul>
            ) : null}

            <div className="pt-2 flex flex-wrap items-center gap-5">
              <SmartLink
                href={`/saas/${activeProduct.slug}`}
                className="group inline-flex items-center gap-2 rounded-md bg-[#0052cb] hover:bg-[#003da8] dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] px-5 py-2.5 text-sm font-semibold text-white dark:text-[#0B132B] transition-colors"
              >
                <span>Explore Platform</span>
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
                className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A1628] dark:text-slate-200 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors"
              >
                <span>{maturity.tailoredCta}</span>
                <HoverArrow />
              </SmartLink>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-[#0B132B]">
              <SafeMediaImage
                media={activeProduct.heroImage || activeProduct.logo}
                publicMediaBaseUrl={publicMediaBaseUrl}
                fallbackAlt={activeProduct.name}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
