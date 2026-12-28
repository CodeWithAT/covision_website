import React from 'react'
import type { LivingTechParsedData } from '../../lib/cms-section-adapters'
import { HoverArrow } from '../ui/HoverArrow'
import { SmartLink } from '../ui/SmartLink'

interface LivingTechnologySectionProps {
  data?: LivingTechParsedData | null
  showLink?: boolean
  variant?: 'dark' | 'light'
}

const DELIVERY_PILLARS = [
  {
    num: '01',
    title: 'Discovery & Design',
    detail: 'Clear scoping, architecture blueprints, and measurable milestones agreed before build begins.',
  },
  {
    num: '02',
    title: 'Senior Engineering',
    detail: 'Direct collaboration with architects and implementation leads through predictable sprint demos.',
  },
  {
    num: '03',
    title: 'Security & Ownership',
    detail: 'Mutual NDA by default, least-privilege controls, and client-owned IP with zero vendor lock-in.',
  },
  {
    num: '04',
    title: 'Ongoing Support',
    detail: 'Automated testing, controlled releases, and dependable post-launch maintenance.',
  },
] as const

export const LivingTechnologySection: React.FC<LivingTechnologySectionProps> = ({
  showLink = true,
  variant = 'dark',
}) => {
  const isDark = variant === 'dark'

  return (
    <section
      id="living-tech"
      className={`relative w-full section-y font-inter-tight ${
        isDark
          ? 'bg-[#0B132B] text-white'
          : 'bg-[#F8FAFC] dark:bg-[#1C2541] text-[#0A1628] dark:text-white border-y border-slate-200/80 dark:border-[#3A506B]/65'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <p
              className={`text-xs font-semibold uppercase tracking-[0.2em] ${
                isDark ? 'text-[#7CD5C7]' : 'text-[#0052cb] dark:text-[#7CD5C7]'
              }`}
            >
              How We Work
            </p>
            <h2
              className={`font-bricolage text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold leading-[1.1] tracking-[-0.025em] ${
                isDark ? 'text-white' : 'text-[#0A1628] dark:text-white'
              }`}
            >
              Technology that adapts as your business evolves.
            </h2>
            <p
              className={`text-base leading-relaxed ${
                isDark ? 'text-slate-300' : 'text-[#425466] dark:text-slate-300'
              }`}
            >
              Clear communication, thoughtful architecture, and reliable delivery—built to be supported and improved over time.
            </p>
          </div>

          {showLink ? (
            <SmartLink
              href="/living-tech"
              className={`group shrink-0 inline-flex items-center gap-2 text-sm font-semibold transition-colors ${
                isDark
                  ? 'text-[#7CD5C7] hover:text-white'
                  : 'text-[#0052cb] dark:text-[#7CD5C7] hover:underline'
              }`}
            >
              <span>Our Delivery Approach</span>
              <HoverArrow />
            </SmartLink>
          ) : null}
        </div>

        <div
          className={`mt-14 pt-10 border-t grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10 ${
            isDark ? 'border-white/10' : 'border-slate-200 dark:border-[#3A506B]/70'
          }`}
        >
          {DELIVERY_PILLARS.map((pillar) => (
            <div key={pillar.num} className="space-y-2.5">
              <span
                className={`block text-xs font-mono font-semibold tracking-wider ${
                  isDark ? 'text-[#7CD5C7]' : 'text-[#0052cb] dark:text-[#7CD5C7]'
                }`}
              >
                {pillar.num}
              </span>
              <h3
                className={`font-bricolage text-lg font-semibold ${
                  isDark ? 'text-white' : 'text-[#0A1628] dark:text-white'
                }`}
              >
                {pillar.title}
              </h3>
              <p
                className={`text-sm leading-relaxed ${
                  isDark ? 'text-slate-300' : 'text-[#425466] dark:text-slate-300'
                }`}
              >
                {pillar.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
