import React from 'react'
import type { LivingTechParsedData } from '../../lib/cms-section-adapters'
import { HoverArrow } from '../ui/HoverArrow'
import { SectionEyebrow } from '../ui/SectionEyebrow'
import { SmartLink } from '../ui/SmartLink'

interface LivingTechnologySectionProps {
  data?: LivingTechParsedData | null
  showLink?: boolean
}

/**
 * Brand philosophy band. Roadmap Section 5 keeps "Living Technology" as the philosophy,
 * supported by a short plain-language explanation lower on the page.
 */
export const LivingTechnologySection: React.FC<LivingTechnologySectionProps> = ({
  showLink = true,
}) => {
  return (
    <section
      id="living-tech"
      className="relative w-full bg-[#F8FAFC] text-[#0A1628] py-10 sm:py-12 border-t border-slate-200/80 font-inter-tight"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-16 lg:items-end">
        <div className="lg:col-span-8 space-y-4">
          <SectionEyebrow label="Our philosophy" tone="dark" />
          <h2 className="font-bricolage text-3xl sm:text-4xl lg:text-5xl font-semibold leading-[1.06] tracking-[-0.03em] text-slate-900">
            Technology that{' '}
            <span className="font-editorial italic font-normal text-[#0052cb]">adapts</span> as your business
            evolves.
          </h2>
          <p className="max-w-2xl text-base leading-relaxed text-slate-600">
            We call this approach Living Technology: dependable engineering, responsible AI and
            human-centred design, built to be maintained and improved over time.
          </p>
        </div>
        {showLink ? (
          <div className="lg:col-span-4 lg:justify-self-end">
            <SmartLink
              href="/living-tech"
              className="group inline-flex items-center gap-2 text-sm font-semibold text-[#0052cb]"
            >
              <span>How Living Technology works</span>
              <HoverArrow />
            </SmartLink>
          </div>
        ) : null}
      </div>
    </section>
  )
}
