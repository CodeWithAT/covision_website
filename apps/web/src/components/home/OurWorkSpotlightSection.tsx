import React from 'react'
import { BarChart3, Cloud, ShoppingBag } from 'lucide-react'
import type { CaseStudyDto } from '@covision/shared'
import { anonymizePendingCaseStudy } from '../../lib/credibility-governance'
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
      className="section-y bg-[#F8FAFC] border-b border-slate-200/80 font-inter-tight text-[#0A1628]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Story Header (EPAM + Stripe Style) */}
          <div className="lg:col-span-4 space-y-4">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-xs font-semibold text-[#0052cb]">
              Our Work • Digital Impact
            </span>

            <h2 className="font-bricolage text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#0A1628] leading-[1.08]">
              Real solutions.{' '}
              <span className="font-editorial italic font-normal text-[#0052cb]">
                Lasting impact.
              </span>
            </h2>

            <p className="text-sm sm:text-base text-[#425466] leading-relaxed">
              From AI-powered platforms to scalable cloud ecosystems, we engineer practical business outcomes for enterprise leaders.
            </p>
            <p className="text-[11px] font-mono text-slate-500">
              Representative delivery profiles — client names anonymised under NDA.
            </p>

            <div className="pt-2">
              <SmartLink
                href="/case-studies"
                className="group inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#0052cb] hover:bg-[#003da8] text-white text-xs sm:text-sm font-semibold shadow-sm shadow-blue-600/20 transition-all"
              >
                <span>Explore Case Studies</span>
                <HoverArrow />
              </SmartLink>
            </div>
          </div>

          {/* Right 3 Visual Case Study Cards */}
          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
            {caseStudies.slice(0, 3).map((cs, idx) => {
              const Icon = CARD_ICONS[idx % CARD_ICONS.length]
              const safeStudy = anonymizePendingCaseStudy(cs)
              const techNames = (cs.technologies || [])
                .filter((t): t is { id: string | number; name: string; slug: string; category: 'frontend' | 'backend' | 'cloud' | 'ai_data' | 'database' | 'devops' } => typeof t === 'object' && t !== null && 'name' in t)
                .slice(0, 2)
                .map((t) => t.name)

              return (
                <SmartLink
                  key={cs.slug}
                  href={`/case-studies/${cs.slug}`}
                  className="group relative rounded-2xl overflow-hidden bg-[#0A1628] stripe-card-dark min-h-[400px] flex flex-col justify-between"
                >
                  {cs.coverImage ? (
                    <div className="absolute inset-0">
                      <SafeMediaImage
                        media={cs.coverImage}
                        publicMediaBaseUrl={publicMediaBaseUrl}
                        fallbackAlt={safeStudy.title}
                        className="w-full h-full object-cover opacity-75 group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                  ) : null}

                  <div className="absolute inset-0 bg-gradient-to-t from-[#060E1B] via-[#0A1628]/85 to-[#0A1628]/35" />

                  {/* Top Icon & Architecture Scope Bar */}
                  <div className="relative z-10 p-5 sm:p-6 pb-0 flex items-start justify-between gap-2 text-white">
                    <div className="inline-flex items-center justify-center size-9 rounded-xl bg-white/15 backdrop-blur-md border border-white/20 text-sky-300 shrink-0">
                      <Icon className="size-4" aria-hidden="true" />
                    </div>

                    {safeStudy.metricValue ? (
                      <div className="shrink-0 text-right bg-[#0052cb]/90 backdrop-blur-md border border-sky-400/30 rounded-xl px-3 py-1.5 shadow-sm">
                        <div className="font-bricolage text-sm sm:text-base font-extrabold text-white leading-none">
                          {safeStudy.metricValue}
                        </div>
                        {safeStudy.metricLabel ? (
                          <div className="text-[10px] font-medium text-sky-100 leading-tight mt-0.5 max-w-[150px] line-clamp-2">
                            {safeStudy.metricLabel}
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  {/* Bottom Client Story & Enabling Stack */}
                  <div className="relative z-10 p-5 sm:p-6 pt-4 space-y-2.5 text-white">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-sky-300">
                        {safeStudy.clientName}
                      </span>
                      <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-sky-100 bg-white/10 px-2 py-0.5 rounded-full">
                        {safeStudy.industryLabel}
                      </span>
                    </div>
                    <h3 className="font-bricolage text-[17px] font-bold leading-snug line-clamp-4 group-hover:text-sky-300 transition-colors">
                      {safeStudy.title}
                    </h3>
                    {techNames.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {techNames.map((techName) => (
                          <span
                            key={techName}
                            className="px-2 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-medium text-slate-200"
                          >
                            {techName}
                          </span>
                        ))}
                      </div>
                    ) : null}
                    <div className="pt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 group-hover:text-white transition-colors">
                      <span>Read Case Story</span>
                      <HoverArrow />
                    </div>
                  </div>
                </SmartLink>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
