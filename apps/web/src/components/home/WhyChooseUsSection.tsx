import React from 'react'
import { Gauge, Globe2, Handshake, Layers, ShieldCheck, Sparkles } from 'lucide-react'
import type { WhyChooseUsParsedData } from '../../lib/cms-section-adapters'
import { sanitizePublicClaimText } from '../../lib/credibility-governance'
import { CtaPill } from '../ui/CtaPill'
import { SectionEyebrow } from '../ui/SectionEyebrow'

interface WhyChooseUsSectionProps {
  data: WhyChooseUsParsedData | null
  sectionNumber?: string
}

const VALUE_ICONS = [Sparkles, Layers, Gauge, ShieldCheck, Globe2, Handshake]

export const WhyChooseUsSection: React.FC<WhyChooseUsSectionProps> = ({
  data,
  sectionNumber = '04',
}) => {
  const items = data?.items || []
  if (items.length === 0) return null

  return (
    <section
      id="why-choose-us"
      className="scroll-mt-24 relative w-full bg-paper text-[#0A1628] dark:text-slate-100 border-t border-slate-200/80 dark:border-[#3A506B]/65 section-y font-inter-tight"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
        {/* Left Sticky Headline Column */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
          <SectionEyebrow number={sectionNumber} label="Why CoVision" tone="dark" />

          <h2 className="font-bricolage text-3xl sm:text-4xl lg:text-5xl font-semibold leading-[1.05] tracking-[-0.03em] text-[#0A1628] dark:text-white">
            Clear communication. Thoughtful architecture.{' '}
            <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#7CD5C7]">
              Reliable delivery.
            </span>
          </h2>

          <p className="text-base text-[#425466] dark:text-slate-300 leading-relaxed">
            We work with your team to define the problem, agree measurable outcomes and build
            solutions that can be supported and improved over time.
          </p>

          <div className="pt-2">
            <CtaPill href="/contact?intent=project" variant="dark">
              Discuss your project
            </CtaPill>
          </div>
        </div>

        {/* Right Calm Structured Grid */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
          {items.map((prop, idx) => {
            const Icon = VALUE_ICONS[idx % VALUE_ICONS.length]
            return (
              <article
                key={`${prop.title}-${idx}`}
                className="h-full rounded-2xl bg-white dark:bg-[#1C2541] p-6 stripe-card flex flex-col gap-4"
              >
                <div className="grid size-11 place-items-center rounded-xl bg-blue-50 dark:bg-[#3A506B]/45 border border-blue-100 dark:border-[#3A506B]/85 text-[#0052cb] dark:text-slate-200">
                  <Icon className="size-5" aria-hidden="true" />
                </div>

                <div className="space-y-2 flex-1">
                  <h3 className="font-bricolage text-lg sm:text-xl font-bold tracking-[-0.02em] text-[#0A1628] dark:text-slate-100 leading-snug">
                    {sanitizePublicClaimText(prop.title)}
                  </h3>
                  {prop.description ? (
                    <p className="text-xs sm:text-sm leading-relaxed text-[#425466] dark:text-slate-300">
                      {sanitizePublicClaimText(prop.description)}
                    </p>
                  ) : null}
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
