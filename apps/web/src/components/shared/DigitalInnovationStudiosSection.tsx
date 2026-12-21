import React, { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bot,
  CheckCircle2,
  Cloud,
  Cpu,
  Database,
  Eye,
  GitBranch,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Workflow,
} from 'lucide-react'
import { HoverArrow } from '../ui/HoverArrow'
import { SectionEyebrow } from '../ui/SectionEyebrow'
import { SmartLink } from '../ui/SmartLink'

export type InnovationExplorerMode = 'studios' | 'pods' | 'manifesto'

interface DigitalInnovationStudiosSectionProps {
  sectionNumber?: string
  defaultMode?: InnovationExplorerMode
  contextLabel?: string
}

interface StudioProfile {
  id: string
  code: string
  name: string
  focusBadge: string
  headline: string
  challenge: string
  aiApproach: string
  capabilities: string[]
  outcomeHighlight: string
  href: string
  ctaLabel: string
  icon: typeof Cpu
}

const INNOVATION_STUDIOS: StudioProfile[] = [
  {
    id: 'ai-automation',
    code: 'Studio 01',
    name: 'AI & Automation Studio',
    focusBadge: 'Workflow & Agentic Intelligence',
    headline: 'Turn everyday business bottlenecks into fast, guided digital workflows.',
    challenge:
      'Teams waste hundreds of hours manually sorting documents, copying CRM/ERP records, and routing routine support requests.',
    aiApproach:
      'We connect private company assistants with your existing business software so documents, approvals, and insights flow automatically under team supervision.',
    capabilities: [
      'Private company knowledge assistants synced with permissions',
      'Intelligent document reading, validation & ERP/CRM routing',
      'Multi-step automated approvals with human sign-off',
    ],
    outcomeHighlight: 'Faster turnaround across operations while keeping your business data strictly private.',
    href: '/ai',
    ctaLabel: 'Explore AI & Automation Practice',
    icon: Bot,
  },
  {
    id: 'commerce-products',
    code: 'Studio 02',
    name: 'Digital Products & Commerce Studio',
    focusBadge: 'SaaS Platforms & Experience Design',
    headline: 'Launch customer-ready apps and SaaS platforms built around real users.',
    challenge:
      'Generic off-the-shelf tools force awkward workarounds and slow down customer experiences across web and mobile.',
    aiApproach:
      'Combining CoVision Lattice design systems with AI-assisted discovery, smart recommendations, and clean full-stack product engineering.',
    capabilities: [
      'Custom web portals, mobile apps & scalable SaaS platforms',
      'Behavior-backed UX/UI design with fast navigation journeys',
      'Smart search, personalized merchandising & checkout speed',
    ],
    outcomeHighlight: 'Built for smooth everyday adoption, clear brand ownership, and effortless growth.',
    href: '/saas',
    ctaLabel: 'Explore SaaS & Product Suite',
    icon: Sparkles,
  },
  {
    id: 'cloud-modernization',
    code: 'Studio 03',
    name: 'Cloud Core & Modernization Studio',
    focusBadge: 'Legacy Upgrade & Multi-Cloud',
    headline: 'Upgrade aging systems into resilient, flexible cloud foundations.',
    challenge:
      'Older software makes every new feature slow, expensive, and risky to release across growing global teams.',
    aiApproach:
      'Using structured architecture blueprints and AI-assisted code mapping, we break complex legacy systems into clean, portable cloud services with zero lock-in.',
    capabilities: [
      'Safe step-by-step migration across AWS, Azure & Google Cloud',
      'Staged low-disruption release pipelines & automated health checks',
      'Built-in security controls and portable infrastructure scripts',
    ],
    outcomeHighlight: 'Modern systems that stay dependable during peak demand and stay under your full control.',
    href: '/services/cloud-infrastructure',
    ctaLabel: 'Explore Cloud Modernization',
    icon: Cloud,
  },
  {
    id: 'data-intelligence',
    code: 'Studio 04',
    name: 'Data & Predictive Intelligence Studio',
    focusBadge: 'Real-Time Analytics & Foresight',
    headline: 'See what is happening now — and anticipate what your market needs next.',
    challenge:
      'Scattered spreadsheets and delayed weekly reports leave leaders guessing instead of acting on real signals.',
    aiApproach:
      'We unify sales, finance, and product data into clean executive dashboards paired with predictive demand, retention, and revenue forecasting.',
    capabilities: [
      'Unified reporting across commerce, CRM, finance & operations',
      'AI-powered demand forecasting and early risk alerts',
      'Clear executive scorecards built for non-technical leaders',
    ],
    outcomeHighlight: 'Real-time clarity that turns operational data into confident everyday decisions.',
    href: '/services/data-analytics',
    ctaLabel: 'Explore Data & Analytics',
    icon: Database,
  },
]

const POD_STAGES = [
  {
    step: '01',
    title: 'Clear Scope & Data Boundaries',
    detail: 'Senior leaders define business outcomes, security rules, and strict data privacy limits before any build starts.',
    icon: Lock,
  },
  {
    step: '02',
    title: 'AI-Assisted Parallel Build',
    detail: 'Specialized engineers pair structured AI acceleration with clean code standards to draft interfaces, APIs, and tests faster.',
    icon: Workflow,
  },
  {
    step: '03',
    title: 'Human Expert Quality Gates',
    detail: 'Every piece of software and automated output goes through senior engineer review, security validation, and stakeholder checks.',
    icon: UserCheck,
  },
  {
    step: '04',
    title: 'Measured Launch & Handover',
    detail: 'We ship cleanly to your environment with full documentation, transparent training, and client code ownership as agreed in contract.',
    icon: CheckCircle2,
  },
]

const POD_CATALOG = [
  {
    badge: 'Pod 01',
    title: 'Digital Product Launch Pod',
    summary: 'Move from idea to live MVP, SaaS module, or customer portal in focused bi-weekly sprints.',
  },
  {
    badge: 'Pod 02',
    title: 'Legacy Re-Platforming Pod',
    summary: 'Modernize aging business software into clean modules without interrupting daily operations.',
  },
  {
    badge: 'Pod 03',
    title: 'Enterprise AI Assistant Pod',
    summary: 'Connect approved company documents, CRM, and workflows to private guided assistants.',
  },
  {
    badge: 'Pod 04',
    title: 'Data & Decision Intelligence Pod',
    summary: 'Consolidate scattered spreadsheets into live executive reporting and demand forecasting.',
  },
]

const AI_MANIFESTO_PILLARS = [
  {
    code: '01',
    title: 'Your Data Stays Under Your Control',
    description:
      'Client documents, customer records, and internal codebases are designed to remain private — kept out of public model training by default.',
    icon: Lock,
  },
  {
    code: '02',
    title: 'Freedom Across Leading AI Models',
    description:
      'We architect model-independent solutions so your organization can switch or combine models smoothly as capabilities and costs evolve.',
    icon: GitBranch,
  },
  {
    code: '03',
    title: 'Human Oversight on Critical Actions',
    description:
      'Smart assistants prepare, summarize, and route work — while trained team members retain clear approval over financial or customer decisions.',
    icon: ShieldCheck,
  },
  {
    code: '04',
    title: 'Transparent, Traceable Outcomes',
    description:
      'Every automated workflow records clear activity logs so leadership and compliance teams can inspect sources, timing, and results anytime.',
    icon: Eye,
  },
]

export const DigitalInnovationStudiosSection: React.FC<DigitalInnovationStudiosSectionProps> = ({
  sectionNumber = '02',
  defaultMode = 'studios',
  contextLabel = 'AI-First Digital Innovation',
}) => {
  const [mode, setMode] = useState<InnovationExplorerMode>(defaultMode)
  const [selectedStudioId, setSelectedStudioId] = useState<string>(INNOVATION_STUDIOS[0].id)

  const activeStudio =
    INNOVATION_STUDIOS.find((s) => s.id === selectedStudioId) || INNOVATION_STUDIOS[0]
  const StudioIcon = activeStudio.icon

  return (
    <section
      id="digital-innovation-studios"
      className="section-y bg-[#F8FAFC] dark:bg-[#0B132B] border-y border-slate-200/80 dark:border-[#3A506B]/85 font-inter-tight text-[#0A1628] dark:text-slate-100"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Top Interactive Mode Header (Globant Studio + Enterprise AI Presentation) */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-3xl space-y-4">
            <SectionEyebrow number={sectionNumber} label={contextLabel} tone="dark" />
            <h2 className="font-bricolage text-3xl sm:text-5xl font-semibold tracking-[-0.03em] leading-[1.04] text-[#0A1628] dark:text-white">
              Digital Innovation Built Around{' '}
              <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#7CD5C7]">
                Studios, Pods &amp; Trust.
              </span>
            </h2>
            <p className="text-base sm:text-lg text-[#425466] dark:text-slate-300 leading-relaxed max-w-2xl">
              Rather than disconnected tools or slow handoffs, we combine focused capability studios, AI-accelerated engineering pods, and strict business governance in one clear operating model.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="CoVision Digital Innovation Views"
            className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-white dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 shadow-xs shrink-0"
          >
            {(
              [
                ['studios', 'Innovation Studios'],
                ['pods', 'Delivery Pods'],
                ['manifesto', 'Responsible AI'],
              ] as const
            ).map(([tabId, tabLabel]) => {
              const isSelected = mode === tabId
              return (
                <button
                  key={tabId}
                  role="tab"
                  aria-selected={isSelected}
                  type="button"
                  onClick={() => setMode(tabId)}
                  className={`relative px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? 'text-white dark:text-[#0B132B]'
                      : 'text-[#425466] dark:text-slate-300 hover:text-[#0A1628] dark:hover:text-[#7CD5C7]'
                  }`}
                >
                  {isSelected ? (
                    <motion.span
                      layoutId="innovation-mode-pill"
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-0 rounded-xl bg-[#0052cb] dark:bg-[#7CD5C7] shadow-sm"
                    />
                  ) : null}
                  <span className="relative z-10">{tabLabel}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Interactive Mode Panels */}
        <AnimatePresence mode="wait">
          {mode === 'studios' ? (
            <motion.div
              key="mode-studios"
              initial={{ opacity: 0.94, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.12 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch"
            >
              {/* Left Specialized Studio Tabs */}
              <div className="lg:col-span-5 flex flex-col gap-3">
                {INNOVATION_STUDIOS.map((studio) => {
                  const Icon = studio.icon
                  const isActive = studio.id === activeStudio.id
                  return (
                    <button
                      key={studio.id}
                      type="button"
                      onClick={() => setSelectedStudioId(studio.id)}
                      className={`text-left p-5 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-1 items-center gap-4 ${
                        isActive
                          ? 'bg-white dark:bg-[#1C2541] border-[#0052cb] dark:border-[#7CD5C7]/55 shadow-md ring-1 ring-[#0052cb]/20 dark:ring-[#7CD5C7]/30'
                          : 'bg-white/75 dark:bg-[#1C2541] border-slate-200/90 dark:border-[#3A506B]/85 hover:bg-white dark:hover:bg-[#1C2541]/80 hover:border-slate-300 dark:hover:border-[#7CD5C7]/60'
                      }`}
                    >
                      <div
                        className={`size-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                          isActive
                            ? 'bg-[#0052cb] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B]'
                            : 'bg-blue-50 dark:bg-[#3A506B]/45 text-[#0052cb] dark:text-slate-200 border border-blue-100 dark:border-[#3A506B]/85'
                        }`}
                      >
                        <Icon className="size-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[0.625rem] font-bold uppercase tracking-widest text-[#0052cb] dark:text-slate-200">
                            {studio.code}
                          </span>
                          <span className="text-[0.6875rem] font-medium text-slate-500 dark:text-slate-300 truncate">
                            {studio.focusBadge}
                          </span>
                        </div>
                        <div className="font-bricolage text-base sm:text-lg font-bold text-[#0A1628] dark:text-white mt-1">
                          {studio.name}
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>

              {/* Right Active Studio Spotlight Panel (Dark Navy Stripe Sticky Panel) */}
              <div className="lg:col-span-7 lg:sticky lg:top-24 self-start rounded-3xl bg-[#1C2541] border border-white/10 text-white p-7 sm:p-10 stripe-card-dark flex flex-col justify-between relative overflow-hidden">
                <div className="relative z-10 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[0.6875rem] font-mono uppercase tracking-wider text-zinc-300">
                      <StudioIcon className="size-3.5" aria-hidden="true" />
                      <span>{activeStudio.focusBadge}</span>
                    </span>
                    <span className="font-mono text-xs text-slate-400">
                      {activeStudio.code} / 04
                    </span>
                  </div>

                  <h3 className="font-bricolage text-2xl sm:text-3xl font-bold leading-tight text-white">
                    {activeStudio.headline}
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div className="rounded-2xl bg-white/[0.05] border border-white/10 p-4 space-y-1.5">
                      <div className="font-mono text-[0.625rem] uppercase tracking-wider text-zinc-300 font-bold">
                        Business Challenge
                      </div>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        {activeStudio.challenge}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-white/[0.08] border border-white/15 p-4 space-y-1.5">
                      <div className="font-mono text-[0.625rem] uppercase tracking-wider text-emerald-300 font-bold">
                        AI + Engineering Solution
                      </div>
                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                        {activeStudio.aiApproach}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <div className="font-mono text-[0.6875rem] uppercase tracking-wider text-slate-400">
                      What This Studio Delivers
                    </div>
                    <div className="space-y-2">
                      {activeStudio.capabilities.map((cap) => (
                        <div key={cap} className="flex items-start gap-2.5 text-sm text-slate-100">
                          <CheckCircle2
                            className="size-4 text-zinc-300 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{cap}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="relative z-10 mt-8 pt-6 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="font-editorial italic text-sm text-[#7CD5C7] max-w-md">
                    {activeStudio.outcomeHighlight}
                  </p>
                  <SmartLink
                    href={activeStudio.href}
                    className="group shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-[#0A1628] hover:bg-zinc-200 text-xs font-bold transition-colors"
                  >
                    <span>{activeStudio.ctaLabel}</span>
                    <HoverArrow />
                  </SmartLink>
                </div>
              </div>
            </motion.div>
          ) : null}

          {mode === 'pods' ? (
            <motion.div
              key="mode-pods"
              initial={{ opacity: 0.94, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.12 }}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                {POD_STAGES.map((stage) => {
                  const Icon = stage.icon
                  return (
                    <div
                      key={stage.step}
                      className="rounded-2xl bg-white dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 p-6 shadow-xs flex flex-col justify-between space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <div className="size-10 rounded-xl bg-blue-50 dark:bg-[#3A506B]/45 border border-blue-100 dark:border-[#3A506B]/85 text-[#0052cb] dark:text-slate-200 flex items-center justify-center">
                          <Icon className="size-5" aria-hidden="true" />
                        </div>
                        <span className="font-mono text-xs font-bold text-[#0052cb] dark:text-slate-200">
                          Stage {stage.step}
                        </span>
                      </div>
                      <div className="space-y-2">
                        <h3 className="font-bricolage text-lg font-bold text-[#0A1628] dark:text-white">
                          {stage.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {stage.detail}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="rounded-3xl bg-[#1C2541] border border-white/10 text-white p-6 sm:p-8 border border-white/10 shadow-xl">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                  <div>
                    <div className="font-mono text-[0.6875rem] uppercase tracking-[0.18em] text-zinc-300">
                      Outcome-Focused Squads
                    </div>
                    <h3 className="font-bricolage text-xl sm:text-2xl font-bold mt-1">
                      Ready-to-Deploy Innovation Pods
                    </h3>
                  </div>
                  <SmartLink
                    href="/contact?service=Dedicated+Innovation+Pod"
                    className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0052cb] dark:bg-[#7CD5C7] hover:bg-[#0066ff] dark:hover:bg-[#91DFD3] text-white dark:text-[#0B132B] text-xs font-semibold transition-colors shrink-0"
                  >
                    <span>Scope a Dedicated Pod</span>
                    <HoverArrow />
                  </SmartLink>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {POD_CATALOG.map((pod) => (
                    <div
                      key={pod.badge}
                      className="rounded-2xl bg-white/[0.06] border border-white/10 p-4 space-y-1.5"
                    >
                      <span className="font-mono text-[0.625rem] font-bold uppercase tracking-wider text-zinc-300">
                        {pod.badge}
                      </span>
                      <div className="font-bricolage text-sm font-bold text-white">
                        {pod.title}
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{pod.summary}</p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          ) : null}

          {mode === 'manifesto' ? (
            <motion.div
              key="mode-manifesto"
              initial={{ opacity: 0.94, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.12 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              {AI_MANIFESTO_PILLARS.map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.code}
                    className="rounded-2xl bg-white dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 p-6 sm:p-7 shadow-xs flex items-start gap-4"
                  >
                    <div className="size-11 rounded-xl bg-blue-50 dark:bg-[#3A506B]/45 border border-blue-100 dark:border-[#3A506B]/85 text-[#0052cb] dark:text-slate-200 flex items-center justify-center shrink-0">
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="font-mono text-[0.6875rem] font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-200">
                        Commitment {item.code}
                      </div>
                      <h3 className="font-bricolage text-lg sm:text-xl font-bold text-[#0A1628] dark:text-white">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                )
              })}
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Unified Cross-Site Innovation Anchor Ribbon */}
        <div className="rounded-2xl bg-white dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-blue-50 dark:bg-[#3A506B]/45 text-[#0052cb] dark:text-slate-200 flex items-center justify-center shrink-0">
              <Layers className="size-4" aria-hidden="true" />
            </div>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-medium">
              Every engagement combines <strong className="text-[#0A1628] dark:text-white">business clarity</strong>,{' '}
              <strong className="text-[#0A1628] dark:text-white">AI-assisted speed</strong>, and{' '}
              <strong className="text-[#0A1628] dark:text-white">senior engineering accountability</strong>.
            </p>
          </div>
          <SmartLink
            href="/living-tech"
            className="group inline-flex items-center gap-1.5 text-xs font-bold text-[#0052cb] dark:text-slate-200 hover:underline shrink-0"
          >
            <span>Explore Living Technology Hub</span>
            <HoverArrow />
          </SmartLink>
        </div>
      </div>
    </section>
  )
}
