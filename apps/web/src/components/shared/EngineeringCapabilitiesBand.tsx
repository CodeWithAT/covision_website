import React, { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckCircle2,
  CloudCog,
  Cpu,
  Layers,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import type { ServiceDto, TechnologyDto } from '@covision/shared'
import { filterPublicTechnologies } from '../../lib/credibility-governance'
import { HoverArrow } from '../ui/HoverArrow'
import { SectionEyebrow } from '../ui/SectionEyebrow'
import { SmartLink } from '../ui/SmartLink'

interface EngineeringCapabilitiesBandProps {
  services?: ServiceDto[]
  technologies?: TechnologyDto[]
  sectionNumber?: string
  contextLabel?: string
}

interface EngXPillar {
  id: string
  code: string
  title: string
  tagline: string
  businessRiskSolved: string
  engineeringPractice: string
  podComposition: string[]
  qualityGates: string[]
  techCategories: TechnologyDto['category'][]
  preferredServiceSlug: string
  fallbackHref: string
  icon: typeof Cpu
}

const ENGX_PILLARS: EngXPillar[] = [
  {
    id: 'platform-engineering',
    code: 'ENGX 01',
    title: 'Platform & Product Engineering',
    tagline: 'Architecture-first systems built for enterprise scale and speed.',
    businessRiskSolved:
      'Prevent fragile monolith bottlenecks, slow feature velocity, and brittle third-party integrations as transaction volume grows.',
    engineeringPractice:
      'Modular domain boundaries, API-first contracts, clean database indexing, and distributed observability engineered into every pull request.',
    podComposition: [
      'Solutions Architect',
      'Principal Backend Engineer',
      'Frontend Systems Lead',
      'Product Delivery Lead',
    ],
    qualityGates: [
      'API Contract & Schema Validation',
      'P99 Latency & Memory Profiling',
      'Zero-Trust Authentication Audit',
    ],
    techCategories: ['backend', 'frontend'],
    preferredServiceSlug: 'software-engineering',
    fallbackHref: '/services',
    icon: Layers,
  },
  {
    id: 'continuous-quality',
    code: 'ENGX 02',
    title: 'Continuous Quality & Test Automation',
    tagline: 'Shift-left verification gates built directly into delivery pipelines.',
    businessRiskSolved:
      'Eliminate manual QA release bottlenecks, regressions in production workflows, and costly post-deployment rollbacks.',
    engineeringPractice:
      'Automated browser and API regression suites, cross-viewport layout verification, and repeatable staging validation before every production rollout.',
    podComposition: [
      'QA Automation Architect',
      'SDET Engineer',
      'Performance Test Lead',
      'Release Manager',
    ],
    qualityGates: [
      'End-to-End Automated Test Suites',
      'Multi-Viewport UI Verification',
      'Automated Staging Smoke Gates',
    ],
    techCategories: ['devops', 'frontend'],
    preferredServiceSlug: 'application-development',
    fallbackHref: '/services',
    icon: ShieldCheck,
  },
  {
    id: 'cloud-modernization',
    code: 'ENGX 03',
    title: 'Cloud Modernization & Resilient Core',
    tagline: 'Staged migrations from legacy stacks to cloud-native operations.',
    businessRiskSolved:
      'Retire costly legacy infrastructure and single-point outages without interrupting live customer transactions or compliance continuity.',
    engineeringPractice:
      'Incremental strangler-fig modernization, containerized deployment parity, automated backup recovery, and FinOps resource governance.',
    podComposition: [
      'Cloud Infrastructure Lead',
      'DevOps Platform Engineer',
      'Database Reliability Lead',
      'Security Compliance Specialist',
    ],
    qualityGates: [
      'Staged Blue/Green Cutover',
      'Automated Disaster Recovery Checks',
      'Cloud Telemetry & Cost Controls',
    ],
    techCategories: ['cloud', 'database', 'devops'],
    preferredServiceSlug: 'cloud-and-infrastructure',
    fallbackHref: '/services',
    icon: CloudCog,
  },
  {
    id: 'ai-accelerated-sdlc',
    code: 'ENGX 04',
    title: 'AI-Accelerated Delivery & MLOps',
    tagline: 'Human-led multidisciplinary engineering augmented across the SDLC.',
    businessRiskSolved:
      'Shorten concept-to-production cycles while maintaining full code explainability, data privacy, and deterministic business safeguards.',
    engineeringPractice:
      'AI-assisted technical discovery and test synthesis combined with audited RAG pipelines, human-in-the-loop review gates, and live drift monitoring.',
    podComposition: [
      'AI Delivery Architect',
      'Data & MLOps Engineer',
      'Full-Stack Pod Lead',
      'Governance & Safety Reviewer',
    ],
    qualityGates: [
      'Evaluation Dataset Accuracy Bench',
      'PII & Guardrail Policy Verification',
      'Human-in-the-Loop Override Paths',
    ],
    techCategories: ['ai_data', 'backend'],
    preferredServiceSlug: 'ai-ml-integration',
    fallbackHref: '/ai',
    icon: Sparkles,
  },
]

export const EngineeringCapabilitiesBand: React.FC<EngineeringCapabilitiesBandProps> = ({
  services = [],
  technologies = [],
  sectionNumber = '03',
  contextLabel = 'Engineering Excellence & Delivery Rigor',
}) => {
  const [activeId, setActiveId] = useState<string>(ENGX_PILLARS[0].id)

  const activePillar = useMemo(
    () => ENGX_PILLARS.find((pillar) => pillar.id === activeId) ?? ENGX_PILLARS[0],
    [activeId],
  )

  const matchedService = useMemo(() => {
    if (!services || services.length === 0) return null
    return (
      services.find((svc) => svc.slug === activePillar.preferredServiceSlug) ??
      services.find((svc) => svc.slug.includes(activePillar.preferredServiceSlug.split('-')[0])) ??
      services[0]
    )
  }, [services, activePillar])

  const relevantTechnologies = useMemo(() => {
    if (!technologies || technologies.length === 0) return []
    const preferredOrder = [
      'typescript',
      'react',
      'nextjs',
      'next-js',
      'node',
      'python',
      'fastapi',
      'postgresql',
      'postgres',
      'docker',
      'kubernetes',
      'aws',
      'terraform',
      'playwright',
      'graphql',
      'redis',
      'pytorch',
      'langchain',
      'go',
    ]
    const scoreTech = (slug: string): number => {
      const normalized = slug.toLowerCase()
      const idx = preferredOrder.findIndex((token) => normalized.includes(token))
      return idx === -1 ? 999 : idx
    }
    const isCreativeDesignTool = (slug: string): boolean =>
      /(adobe|figma|sketch|photoshop|illustrator|after-effects|premiere|xd|canva|invision)/i.test(
        slug,
      )
    const visibleTechs = filterPublicTechnologies(technologies)
    const matched = visibleTechs.filter(
      (tech) =>
        activePillar.techCategories.includes(tech.category) && !isCreativeDesignTool(tech.slug),
    )
    const pool = matched.length > 0 ? matched : visibleTechs
    return [...pool].sort((a, b) => scoreTech(a.slug) - scoreTech(b.slug)).slice(0, 6)
  }, [technologies, activePillar])

  const serviceHref = matchedService ? `/services/${matchedService.slug}` : activePillar.fallbackHref
  const ActiveIcon = activePillar.icon

  return (
    <section
      id="engineering-capabilities"
      className="py-20 md:py-24 bg-[#F8FAFC] dark:bg-[#0B132B] border-t border-slate-200/80 dark:border-[#3A506B]/85 stripe-guide-bg text-[#0A1628] dark:text-slate-100 font-inter-tight"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl space-y-3">
            <SectionEyebrow number={sectionNumber} label={contextLabel} tone="dark" />
            <h2 className="font-bricolage text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#0A1628] dark:text-white leading-[1.08]">
              Engineering disciplines behind every{' '}
              <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#7CD5C7]">
                measurable transformation.
              </span>
            </h2>
            <p className="text-sm sm:text-base text-[#425466] dark:text-slate-300 leading-relaxed">
              Every customer project pairs transparent business communication with repeatable
              engineering standards—dedicated cross-functional pods, automated quality gates, and
              production telemetry from Sprint 01 to scale.
            </p>
          </div>

          <SmartLink
            href="/case-studies"
            className="group shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 text-xs sm:text-sm font-semibold text-[#0A1628] dark:text-white shadow-xs transition-all"
          >
            <span>See Proven Client Outcomes</span>
            <HoverArrow />
          </SmartLink>
        </div>

        {/* Interactive Split Dossier */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left Pillar Selector Column */}
          <div className="lg:col-span-5 space-y-3">
            {ENGX_PILLARS.map((pillar) => {
              const Icon = pillar.icon
              const isSelected = pillar.id === activePillar.id
              return (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() => setActiveId(pillar.id)}
                  className={`relative w-full text-left rounded-2xl p-5 transition-all cursor-pointer border ${
                    isSelected
                      ? 'bg-white dark:bg-[#1C2541] border-[#0052cb] dark:border-[#7CD5C7]/55 shadow-[0_18px_38px_-14px_rgba(0,82,203,0.16)] dark:shadow-[0_18px_38px_-14px_rgba(4,9,24,0.68)]'
                      : 'bg-white/85 dark:bg-[#1C2541] border-slate-200/90 dark:border-[#3A506B]/85 hover:bg-white dark:hover:bg-[#1C2541]/80 hover:border-slate-300 dark:hover:border-[#7CD5C7]/60'
                  }`}
                >
                  {isSelected ? (
                    <motion.span
                      layoutId="engx-pillar-active-rail"
                      className="absolute left-0 top-4 bottom-4 w-1 rounded-r-full bg-[#0052cb] dark:bg-[#7CD5C7]"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  ) : null}

                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex items-center justify-center size-9 rounded-xl border shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-[#0052cb] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B] border-[#0052cb] dark:border-[#7CD5C7]'
                            : 'bg-blue-50/70 dark:bg-[#3A506B]/45 text-[#0052cb] dark:text-slate-200 border-blue-100 dark:border-[#3A506B]/85'
                        }`}
                      >
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <div>
                        <div className="font-mono text-[0.625rem] font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-200">
                          {pillar.code}
                        </div>
                        <h3 className="font-bricolage text-base sm:text-lg font-bold text-[#0A1628] dark:text-white leading-snug">
                          {pillar.title}
                        </h3>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-[#425466] dark:text-slate-300 mt-2.5 leading-relaxed">
                    {pillar.tagline}
                  </p>
                </button>
              )
            })}
          </div>

          {/* Right Sticky Engineering & Squad Blueprint Card */}
          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <AnimatePresence mode="wait">
              <motion.div
                key={activePillar.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-3xl bg-[#1C2541] border border-white/10 text-white p-7 sm:p-9 stripe-card-dark space-y-7 relative overflow-hidden"
              >
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center justify-center size-10 rounded-xl bg-white/[0.06] border border-white/15 text-[#7CD5C7]">
                      <ActiveIcon className="size-5" aria-hidden="true" />
                    </span>
                    <div>
                      <span className="text-[0.625rem] font-mono font-bold uppercase tracking-widest text-zinc-300">
                        {activePillar.code} • Delivery Blueprint
                      </span>
                      <h3 className="font-bricolage text-xl sm:text-2xl font-bold text-white">
                        {activePillar.title}
                      </h3>
                    </div>
                  </div>

                  {matchedService ? (
                    <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[0.6875rem] font-semibold text-zinc-300">
                      Practice: {matchedService.title}
                    </span>
                  ) : null}
                </div>

                {/* Risk Solved vs Engineering Approach */}
                <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-6 md:divide-x md:divide-dashed md:divide-white/15">
                  <div className="space-y-2 md:pr-4">
                    <div className="text-[0.6875rem] font-mono font-bold uppercase tracking-wider text-zinc-300">
                      Business Risk Eliminated
                    </div>
                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                      {activePillar.businessRiskSolved}
                    </p>
                  </div>
                  <div className="space-y-2 md:pl-4">
                    <div className="text-[0.6875rem] font-mono font-bold uppercase tracking-wider text-emerald-300">
                      CoVision EngX Standard
                    </div>
                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                      {activePillar.engineeringPractice}
                    </p>
                  </div>
                </div>

                {/* Squad Composition + Quality Gates */}
                <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-white/10">
                  <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-2.5">
                    <div className="flex items-center gap-2 text-[0.6875rem] font-mono font-bold uppercase tracking-wider text-zinc-300">
                      <Users className="size-3.5" aria-hidden="true" />
                      <span>Multidisciplinary Squad</span>
                    </div>
                    <ul className="space-y-1.5">
                      {activePillar.podComposition.map((role) => (
                        <li key={role} className="text-xs text-slate-200 flex items-center gap-2">
                          <span className="size-1.5 rounded-full bg-[#7CD5C7] shrink-0" />
                          <span>{role}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-2.5">
                    <div className="flex items-center gap-2 text-[0.6875rem] font-mono font-bold uppercase tracking-wider text-emerald-300">
                      <CheckCircle2 className="size-3.5" aria-hidden="true" />
                      <span>Automated Quality Gates</span>
                    </div>
                    <ul className="space-y-1.5">
                      {activePillar.qualityGates.map((gate) => (
                        <li key={gate} className="text-xs text-slate-200 flex items-center gap-2">
                          <span className="size-1.5 rounded-full bg-emerald-400 shrink-0" />
                          <span>{gate}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Live CMS Technologies */}
                {relevantTechnologies.length > 0 ? (
                  <div className="relative z-10 space-y-2">
                    <div className="text-[0.625rem] font-mono font-bold uppercase tracking-wider text-slate-400">
                      Core Production Stack ({relevantTechnologies.length} Verified Technologies)
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {relevantTechnologies.map((tech) => (
                        <span
                          key={tech.slug}
                          className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-zinc-300"
                        >
                          {tech.name}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                {/* Footer Actions */}
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10">
                  <SmartLink
                    href={serviceHref}
                    className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0052cb] dark:bg-[#7CD5C7] hover:bg-[#0066FF] dark:hover:bg-[#91DFD3] text-white dark:text-[#0B132B] text-xs sm:text-sm font-semibold transition-all"
                  >
                    <span>
                      {matchedService ? `Explore ${matchedService.title}` : 'Explore Practice Area'}
                    </span>
                    <HoverArrow />
                  </SmartLink>

                  <SmartLink
                    href={`/contact?service=${encodeURIComponent(activePillar.title)}`}
                    className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#7CD5C7] hover:text-white transition-colors"
                  >
                    <span>Book Architecture Review</span>
                    <HoverArrow />
                  </SmartLink>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}
