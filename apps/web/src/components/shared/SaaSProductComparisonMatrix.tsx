import React, { useMemo, useState } from 'react'
import { CheckCircle2, Layers, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import type { SaaSProductDto } from '@covision/shared'
import { trackAnalyticsEvent } from '../../lib/analytics'
import { getProductMaturity } from '../../lib/credibility-governance'
import { getSaasProductDossier } from '../../lib/saas-product-dossiers'
import { HoverArrow } from '../ui/HoverArrow'
import { SectionEyebrow } from '../ui/SectionEyebrow'
import { SmartLink } from '../ui/SmartLink'

interface SaaSProductComparisonMatrixProps {
  products: SaaSProductDto[]
  sectionNumber?: string
}

export const SaaSProductComparisonMatrix: React.FC<SaaSProductComparisonMatrixProps> = ({
  products,
  sectionNumber = '03',
}) => {
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([])

  const visibleProducts = useMemo(() => {
    if (selectedSlugs.length === 0) return products
    const filtered = products.filter((p) => selectedSlugs.includes(p.slug))
    return filtered.length > 0 ? filtered : products
  }, [products, selectedSlugs])

  if (!products || products.length === 0) return null

  const toggleProduct = (slug: string) => {
    setSelectedSlugs((prev) => {
      if (prev.includes(slug)) {
        return prev.filter((item) => item !== slug)
      }
      return [...prev, slug]
    })
  }

  return (
    <section
      id="compare"
      className="scroll-mt-24 py-20 md:py-28 bg-[#F8FAFC] dark:bg-[#0B132B] stripe-guide-bg border-y border-slate-200/80 dark:border-[#3A506B]/85 text-[#0A1628] dark:text-slate-100 font-inter-tight"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl space-y-3">
            <SectionEyebrow number={sectionNumber} label="Product Comparison Matrix" />
            <h2 className="font-bricolage text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] text-[#0A1628] dark:text-white leading-[1.06]">
              Compare platforms side-by-side before{' '}
              <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#7CD5C7]">
                booking a demo.
              </span>
            </h2>
            <p className="text-sm sm:text-base text-[#425466] dark:text-slate-300 leading-relaxed max-w-2xl">
              Review intended users, current maturity status, native vs. custom integrations, and
              deployment models honestly across every product in the CoVision suite.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono text-slate-600 dark:text-slate-300 bg-white dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 rounded-xl px-4 py-2.5 self-start lg:self-auto">
            <SlidersHorizontal className="size-3.5 text-[#0052cb] dark:text-slate-200 shrink-0" aria-hidden="true" />
            <span>
              Comparing <strong className="text-[#0A1628] dark:text-white">{visibleProducts.length}</strong> of{' '}
              {products.length} platforms
            </span>
          </div>
        </div>

        {/* Interactive Product Selector Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedSlugs([])}
            aria-pressed={selectedSlugs.length === 0}
            className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer border ${
              selectedSlugs.length === 0
                ? 'bg-[#0A1628] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B] border-[#0A1628] dark:border-white'
                : 'bg-white dark:bg-[#1C2541] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#3A506B]/85 hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70'
            }`}
          >
            All Platforms ({products.length})
          </button>

          {products.map((prod) => {
            const isActive = selectedSlugs.includes(prod.slug)
            const maturity = getProductMaturity(prod.slug)
            return (
              <button
                key={prod.slug}
                type="button"
                onClick={() => toggleProduct(prod.slug)}
                aria-pressed={isActive}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer border ${
                  isActive
                    ? 'bg-[#0052cb] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B] border-[#0052cb] dark:border-[#7CD5C7] shadow-xs'
                    : 'bg-white dark:bg-[#1C2541] text-[#0A1628] dark:text-slate-200 border-slate-200 dark:border-[#3A506B]/85 hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70'
                }`}
              >
                <span
                  className={`size-1.5 rounded-full ${isActive ? 'bg-white' : maturity.dotClass}`}
                  aria-hidden="true"
                />
                <span>{prod.name}</span>
              </button>
            )
          })}
        </div>

        {/* Desktop Side-by-Side Comparison Table */}
        <div className="hidden lg:block rounded-3xl bg-white dark:bg-[#1C2541] vercel-grid-frame overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#3A506B]/85 bg-[#F8FAFC]/90 dark:bg-[#1C2541]/90">
                  <th
                    scope="col"
                    className="w-[210px] p-5 align-top text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-300 font-bold border-r border-slate-200/80 dark:border-[#3A506B]/85"
                  >
                    Evaluation Dimension
                  </th>
                  {visibleProducts.map((prod) => {
                    const maturity = getProductMaturity(prod.slug)
                    return (
                      <th
                        key={prod.slug}
                        scope="col"
                        className="p-5 align-top border-r last:border-r-0 border-slate-200/80 dark:border-[#3A506B]/85 min-w-[205px]"
                      >
                        <div className="space-y-2">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[0.625rem] font-mono font-bold ${maturity.badgeClasses}`}
                          >
                            <span className={`size-1.5 rounded-full ${maturity.dotClass}`} />
                            <span>{maturity.status}</span>
                          </span>
                          <div className="font-bricolage text-lg font-bold text-[#0A1628] dark:text-white">
                            {prod.name}
                          </div>
                          <div className="text-[0.6875rem] font-medium text-[#0052cb] dark:text-slate-200 leading-snug">
                            {maturity.offeringType}
                          </div>
                        </div>
                      </th>
                    )
                  })}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200/80 dark:divide-[#3A506B]/60 text-xs">
                {/* Row 1: Intended Users */}
                <tr>
                  <th
                    scope="row"
                    className="p-5 align-top font-semibold text-[#0A1628] dark:text-white bg-[#F8FAFC]/50 dark:bg-[#1C2541]/60 border-r border-slate-200/80 dark:border-[#3A506B]/85"
                  >
                    Intended Users
                  </th>
                  {visibleProducts.map((prod) => {
                    const dossier = getSaasProductDossier(prod.slug)
                    return (
                      <td
                        key={`${prod.slug}-users`}
                        className="p-5 align-top text-[#425466] dark:text-slate-300 leading-relaxed border-r last:border-r-0 border-slate-200/80 dark:border-[#3A506B]/85"
                      >
                        {dossier.intendedUsers}
                      </td>
                    )
                  })}
                </tr>

                {/* Row 2: Problem Solved */}
                <tr>
                  <th
                    scope="row"
                    className="p-5 align-top font-semibold text-[#0A1628] dark:text-white bg-[#F8FAFC]/50 dark:bg-[#1C2541]/60 border-r border-slate-200/80 dark:border-[#3A506B]/85"
                  >
                    Primary Problem Solved
                  </th>
                  {visibleProducts.map((prod) => {
                    const dossier = getSaasProductDossier(prod.slug)
                    return (
                      <td
                        key={`${prod.slug}-problem`}
                        className="p-5 align-top text-[#425466] dark:text-slate-300 leading-relaxed border-r last:border-r-0 border-slate-200/80 dark:border-[#3A506B]/85"
                      >
                        {dossier.problemSolved}
                      </td>
                    )
                  })}
                </tr>

                {/* Row 3: Core Capabilities */}
                <tr>
                  <th
                    scope="row"
                    className="p-5 align-top font-semibold text-[#0A1628] dark:text-white bg-[#F8FAFC]/50 dark:bg-[#1C2541]/60 border-r border-slate-200/80 dark:border-[#3A506B]/85"
                  >
                    Core Capabilities
                  </th>
                  {visibleProducts.map((prod) => {
                    const dossier = getSaasProductDossier(prod.slug)
                    return (
                      <td
                        key={`${prod.slug}-caps`}
                        className="p-5 align-top border-r last:border-r-0 border-slate-200/80 dark:border-[#3A506B]/85"
                      >
                        <ul className="space-y-2">
                          {dossier.keyComparisonPoints.map((pt) => (
                            <li key={pt} className="flex items-start gap-2 text-[#425466] dark:text-slate-300">
                              <CheckCircle2
                                className="size-3.5 text-[#0052cb] dark:text-slate-200 shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      </td>
                    )
                  })}
                </tr>

                {/* Row 4: Integrations (Native vs Custom) */}
                <tr>
                  <th
                    scope="row"
                    className="p-5 align-top font-semibold text-[#0A1628] dark:text-white bg-[#F8FAFC]/50 dark:bg-[#1C2541]/60 border-r border-slate-200/80 dark:border-[#3A506B]/85"
                  >
                    <div>Integrations</div>
                    <div className="text-[0.625rem] font-mono font-normal text-slate-500 dark:text-slate-300 mt-1">
                      Native vs. Custom Service
                    </div>
                  </th>
                  {visibleProducts.map((prod) => {
                    const dossier = getSaasProductDossier(prod.slug)
                    const nativeList = dossier.integrations.filter((i) => i.mode === 'Native')
                    const customList = dossier.integrations.filter((i) => i.mode === 'Custom Service')
                    return (
                      <td
                        key={`${prod.slug}-int`}
                        className="p-5 align-top space-y-3 border-r last:border-r-0 border-slate-200/80 dark:border-[#3A506B]/85"
                      >
                        <div>
                          <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-700/60 text-emerald-800 dark:text-emerald-300 font-mono text-[0.625rem] font-bold">
                            Native
                          </span>
                          <p className="mt-1 text-[#425466] dark:text-slate-300 leading-snug">
                            {nativeList.map((i) => i.name).join('; ')}
                          </p>
                        </div>
                        {customList.length > 0 ? (
                          <div>
                            <span className="inline-block px-2 py-0.5 rounded bg-slate-100 dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 text-slate-700 dark:text-slate-300 font-mono text-[0.625rem] font-bold">
                              Custom Service
                            </span>
                            <p className="mt-1 text-slate-600 dark:text-slate-300 leading-snug">
                              {customList.map((i) => i.name).join('; ')}
                            </p>
                          </div>
                        ) : null}
                      </td>
                    )
                  })}
                </tr>

                {/* Row 5: Deployment Options */}
                <tr>
                  <th
                    scope="row"
                    className="p-5 align-top font-semibold text-[#0A1628] dark:text-white bg-[#F8FAFC]/50 dark:bg-[#1C2541]/60 border-r border-slate-200/80 dark:border-[#3A506B]/85"
                  >
                    Deployment Options
                  </th>
                  {visibleProducts.map((prod) => {
                    const dossier = getSaasProductDossier(prod.slug)
                    return (
                      <td
                        key={`${prod.slug}-deploy`}
                        className="p-5 align-top border-r last:border-r-0 border-slate-200/80 dark:border-[#3A506B]/85"
                      >
                        <div className="space-y-1.5">
                          {dossier.deploymentOptions.map((opt) => (
                            <div key={opt} className="flex items-start gap-1.5 text-[#425466] dark:text-slate-300">
                              <Layers
                                className="size-3.5 text-slate-400 shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <span>{opt}</span>
                            </div>
                          ))}
                        </div>
                      </td>
                    )
                  })}
                </tr>

                {/* Row 6: Next Step CTAs */}
                <tr className="bg-[#F8FAFC]/70 dark:bg-[#1C2541]/70">
                  <th
                    scope="row"
                    className="p-5 align-middle font-semibold text-[#0A1628] dark:text-white border-r border-slate-200/80 dark:border-[#3A506B]/85"
                  >
                    Recommended Next Step
                  </th>
                  {visibleProducts.map((prod) => {
                    const maturity = getProductMaturity(prod.slug)
                    return (
                      <td
                        key={`${prod.slug}-cta`}
                        className="p-5 align-top border-r last:border-r-0 border-slate-200/80 dark:border-[#3A506B]/85"
                      >
                        <div className="flex flex-col gap-2">
                          <SmartLink
                            href={`/contact?intent=demo&product=${encodeURIComponent(prod.slug)}&service=${encodeURIComponent(prod.name)}`}
                            onClick={() =>
                              trackAnalyticsEvent('product_demo_cta_clicked', {
                                product_slug: prod.slug,
                                cta_location: 'saas_comparison_desktop',
                              })
                            }
                            className="group inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0052cb] hover:bg-[#003da8] text-white dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] dark:text-[#0B132B] font-semibold text-xs px-3.5 py-2.5 text-center transition-colors"
                          >
                            <span>{maturity.tailoredCta}</span>
                            <HoverArrow />
                          </SmartLink>
                          <SmartLink
                            href={`/saas/${prod.slug}`}
                            className="inline-flex items-center justify-center text-[0.6875rem] font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] py-1"
                          >
                            Read full product dossier &rarr;
                          </SmartLink>
                        </div>
                      </td>
                    )
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile / Tablet Responsive Comparison Cards (Zero Horizontal Page Overflow) */}
        <div className="lg:hidden grid grid-cols-1 md:grid-cols-2 gap-5">
          {visibleProducts.map((prod) => {
            const maturity = getProductMaturity(prod.slug)
            const dossier = getSaasProductDossier(prod.slug)
            const nativeList = dossier.integrations.filter((i) => i.mode === 'Native')
            const customList = dossier.integrations.filter((i) => i.mode === 'Custom Service')
            return (
              <article
                key={`mobile-cmp-${prod.slug}`}
                className="rounded-2xl bg-white dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 p-5 space-y-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bricolage text-lg font-bold text-[#0A1628] dark:text-white">{prod.name}</h3>
                    <div className="text-xs font-medium text-[#0052cb] dark:text-slate-200">{maturity.offeringType}</div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[0.625rem] font-mono font-bold shrink-0 ${maturity.badgeClasses}`}
                  >
                    <span className={`size-1.5 rounded-full ${maturity.dotClass}`} />
                    <span>{maturity.status}</span>
                  </span>
                </div>

                <div className="space-y-3 text-xs border-t border-slate-100 dark:border-[#3A506B]/65 pt-3">
                  <div>
                    <div className="font-mono text-[0.625rem] uppercase tracking-wider text-slate-500 dark:text-slate-300 font-bold">
                      Intended Users
                    </div>
                    <p className="text-[#425466] dark:text-slate-300 mt-0.5 leading-relaxed">{dossier.intendedUsers}</p>
                  </div>

                  <div>
                    <div className="font-mono text-[0.625rem] uppercase tracking-wider text-slate-500 dark:text-slate-300 font-bold">
                      Core Capabilities
                    </div>
                    <ul className="mt-1 space-y-1">
                      {dossier.keyComparisonPoints.map((pt) => (
                        <li key={pt} className="flex items-start gap-1.5 text-[#425466] dark:text-slate-300">
                          <CheckCircle2 className="size-3.5 text-[#0052cb] dark:text-slate-200 shrink-0 mt-0.5" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <div className="font-mono text-[0.625rem] uppercase tracking-wider text-slate-500 dark:text-slate-300 font-bold">
                      Integrations
                    </div>
                    <p className="text-[#425466] dark:text-slate-300 mt-0.5">
                      <strong className="text-emerald-700 dark:text-emerald-400">Native:</strong>{' '}
                      {nativeList.map((i) => i.name).join(', ')}
                    </p>
                    {customList.length > 0 ? (
                      <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                        <strong className="text-slate-800 dark:text-slate-200">Custom Service:</strong>{' '}
                        {customList.map((i) => i.name).join(', ')}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <div className="font-mono text-[0.625rem] uppercase tracking-wider text-slate-500 dark:text-slate-300 font-bold">
                      Deployment
                    </div>
                    <p className="text-[#425466] dark:text-slate-300 mt-0.5">{dossier.deploymentOptions.join(' • ')}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-[#3A506B]/65 flex flex-wrap items-center justify-between gap-2">
                  <SmartLink
                    href={`/contact?intent=demo&product=${encodeURIComponent(prod.slug)}&service=${encodeURIComponent(prod.name)}`}
                    onClick={() =>
                      trackAnalyticsEvent('product_demo_cta_clicked', {
                        product_slug: prod.slug,
                        cta_location: 'saas_comparison_mobile',
                      })
                    }
                    className="group inline-flex items-center gap-1.5 rounded-xl bg-[#0052cb] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B] font-semibold text-xs px-4 py-2.5"
                  >
                    <span>{maturity.tailoredCta}</span>
                    <HoverArrow />
                  </SmartLink>
                  <SmartLink
                    href={`/saas/${prod.slug}`}
                    className="text-xs font-semibold text-[#0052cb] dark:text-slate-200 hover:underline"
                  >
                    Full specs &rarr;
                  </SmartLink>
                </div>
              </article>
            )
          })}
        </div>

        {/* Honesty & Transparency Footer Bar */}
        <div className="rounded-2xl bg-white dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-2.5 text-xs text-[#425466] dark:text-slate-300">
            <ShieldCheck className="size-4 text-[#0052cb] dark:text-slate-200 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <strong className="text-[#0A1628] dark:text-white">Maturity transparency:</strong> Status badges
              reflect current commercial availability (<code className="font-mono">Available</code>,{' '}
              <code className="font-mono">Early Access</code>,{' '}
              <code className="font-mono">Pilot</code>,{' '}
              <code className="font-mono">Planned</code>). Native integrations are verified out of the
              box; custom integrations are scoped cleanly during discovery.
            </span>
          </div>
          <SmartLink
            href="/contact?intent=technical"
            className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-slate-200 shrink-0"
          >
            <span>Request technical architecture brief</span>
            <HoverArrow />
          </SmartLink>
        </div>
      </div>
    </section>
  )
}
