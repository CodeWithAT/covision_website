import React from 'react'
import type { CaseStudyDto } from '@covision/shared'
import { anonymizePendingCaseStudy } from '../../lib/credibility-governance'
import { getBalancedGridClass } from '../../lib/layout-grid'
import { HoverArrow } from '../ui/HoverArrow'
import { SafeMediaImage } from '../ui/SafeMediaImage'
import { SmartLink } from '../ui/SmartLink'

interface OurWorkSpotlightSectionProps {
  caseStudies: CaseStudyDto[]
  publicMediaBaseUrl: string
}

export const OurWorkSpotlightSection: React.FC<OurWorkSpotlightSectionProps> = ({
  caseStudies,
  publicMediaBaseUrl,
}) => {
  if (!caseStudies || caseStudies.length === 0) return null

  return (
    <section
      id="our-work"
      className="section-y bg-paper text-[#0A1628] dark:text-slate-100 font-inter-tight"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 lg:mb-14">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0052cb] dark:text-[#7CD5C7]">
              Selected Work
            </p>
            <h2 className="font-bricolage text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-[-0.025em] text-[#0A1628] dark:text-white leading-[1.1]">
              Real solutions. Lasting impact.
            </h2>
            <p className="text-base text-[#425466] dark:text-slate-300 leading-relaxed">
              Representative architecture transformations, AI workflows, and cloud engagements.
            </p>
          </div>

          <SmartLink
            href="/case-studies"
            className="group shrink-0 inline-flex items-center gap-2 text-sm font-semibold text-[#0052cb] dark:text-[#7CD5C7] hover:underline"
          >
            <span>All Case Studies</span>
            <HoverArrow />
          </SmartLink>
        </div>

        <div
          className={`grid ${getBalancedGridClass(Math.min(caseStudies.length, 3), 3)} ${
            caseStudies.length === 1 ? 'max-w-2xl' : ''
          } gap-x-8 gap-y-12`}
        >
          {caseStudies.slice(0, 3).map((cs) => {
            const safeStudy = anonymizePendingCaseStudy(cs)
            return (
              <SmartLink
                key={cs.slug}
                href={`/case-studies/${cs.slug}`}
                className="group flex flex-col"
              >
                <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-[#0B132B]">
                  {cs.coverImage ? (
                    <SafeMediaImage
                      media={cs.coverImage}
                      publicMediaBaseUrl={publicMediaBaseUrl}
                      fallbackAlt={safeStudy.title}
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  ) : null}
                </div>

                <p className="mt-4 text-xs font-medium uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                  {safeStudy.industryLabel}
                </p>
                <h3 className="mt-2 font-bricolage text-lg sm:text-xl font-semibold leading-snug text-[#0A1628] dark:text-white group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors line-clamp-2">
                  {safeStudy.title}
                </h3>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#0052cb] dark:text-[#7CD5C7]">
                  <span>Read case study</span>
                  <HoverArrow />
                </span>
              </SmartLink>
            )
          })}
        </div>
      </div>
    </section>
  )
}
