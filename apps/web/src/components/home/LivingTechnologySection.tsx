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
      className="relative w-full bg-gradient-to-br from-[#060E1B] via-[#0A1628] to-[#0D2552] text-white py-14 sm:py-16 border-y border-white/10 font-inter-tight overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-0 h-80 w-80 rounded-full bg-[#0052cb]/25 blur-3xl"
      />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12 lg:items-center">
        <div className="lg:col-span-8 space-y-4">
          <SectionEyebrow label="Living Technology" tone="light" />
          <h2 className="font-bricolage text-3xl sm:text-4xl lg:text-5xl font-semibold leading-[1.06] tracking-[-0.03em] text-white">
            Technology that{' '}
            <span className="font-editorial italic font-normal text-sky-300">adapts</span> as your business
            evolves.
          </h2>
          <p className="max-w-2xl text-base leading-relaxed text-slate-300">
            We call this approach Living Technology: dependable engineering, responsible AI and
            human-centred design, built to be maintained and improved over time.
          </p>
        </div>
        {showLink ? (
          <div className="lg:col-span-4 lg:justify-self-end">
            <SmartLink
              href="/living-tech"
              className="group inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-white hover:bg-sky-50 text-[#0A1628] text-sm font-semibold shadow-lg transition-colors"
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
