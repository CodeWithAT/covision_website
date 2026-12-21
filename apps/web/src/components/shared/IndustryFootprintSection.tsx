import React, { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import type { IndustryDto } from '@covision/shared'
import { isPubliclyRenderable } from '@covision/shared'
import { sanitizePublicClaimText } from '../../lib/credibility-governance'
import { HoverArrow } from '../ui/HoverArrow'
import { SectionEyebrow } from '../ui/SectionEyebrow'
import { SmartLink } from '../ui/SmartLink'

interface IndustryFootprintSectionProps {
  industries: IndustryDto[]
  sectionNumber?: string
}

export const IndustryFootprintSection: React.FC<IndustryFootprintSectionProps> = ({
  industries,
  sectionNumber = '02',
}) => {
  const [activeTab, setActiveTab] = useState<number>(0)
  const [openMobileAccordion, setOpenMobileAccordion] = useState<number | null>(0)

  if (!industries || industries.length === 0) return null

  const active = industries[Math.min(activeTab, industries.length - 1)]
  const activeNumber = `0${Math.min(activeTab, industries.length - 1) + 1}`
  const showActiveMetrics =
    isPubliclyRenderable(active, { requireVerified: true }) &&
    Array.isArray(active.metrics) &&
    active.metrics.length > 0

  return (
    <section id="industries" className="relative w-full scroll-mt-4 bg-[#0A1628] dark:bg-[#0B132B] border-t border-transparent dark:border-[#3A506B]/85 text-white font-inter-tight">
      <div className="relative overflow-x-clip">
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 section-y">
          <SectionEyebrow number={sectionNumber} label="Industry Architecture" tone="light" />

          <div className="relative mt-6 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <h2 className="max-w-3xl font-bricolage text-3xl sm:text-4xl lg:text-5xl font-semibold leading-[1.04] tracking-[-0.03em] text-white">
              Enterprise software built for your{' '}
              <span className="font-editorial italic font-normal text-[#7CD5C7]">industry.</span>
            </h2>
            <p className="max-w-md font-inter-tight text-sm sm:text-base leading-relaxed text-white/75">
              Every sector operates under distinct compliance, performance, and customer expectations. We design dependable, purpose-built platforms aligned with how your industry moves.
            </p>
          </div>

          {/* Desktop Split Two-Column Showcase */}
          <div className="hidden md:grid w-full mt-12 grid-cols-12 gap-10 border-t border-white/15 pt-8">
            <div className="col-span-5 flex flex-col">
              {industries.map((ind, idx) => {
                const isSelected = activeTab === idx
                return (
                  <button
                    key={ind.slug}
                    type="button"
                    onClick={() => setActiveTab(idx)}
                    className="group relative flex items-baseline gap-5 border-b border-white/10 py-5 text-start cursor-pointer transition-colors"
                  >
                    {isSelected ? (
                      <motion.span
                        layoutId="industry-active-pill"
                        className="absolute inset-y-0 -left-4 right-0 rounded-2xl bg-white/[0.07]"
                        transition={{ duration: 0.25 }}
                      />
                    ) : null}
                    <span
                      className={`relative font-inter-tight text-xs tabular-nums transition-colors duration-300 ${
                        isSelected ? 'text-[#7CD5C7] font-bold' : 'text-zinc-400 group-hover:text-white'
                      }`}
                    >
                      0{idx + 1}
                    </span>
                    <span
                      className={`relative font-bricolage text-xl lg:text-2xl font-medium tracking-tight transition-all duration-300 ease-premium ${
                        isSelected
                          ? 'translate-x-2 text-white font-semibold'
                          : 'text-slate-200 group-hover:text-white'
                      }`}
                    >
                      {ind.title}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="relative col-span-7 min-h-[460px] pt-4 lg:sticky lg:top-24 self-start font-inter-tight">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active.slug}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.22 }}
                  className="space-y-6"
                >
                  <div>
                    <span className="text-xs font-mono uppercase tracking-widest text-zinc-300">
                      Industry Blueprint {activeNumber}
                    </span>
                    <h3 className="mt-2 font-bricolage text-3xl lg:text-4xl font-medium tracking-[-0.02em] text-white">
                      {sanitizePublicClaimText(active.subtitle || active.title)}
                    </h3>
                  </div>

                  <div className="text-base leading-relaxed text-white/70 whitespace-pre-line lg:columns-2 lg:gap-10">
                    {sanitizePublicClaimText(active.overview)}
                  </div>

                  {active.specs && active.specs.length > 0 ? (
                    <div className="border-t border-white/10 pt-6">
                      <div className="text-xs uppercase tracking-wider text-slate-300 mb-3 font-semibold">
                        Core Technical Specifications
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {active.specs.map((spec, sIdx) => (
                          <div key={`${spec.label}-${sIdx}`} className="flex items-center gap-2.5 text-xs text-white/80">
                            <span className="size-1.5 rounded-full bg-[#0052cb] dark:bg-[#7CD5C7] shrink-0" />
                            <span>{sanitizePublicClaimText(spec.label)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {showActiveMetrics ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 pt-4 border-t border-white/10">
                      {active.metrics!.map((m, mIdx) => (
                        <div key={`${m.label}-${mIdx}`} className="rounded-xl bg-white/[0.05] p-3 border border-white/10">
                          <div className="font-bricolage text-xl font-bold text-[#7CD5C7]">
                            {sanitizePublicClaimText(m.value)}
                          </div>
                          <div className="text-[0.6875rem] text-slate-300 mt-0.5">
                            {sanitizePublicClaimText(m.label)}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  <div className="pt-2">
                    <SmartLink
                      href={`/contact?service=${encodeURIComponent(`${active.title} Architecture Consultation`)}`}
                      className="group inline-flex items-center gap-3 px-6 py-3 rounded-full bg-white text-[#0A1628] text-xs font-semibold hover:bg-[#0052cb] hover:text-white dark:bg-[#7CD5C7] dark:text-[#0B132B] dark:hover:bg-[#91DFD3] transition-all"
                    >
                      <span>Consult {active.title.split(' ')[0]} Specialist</span>
                      <HoverArrow />
                    </SmartLink>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Mobile Accordion */}
          <div className="md:hidden w-full mt-14 border-t border-white/15">
            {industries.map((ind, idx) => {
              const isOpen = openMobileAccordion === idx
              return (
                <div key={ind.slug} className="border-b border-white/15">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenMobileAccordion(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between py-5 text-left font-bricolage text-lg font-medium text-white cursor-pointer"
                  >
                    <span className="flex items-baseline gap-3">
                      <span className="font-inter-tight text-xs tabular-nums text-zinc-300">
                        0{idx + 1}
                      </span>
                      <span>{ind.title}</span>
                    </span>
                    <ChevronDown
                      className={`size-4 text-white/60 transition-transform duration-300 ${
                        isOpen ? 'rotate-180 text-white' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {isOpen ? (
                    <div className="pb-6 font-inter-tight space-y-4 text-sm text-white/70">
                      {ind.subtitle ? (
                        <p className="font-bricolage text-base font-semibold text-white">
                          {sanitizePublicClaimText(ind.subtitle)}
                        </p>
                      ) : null}
                      <p className="leading-relaxed whitespace-pre-line text-xs">
                        {sanitizePublicClaimText(ind.overview)}
                      </p>
                      {ind.specs && ind.specs.length > 0 ? (
                        <div className="space-y-1.5 pt-2">
                          {ind.specs.map((s, sIdx) => (
                            <div key={`${s.label}-${sIdx}`} className="flex items-center gap-2 text-xs text-white/80">
                              <span className="size-1 rounded-full bg-[#0052cb] dark:bg-[#7CD5C7] shrink-0" />
                              <span>{sanitizePublicClaimText(s.label)}</span>
                            </div>
                          ))}
                        </div>
                      ) : null}
                      <SmartLink
                        href={`/contact?service=${encodeURIComponent(`${ind.title} Architecture`)}`}
                        className="mt-3 block w-full py-2.5 rounded-xl bg-white text-[#0A1628] text-xs font-semibold text-center"
                      >
                        Request Industry Scope
                      </SmartLink>
                    </div>
                  ) : null}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
