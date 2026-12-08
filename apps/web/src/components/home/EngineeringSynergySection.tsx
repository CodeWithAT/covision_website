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
    layer: '01 • Strategy & Design',
    aiContribution: 'Translate business goals into clear roadmaps, user journeys, and clean technical specifications.',
  },
  {
    layer: '02 • Agile Execution',
    aiContribution: 'Bi-weekly sprint demos and AI-assisted prototyping turn priorities into working features quickly.',
  },
  {
    layer: '03 • DevOps & Safety Gates',
    aiContribution: 'Automated verification checks and staged blue/green release pipelines keep updates dependable.',
  },
  {
    layer: '04 • AI-Assisted Scaling',
    aiContribution: 'Built-in monitoring, workflow automation, and performance insights keep systems improving after launch.',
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
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="bg-white rounded-3xl p-6 sm:p-10 md:p-12 stripe-card space-y-8"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl space-y-3">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#0052cb]">
                How we deliver
              </span>
              <h2 className="font-bricolage text-2xl sm:text-4xl font-semibold text-slate-900 tracking-[-0.025em]">
                From first idea to{' '}
                <span className="font-editorial italic font-normal text-[#0052cb]">
                  ongoing improvement
                </span>
              </h2>
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                Structured planning, agile execution and built-in automation, from the first workshop to long-term support.
              </p>
            </div>

            {data.ctaHref ? (
              <SmartLink
                href={data.ctaHref}
                className="group shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-full bg-ink hover:bg-[#0052cb] text-white text-xs sm:text-sm font-semibold transition-colors"
              >
                <span>{data.ctaLabel || 'Explore Living Technology'}</span>
                <HoverArrow />
              </SmartLink>
            ) : null}
          </div>

          {/* Interactive 4-Stage Delivery Breakdown Strip */}
          {stages.length > 0 ? (
            <div className="space-y-4">
              <div
                className={`grid grid-cols-1 sm:grid-cols-2 gap-3 ${
                  stages.length >= 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
                }`}
              >
                {stages.map((stage, idx) => {
                  const isActive = idx === selectedStageIdx
                  return (
                    <button
                      key={`${stage.layer}-${idx}`}
                      type="button"
                      onClick={() => setSelectedStageIdx(idx)}
                      className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-start ${
                        isActive
                          ? 'bg-[#0A1628] text-white border-[#0A1628] shadow-md'
                          : 'bg-[#F8FAFC] text-slate-800 border-slate-200 hover:border-[#0052cb]/50 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-mono text-[10px] font-bold uppercase tracking-wider ${
                            isActive ? 'text-sky-300' : 'text-[#0052cb]'
                          }`}
                        >
                          Stage 0{idx + 1}
                        </span>
                        <CheckCircle2
                          className={`size-3.5 ${isActive ? 'text-sky-300' : 'text-slate-400'}`}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="font-bricolage text-sm font-bold mt-1.5 leading-snug">
                        {sanitizePublicClaimText(stage.layer)}
                      </div>
                    </button>
                  )
                })}
              </div>

              {activeStage ? (
                <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/90 px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0052cb]">
                        {sanitizePublicClaimText(activeStage.layer)}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {sanitizePublicClaimText(activeStage.aiContribution)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 shrink-0">
                    <SmartLink
                      href="/case-studies"
                      className="group inline-flex items-center gap-1.5 text-xs font-bold text-[#0A1628] hover:text-[#0052cb] transition-colors"
                    >
                      <span>Case Outcomes</span>
                      <HoverArrow />
                    </SmartLink>
                    <SmartLink
                      href="/ai"
                      className="group inline-flex items-center gap-1.5 text-xs font-bold text-[#0052cb] hover:underline"
                    >
                      <span>See AI Workflows</span>
                      <HoverArrow />
                    </SmartLink>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Dark Glassmorphic Architecture Diagram Container */}
          {data.image ? (
            <div className="hidden md:block relative rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-800/90 bg-[#070b14] p-1.5 sm:p-3 md:p-4 shadow-xl">
              <div className="w-full overflow-hidden rounded-xl sm:rounded-2xl">
                <SafeMediaImage
                  media={data.image}
                  publicMediaBaseUrl={publicMediaBaseUrl}
                  fallbackAlt={data.heading}
                  className="w-full h-auto object-cover transition-transform duration-500 hover:scale-[1.003]"
                />
              </div>
            </div>
          ) : null}
        </motion.div>
      </div>
    </section>
  )
}
