import React from 'react'
import { BarChart3, Cloud, ShoppingBag } from 'lucide-react'
import type { CaseStudyDto } from '@covision/shared'
import {
  anonymizePendingCaseStudy,
  filterPublicTechnologies,
} from '../../lib/credibility-governance'
import { getBalancedGridClass } from '../../lib/layout-grid'
import { HoverArrow } from '../ui/HoverArrow'
import { SafeMediaImage } from '../ui/SafeMediaImage'
import { SmartLink } from '../ui/SmartLink'

interface OurWorkSpotlightSectionProps {
  caseStudies: CaseStudyDto[]
  publicMediaBaseUrl: string
}

const CARD_ICONS = [ShoppingBag, BarChart3, Cloud]

export const OurWorkSpotlightSection: React.FC<OurWorkSpotlightSectionProps> = ({
  caseStudies,
  publicMediaBaseUrl,
}) => {
  if (!caseStudies || caseStudies.length === 0) return null

  return (
    <section
      id="our-work"
      className="section-y bg-[#F8FAFC] dark:bg-[#0E0E11] border-b border-slate-200/80 dark:border-white/10 font-inter-tight text-[#0A1628] dark:text-zinc-100"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Top Row: EPAM / Stripe Editorial Intro + CTA */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-blue-50 dark:bg-white/[0.06] border border-blue-100 dark:border-white/15 text-xs font-semibold text-[#0052cb] dark:text-zinc-200">
              Our Work • Selected Outcomes
            </span>

            <h2 className="font-bricolage text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-[-0.025em] text-[#0A1628] dark:text-white leading-[1.06]">
              Real solutions.{' '}
              <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#E5C07B]">
                Lasting impact.
              </span>
            </h2>

            <p className="text-sm sm:text-base text-[#425466] dark:text-zinc-300 leading-relaxed">
              Architecture transformations, AI workflows, and cloud ecosystems engineered for measurable business outcomes.{' '}
              <span className="text-slate-500 dark:text-zinc-400">
                (Client names anonymised under NDA.)
              </span>
            </p>
          </div>

          <SmartLink
            href="/case-studies"
            className="group shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0052cb] hover:bg-[#003da8] text-white text-xs sm:text-sm font-semibold shadow-2xs transition-colors"
          >
            <span>Explore All Case Studies</span>
            <HoverArrow />
          </SmartLink>
        </div>

        {/* Clean Crisp Architectural Case Study Cards */}
        <div
          className={`grid ${getBalancedGridClass(Math.min(caseStudies.length, 3), 3)} ${
            caseStudies.length === 1 ? 'max-w-2xl' : ''
          } gap-6 items-stretch`}
        >
          {caseStudies.slice(0, 3).map((cs, idx) => {
            const Icon = CARD_ICONS[idx % CARD_ICONS.length]
            const safeStudy = anonymizePendingCaseStudy(cs)
            const techNames = filterPublicTechnologies(cs.technologies)
              .filter(
                (t): t is Exclude<typeof t, string | number> =>
                  Boolean(t) && typeof t === 'object' && 'name' in t,
              )
              .slice(0, 2)
              .map((t) => t.name)

            return (
              <SmartLink
                key={cs.slug}
                href={`/case-studies/${cs.slug}`}
                className="group rounded-2xl bg-white dark:bg-[#111114] stripe-card overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[16/9] bg-[#0A1628] overflow-hidden border-b border-slate-200/80 dark:border-white/10">
                    {cs.coverImage ? (
                      <SafeMediaImage
                        media={cs.coverImage}
                        publicMediaBaseUrl={publicMediaBaseUrl}
                        fallbackAlt={safeStudy.title}
                        className="w-full h-full object-cover opacity-90 transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                      />
                    ) : null}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/75 via-transparent to-transparent" />
                    <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#09090B]/85 backdrop-blur-sm border border-white/15 px-2.5 py-1 text-[10px] font-mono font-semibold uppercase tracking-wider text-zinc-200">
                        <Icon className="size-3 text-zinc-300" aria-hidden="true" />
                        <span>{safeStudy.industryLabel}</span>
                      </span>
                    </div>
                  </div>

                  <div className="p-5 sm:p-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-zinc-200">
                        {safeStudy.clientName}
                      </span>
                      {safeStudy.metricValue ? (
                        <span className="rounded-md bg-blue-50 dark:bg-white/[0.06] border border-blue-100 dark:border-white/15 px-2 py-0.5 text-[11px] font-semibold text-[#0052cb] dark:text-zinc-300">
                          {safeStudy.metricValue}
                        </span>
                      ) : null}
                    </div>

                    <h3 className="font-bricolage text-[17px] sm:text-lg font-bold leading-snug text-[#0A1628] dark:text-zinc-100 line-clamp-3 group-hover:text-[#0052cb] dark:group-hover:text-[#E5C07B] transition-colors">
                      {safeStudy.title}
                    </h3>

                    {techNames.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {techNames.map((techName) => (
                          <span
                            key={techName}
                            className="px-2 py-0.5 rounded-md bg-[#F8FAFC] dark:bg-[#18181C] border border-slate-200/80 dark:border-white/15 text-[11px] font-medium text-slate-600 dark:text-zinc-300"
                          >
                            {techName}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="px-5 sm:px-6 py-3.5 border-t border-dashed border-slate-200 dark:border-white/15 flex items-center justify-between text-xs font-semibold text-[#0052cb] dark:text-zinc-200">
                  <span>Read Case Story</span>
                  <HoverArrow />
                </div>
              </SmartLink>
            )
          })}
        </div>
      </div>
    </section>
  )
}
