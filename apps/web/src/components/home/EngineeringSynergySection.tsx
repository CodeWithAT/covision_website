import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2 } from 'lucide-react'
import type { SynergyParsedData } from '../../lib/cms-section-adapters'
import { sanitizePublicClaimText } from '../../lib/credibility-governance'
import { HoverArrow } from '../ui/HoverArrow'
import { SafeMediaImage } from '../ui/SafeMediaImage'
import { SmartLink } from '../ui/SmartLink'

interface EngineeringSynergySectionProps {
  data: SynergyParsedData | null
  publicMediaBaseUrl: string
}

const DEFAULT_STAGES = [
  {
    layer: 'Strategy & Design',
    aiContribution:
      'Translate business goals into clear roadmaps, user journeys, and clean technical specifications.',
  },
  {
    layer: 'Agile Execution',
    aiContribution:
      'Bi-weekly sprint demos and AI-assisted prototyping turn priorities into working features quickly.',
  },
  {
    layer: 'DevOps & Safety Gates',
    aiContribution:
      'Automated verification checks and staged blue/green release pipelines keep updates dependable.',
  },
  {
    layer: 'AI-Assisted Scaling',
    aiContribution:
      'Built-in monitoring, workflow automation, and performance insights keep systems improving after launch.',
  },
]

export const EngineeringSynergySection: React.FC<EngineeringSynergySectionProps> = ({
  data,
  publicMediaBaseUrl,
}) => {
  const [selectedStageIdx, setSelectedStageIdx] = useState(0)

  if (!data) return null

  const stages = data.stages && data.stages.length > 0 ? data.stages : DEFAULT_STAGES
  const safeStageIdx = Math.min(selectedStageIdx, stages.length - 1)
  const activeStage = stages[safeStageIdx]

  return (
    <section
      id="engineering-synergy"
      className="section-y bg-paper relative border-t border-ink-line text-ink font-inter-tight"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl space-y-2.5">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-200">
              How we deliver
            </span>
            <h2 className="font-bricolage text-2xl sm:text-4xl font-semibold text-slate-900 dark:text-white tracking-[-0.025em]">
              From first idea to{' '}
              <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#7CD5C7]">
                ongoing improvement
              </span>
            </h2>
            <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed">
              Structured planning, agile execution and built-in automation, from the first workshop to long-term support.
            </p>
          </div>

          {data.ctaHref ? (
            <SmartLink
              href={data.ctaHref}
              className="group shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0A1628] dark:bg-[#7CD5C7] hover:bg-[#0052cb] dark:hover:bg-[#91DFD3] text-white dark:text-[#0B132B] text-xs sm:text-sm font-semibold transition-colors"
            >
              <span>{data.ctaLabel || 'Explore Living Technology'}</span>
              <HoverArrow />
            </SmartLink>
          ) : null}
        </div>

        {/* Interactive 2-Column Delivery Workbench */}
        <motion.div
          initial={false}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
        >
          <div className={`${data.image ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-4`}>
            {stages.length > 0 ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {stages.map((stage, idx) => {
                    const isActive = idx === selectedStageIdx
                    return (
                      <button
                        key={`${stage.layer}-${idx}`}
                        type="button"
                        onClick={() => setSelectedStageIdx(idx)}
                        className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-start ${
                          isActive
                            ? 'bg-[#0A1628] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B] border-[#0A1628] dark:border-[#7CD5C7] shadow-sm'
                            : 'bg-[#F8FAFC] dark:bg-[#1C2541] text-slate-800 dark:text-slate-200 border-slate-200/90 dark:border-[#3A506B]/85 hover:border-[#0052cb]/45 dark:hover:border-[#7CD5C7]/70 hover:bg-white dark:hover:bg-[#3A506B]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`font-mono text-[0.625rem] font-bold uppercase tracking-wider ${
                              isActive ? 'text-[#7CD5C7] dark:text-[#0B132B]' : 'text-[#0052cb] dark:text-[#7CD5C7]'
                            }`}
                          >
                            0{idx + 1}
                          </span>
                          <CheckCircle2
                            className={`size-3.5 ${isActive ? 'text-[#7CD5C7] dark:text-[#0B132B]' : 'text-slate-400 dark:text-slate-300'}`}
                            aria-hidden="true"
                          />
                        </div>
                        <div className="font-bricolage text-sm sm:text-base font-bold mt-1.5 leading-snug">
                          {sanitizePublicClaimText(stage.layer).replace(/^\d+\s*[•·-]\s*/, '')}
                        </div>
                      </button>
                    )
                  })}
                </div>

                {activeStage ? (
                  <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <span className="font-mono text-[0.6875rem] font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-200">
                        {sanitizePublicClaimText(activeStage.layer).replace(/^\d+\s*[•·-]\s*/, '')}
                      </span>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                        {sanitizePublicClaimText(activeStage.aiContribution)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 shrink-0">
                      <SmartLink
                        href="/case-studies"
                        className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A1628] dark:text-slate-200 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors"
                      >
                        <span>Case Outcomes</span>
                        <HoverArrow />
                      </SmartLink>
                      <SmartLink
                        href="/ai"
                        className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-slate-200 hover:underline"
                      >
                        <span>AI Workflows</span>
                        <HoverArrow />
                      </SmartLink>
                    </div>
                  </div>
                ) : null}
              </>
            ) : null}
          </div>

          {data.image ? (
            <div className="lg:col-span-5 hidden md:block">
              <div className="rounded-2xl overflow-hidden border border-slate-200/90 dark:border-[#3A506B] bg-[#0A1628] dark:bg-[#1C2541] shadow-sm aspect-[4/3]">
                <SafeMediaImage
                  media={data.image}
                  publicMediaBaseUrl={publicMediaBaseUrl}
                  fallbackAlt={data.heading}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          ) : null}
        </motion.div>
      </div>
    </section>
  )
}
