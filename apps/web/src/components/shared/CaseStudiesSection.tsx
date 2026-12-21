import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import { isPubliclyRenderable, type CaseStudyDto } from '@covision/shared'
import { extractPlainTextFromLexicalNode } from '../../lib/cms-section-adapters'
import {
  anonymizePendingCaseStudy,
  sanitizePublicClaimText,
} from '../../lib/credibility-governance'
import { LexicalRenderer } from '../LexicalRenderer'
import { HoverArrow } from '../ui/HoverArrow'
import { SafeMediaImage } from '../ui/SafeMediaImage'
import { SectionEyebrow } from '../ui/SectionEyebrow'
import { SmartLink } from '../ui/SmartLink'

interface CaseStudiesSectionProps {
  caseStudies: CaseStudyDto[]
  publicMediaBaseUrl: string
  sectionNumber?: string
}

export const CaseStudiesSection: React.FC<CaseStudiesSectionProps> = ({
  caseStudies,
  publicMediaBaseUrl,
  sectionNumber = '02',
}) => {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [architectureModalOpen, setArchitectureModalOpen] = useState(false)

  useEffect(() => {
    if (!architectureModalOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setArchitectureModalOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [architectureModalOpen])

  if (!caseStudies || caseStudies.length === 0) return null

  const activeStudy = caseStudies[currentIndex] || caseStudies[0]
  const safeActive = anonymizePendingCaseStudy(activeStudy)
  const clientName = safeActive.clientName
  const industryName = safeActive.industryLabel
  const outcomes = (activeStudy.outcomes || []).filter(
    (o): o is Exclude<typeof o, string | number> =>
      Boolean(o) && typeof o === 'object' && isPubliclyRenderable(o, { requireVerified: true }),
  )
  const services = (activeStudy.services || []).filter(
    (s): s is Exclude<typeof s, string | number> => Boolean(s) && typeof s === 'object',
  )
  const technologies = (activeStudy.technologies || []).filter(
    (t): t is Exclude<typeof t, string | number> => Boolean(t) && typeof t === 'object',
  )
  const challengeText = sanitizePublicClaimText(
    extractPlainTextFromLexicalNode(activeStudy.challenge?.root),
  )
  const architectureText = sanitizePublicClaimText(
    extractPlainTextFromLexicalNode(activeStudy.architecture?.root),
  )

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % caseStudies.length)
  }

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + caseStudies.length) % caseStudies.length)
  }

  return (
    <section
      id="case-studies"
      className="section-y bg-paper relative border-t border-ink-line text-ink font-inter-tight"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12">
          <div>
            <SectionEyebrow
              number={sectionNumber}
              label="Representative Project Outcomes"
              tone="dark"
              className="mb-4"
            />

            <h2 className="font-bricolage text-3xl sm:text-5xl lg:text-6xl font-medium text-ink tracking-tight leading-[1.02]">
              Representative Case Studies &amp; Scope.
            </h2>
            <p className="mt-4 text-base sm:text-lg text-neutral-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              Architecture transformations, digital product builds, and engineering delivery across retail, finance, and enterprise operations (anonymised pending written disclosure approval).
            </p>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="font-mono text-xs font-bold text-neutral-500 dark:text-slate-300">
              Story {String(currentIndex + 1).padStart(2, '0')} /{' '}
              {String(caseStudies.length).padStart(2, '0')}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous Case Study"
                className="size-9 rounded-full bg-white dark:bg-[#1C2541] border border-ink-line flex items-center justify-center text-ink hover:bg-neutral-100 dark:hover:bg-[#1C2541] hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 transition-colors cursor-pointer shadow-2xs"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next Case Study"
                className="size-9 rounded-full bg-white dark:bg-[#1C2541] border border-ink-line flex items-center justify-center text-ink hover:bg-neutral-100 dark:hover:bg-[#1C2541] hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 transition-colors cursor-pointer shadow-2xs"
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Client Tabs Selector */}
        <div className="mb-10 overflow-x-auto pb-2 scrollbar-none">
          <div className="inline-flex items-center gap-1.5 p-1.5 bg-white dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 rounded-2xl w-max shadow-2xs">
            {caseStudies.map((study, idx) => {
              const tabLabel = anonymizePendingCaseStudy(study).clientName
              const isSelected = currentIndex === idx
              return (
                <button
                  key={study.slug}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`relative px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'text-white font-bold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-ink'
                  }`}
                >
                  {isSelected ? (
                    <motion.span
                      layoutId="case-study-tab-pill"
                      className="absolute inset-0 rounded-xl bg-[#0052cb] dark:bg-[#7CD5C7] shadow-sm shadow-blue-600/25 dark:shadow-none"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  ) : null}
                  <span className="relative z-10">{tabLabel}</span>
                </button>
              )
            })}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeStudy.slug}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.35 }}
            className="bg-white dark:bg-[#1C2541] rounded-3xl stripe-card p-6 sm:p-10 lg:p-12"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              {/* Left Column: Visual & Metrics */}
              <div className="lg:col-span-5 space-y-6">
                {activeStudy.coverImage ? (
                  <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden shadow-sm bg-neutral-900 border border-ink-line">
                    <SafeMediaImage
                      media={activeStudy.coverImage}
                      publicMediaBaseUrl={publicMediaBaseUrl}
                      fallbackAlt={activeStudy.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : null}

                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-neutral-500 dark:text-slate-300">
                    <span>Architecture Outcome Profile</span>
                    <ShieldCheck className="size-3.5 text-[#0052cb] dark:text-slate-200" aria-hidden="true" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
                    {safeActive.metricValue ? (
                      <div className="p-4 rounded-xl bg-paper border border-ink-line flex flex-col justify-between">
                        <div className="text-xl sm:text-2xl font-black text-[#0052cb] dark:text-slate-200 font-mono tracking-tight">
                          {safeActive.metricValue}
                        </div>
                        {safeActive.metricLabel ? (
                          <div className="text-xs font-semibold text-neutral-700 dark:text-slate-300 mt-1">
                            {safeActive.metricLabel}
                          </div>
                        ) : null}
                      </div>
                    ) : null}

                    {outcomes.map((res, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl bg-paper border border-ink-line flex flex-col justify-between"
                      >
                        <div className="text-lg sm:text-xl font-black text-[#0052cb] dark:text-slate-200 font-mono tracking-tight">
                          {sanitizePublicClaimText(res.metricValue)}
                          {sanitizePublicClaimText(res.unitOrSuffix || '')}
                        </div>
                        <div className="text-xs font-semibold text-neutral-700 dark:text-slate-300 mt-1">
                          {sanitizePublicClaimText(res.label)}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-[0.6875rem] text-slate-500 dark:text-slate-300 leading-relaxed">
                    {safeActive.scopeDisclaimer}
                  </p>
                </div>
              </div>

              {/* Right Column: Problem, Architecture & Actions */}
              <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-[#3A506B]/45 text-[#0052cb] dark:text-slate-300 text-xs font-bold mb-3">
                    <span>{industryName}</span>
                  </div>

                  <h3 className="font-bricolage text-2xl sm:text-3xl lg:text-[2rem] font-bold text-ink leading-tight">
                    {safeActive.title}
                  </h3>

                  <p className="mt-3 text-sm sm:text-base text-[#425466] dark:text-slate-300 leading-relaxed">
                    {safeActive.summary}
                  </p>
                </div>

                <div className="space-y-3">
                  {challengeText ? (
                    <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-[#1C2541] border border-neutral-200/80 dark:border-[#3A506B]/85">
                      <div className="text-[0.6875rem] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 mb-1 flex items-center gap-1.5">
                        <span className="size-1.5 rounded-full bg-rose-500" />
                        <span>The Business Challenge</span>
                      </div>
                      <div className="text-xs sm:text-sm text-neutral-800 dark:text-slate-200 font-medium leading-relaxed">
                        {challengeText}
                      </div>
                    </div>
                  ) : null}

                  {architectureText ? (
                    <div className="p-4 rounded-2xl bg-blue-50/60 dark:bg-[#1C1C22] border border-blue-200/70 dark:border-[#3A506B]/85">
                      <div className="text-[0.6875rem] font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-300 mb-1 flex items-center gap-1.5">
                        <span className="size-1.5 rounded-full bg-[#0052cb] dark:bg-[#7CD5C7]" />
                        <span>How CoVision Solved It</span>
                      </div>
                      <div className="text-xs sm:text-sm text-neutral-800 dark:text-slate-200 font-medium leading-relaxed">
                        {architectureText}
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* EPAM Multidisciplinary Squad & Quality Profile */}
                <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="flex items-start gap-2.5">
                    <Users className="size-4 text-[#0052cb] dark:text-slate-200 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <div className="font-mono text-[0.625rem] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                        Delivery Pod Model
                      </div>
                      <div className="font-semibold text-ink mt-0.5">
                        Solutions Architect • Engineering Squad • QA Automation
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <div className="font-mono text-[0.625rem] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                        {services.length > 0 ? 'Engaged Practices' : 'EngX Verification'}
                      </div>
                      <div className="font-semibold text-ink mt-0.5 truncate">
                        {services.length > 0
                          ? services.map((s) => s.title).join(' · ')
                          : 'Automated Regression & Staged Blue/Green Cutover'}
                      </div>
                    </div>
                  </div>
                </div>

                {technologies.length > 0 ? (
                  <div>
                    <div className="text-xs font-mono uppercase tracking-wider text-neutral-400 mb-2">
                      Integrated Enterprise Stack
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {technologies.map((tech) => (
                        <span
                          key={tech.slug}
                          className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-paper text-neutral-800 dark:text-slate-200 border border-ink-line shadow-2xs"
                        >
                          {tech.name}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <SmartLink
                    href={`/case-studies/${activeStudy.slug}`}
                    className="group inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0052cb] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B] font-bold text-xs hover:bg-[#003da8] dark:hover:bg-[#91DFD3] transition-colors shadow-sm"
                  >
                    <span>Read Full Case Story</span>
                    <HoverArrow />
                  </SmartLink>

                  <button
                    type="button"
                    onClick={() => setArchitectureModalOpen(true)}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-paper text-ink font-bold text-xs border border-ink-line hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors cursor-pointer"
                  >
                    <Layers className="size-4 text-[#0052cb] dark:text-slate-200" aria-hidden="true" />
                    <span>View Solution Overview</span>
                  </button>

                  <SmartLink
                    href={`/contact?service=${encodeURIComponent(activeStudy.title)}`}
                    className="group inline-flex items-center gap-1.5 px-4 py-3 text-xs font-bold text-[#0052cb] dark:text-slate-200 hover:text-ink transition-colors"
                  >
                    <span>Build Something Similar</span>
                    <HoverArrow />
                  </SmartLink>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Architecture Modal */}
        <AnimatePresence>
          {architectureModalOpen ? (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="case-study-arch-title"
              onClick={() => setArchitectureModalOpen(false)}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white dark:bg-[#1C2541] rounded-3xl max-w-3xl w-full p-6 sm:p-8 border border-ink-line shadow-2xl relative max-h-[90vh] overflow-y-auto"
              >
                <div className="flex items-center justify-between pb-4 border-b border-ink-line">
                  <div>
                    <span className="text-xs font-mono uppercase text-[#0052cb] dark:text-slate-200 font-bold">
                      System Topology Blueprint
                    </span>
                    <h3 id="case-study-arch-title" className="font-bricolage text-xl font-bold text-ink">
                      {clientName} Production Topology
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setArchitectureModalOpen(false)}
                    aria-label="Close Architecture Modal"
                    className="size-8 rounded-full bg-neutral-100 dark:bg-[#1C2541] flex items-center justify-center text-neutral-500 dark:text-slate-300 hover:text-ink cursor-pointer"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="py-5 space-y-5 text-sm text-neutral-700 dark:text-slate-300 leading-relaxed">
                  {activeStudy.architecture ? (
                    <LexicalRenderer content={activeStudy.architecture} />
                  ) : (
                    <p>{activeStudy.summary}</p>
                  )}
                </div>

                <div className="pt-4 border-t border-ink-line flex items-center justify-between gap-4">
                  <SmartLink
                    href={`/case-studies/${activeStudy.slug}`}
                    className="text-xs font-bold text-[#0052cb] dark:text-slate-200 hover:underline"
                  >
                    Open Full Case Study Page &rarr;
                  </SmartLink>
                  <button
                    type="button"
                    onClick={() => setArchitectureModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-[#0A1628] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B] text-xs font-semibold hover:bg-[#0052cb] dark:hover:bg-[#91DFD3] transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </motion.div>
            </div>
          ) : null}
        </AnimatePresence>
      </div>
    </section>
  )
}
