import React from 'react'
import type { LivingTechParsedData } from '../../lib/cms-section-adapters'
import { HoverArrow } from '../ui/HoverArrow'
import { SectionEyebrow } from '../ui/SectionEyebrow'
import { SmartLink } from '../ui/SmartLink'

interface LivingTechnologySectionProps {
  data?: LivingTechParsedData | null
  showLink?: boolean
  variant?: 'dark' | 'light'
}

/**
 * Brand philosophy band. Uses high-contrast dark theme between light homepage sections,
 * and switches cleanly to light surface when placed directly below a dark inner-page hero.
 */
export const LivingTechnologySection: React.FC<LivingTechnologySectionProps> = ({
  showLink = true,
  variant = 'dark',
}) => {
  const isDark = variant === 'dark'

  return (
    <section
      id="living-tech"
      className={`relative w-full py-14 sm:py-16 font-inter-tight overflow-hidden ${
        isDark
          ? 'bg-gradient-to-br from-[#060E1B] via-[#0A1628] to-[#0D2552] text-white border-y border-white/10'
          : 'bg-[#F8FAFC] dark:bg-[#0B1526] text-[#0A1628] dark:text-white border-y border-slate-200/80 dark:border-white/15'
      }`}
    >
      {isDark ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 right-0 h-80 w-80 rounded-full bg-[#0052cb]/25 blur-3xl"
        />
      ) : null}
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12 lg:items-center">
        <div className="lg:col-span-8 space-y-4">
          <SectionEyebrow label="Living Technology" tone={isDark ? 'light' : 'dark'} />
          <h2
            className={`font-bricolage text-3xl sm:text-4xl lg:text-5xl font-semibold leading-[1.06] tracking-[-0.03em] ${
              isDark ? 'text-white' : 'text-slate-900 dark:text-white'
            }`}
          >
            Technology that{' '}
            <span
              className={`font-editorial italic font-normal ${
                isDark ? 'text-sky-300' : 'text-[#0052cb] dark:text-sky-400'
              }`}
            >
              adapts
            </span>{' '}
            as your business evolves.
          </h2>
          <p
            className={`max-w-2xl text-base leading-relaxed ${
              isDark ? 'text-slate-300' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            We call this approach Living Technology: dependable engineering, responsible AI and
            human-centred design, built to be maintained and improved over time.
          </p>
        </div>
        {showLink ? (
          <div className="lg:col-span-4 lg:justify-self-end">
            <SmartLink
              href="/living-tech"
              className={`group inline-flex items-center gap-2.5 px-6 py-3 rounded-full text-sm font-semibold transition-colors ${
                isDark
                  ? 'bg-white hover:bg-sky-50 text-[#0A1628] shadow-lg'
                  : 'bg-[#0052cb] hover:bg-[#003da8] text-white'
              }`}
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
