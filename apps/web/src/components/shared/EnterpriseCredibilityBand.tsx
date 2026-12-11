import React, { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckCircle2,
  Cpu,
  Globe2,
  Lock,
  Quote,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react'
import type { StatisticDto } from '@covision/shared'
import { HoverArrow } from '../ui/HoverArrow'
import { SectionEyebrow } from '../ui/SectionEyebrow'
import { sanitizePublicClaimText } from '../../lib/credibility-governance'
import { SmartLink } from '../ui/SmartLink'

interface EnterpriseCredibilityBandProps {
  verifiedStats?: StatisticDto[]
  sectionNumber?: string
}

interface ValuePillar {
  id: string
  number: string
  category: string
  headline: string
  summary: string
  quote: string
  quoteAttribution: string
  outcomes: string[]
  icon: typeof TrendingUp
}

const VALUE_PILLARS: ValuePillar[] = [
  {
    id: 'digital-core',
    number: '01',
    category: 'Digital Core Modernization',
    headline: 'Turn legacy constraints into an agile digital foundation.',
    summary:
      'We re-architect mission-critical business systems with resilient cloud infrastructure and unified data flows so your teams ship faster without disrupting operations.',
    quote:
      'Modernizing the digital core is not an IT upgrade — it is how ambitious enterprises build compounding speed across every market.',
    quoteAttribution: 'CoVision Architecture Practice',
    outcomes: [
      'Modular systems built on open cloud standards with zero lock-in',
      'Seamless upgrades with automated safety and verification checks',
      'Designed around clear business workflows, not complex maintenance overhead',
    ],
    icon: TrendingUp,
  },
  {
    id: 'responsible-ai',
    number: '02',
    category: 'Practical & Responsible AI',
    headline: 'Put practical intelligence to work across real operations.',
    summary:
      'Move beyond AI hype with secure assistants, intelligent workflows, and private company knowledge hubs built under strict governance and human oversight.',
    quote:
      'AI only creates lasting enterprise value when company data stays private, decisions stay auditable, and humans remain in command.',
    quoteAttribution: 'CoVision AI & Automation Practice',
    outcomes: [
      'Designed to avoid external training or exposure of proprietary company records',
      'Human-in-the-loop review checkpoints on every automated action',
      'Measurable time savings across support, operations, and reporting',
    ],
    icon: Cpu,
  },
  {
    id: 'ip-governance',
    number: '03',
    category: 'IP Ownership & Trust',
    headline: 'Complete ownership, confidentiality, and accountability from day one.',
    summary:
      'Every partnership is structured to protect your competitive edge — with mutual non-disclosure by default, transparent sprint milestones, and source code ownership agreed in contract.',
    quote:
      'Enterprise trust is earned through disciplined delivery: clear milestones, clean codebases, and undivided client ownership.',
    quoteAttribution: 'CoVision Delivery Governance',
    outcomes: [
      'Source code, designs, and data schemas owned by you, as agreed in contract',
      'Mutual NDA executed prior to discovery and architecture workshops',
      'Direct collaboration with principal architects and engineering leads',
    ],
    icon: Lock,
  },
  {
    id: 'global-scale',
    number: '04',
    category: 'Global Delivery Cadence',
    headline: 'Senior-led delivery pods built for global reliability.',
    summary:
      'Small, multidisciplinary engineering pods combine strategy, product design, full-stack software, and cloud reliability to move cleanly across international time zones.',
    quote:
      'Speed at enterprise scale comes from small, accountable senior teams backed by disciplined engineering practices.',
    quoteAttribution: 'CoVision Global Engineering',
    outcomes: [
      'Direct executive visibility across every bi-weekly release cycle',
      'Unified product, engineering, QA, and cloud reliability under one partner',
      'Production-hardened workflows built to scale cleanly with demand',
    ],
    icon: Globe2,
  },
]

const CORE_COMMITMENTS = [
  {
    metric: 'Client-Owned',
    label: 'Client IP Ownership',
    context: 'Source code, repositories, and cloud configuration ownership agreed in contract',
  },
  {
    metric: 'Day 1',
    label: 'Mutual NDA Protection',
    context: 'Confidential scoping and private repository governance by default',
  },
  {
    metric: 'Principal-Led',
    label: 'Accountable Delivery Pods',
    context: 'Direct leadership involvement without layers of translation',
  },
]

export const EnterpriseCredibilityBand: React.FC<EnterpriseCredibilityBandProps> = ({
  verifiedStats = [],
  sectionNumber = '01',
}) => {
  const [activeIndex, setActiveIndex] = useState(0)
  const active = VALUE_PILLARS[activeIndex] || VALUE_PILLARS[0]
  const ActiveIcon = active.icon

  return (
    <section
      id="enterprise-credibility"
      className="section-y bg-white dark:bg-[#050B14] border-b border-slate-200/80 dark:border-white/15 font-inter-tight text-[#0A1628] dark:text-slate-100"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Top Executive Header (Accenture Sans + Editorial Serif Duality) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
          <div className="lg:col-span-7 space-y-4">
            <SectionEyebrow
              number={sectionNumber}
              label="360° Enterprise Value & Credibility"
              tone="dark"
            />
            <h2 className="font-bricolage text-3xl sm:text-5xl lg:text-[3.35rem] font-semibold tracking-[-0.03em] leading-[1.04] text-[#0A1628] dark:text-white">
              Designed for leaders who measure{' '}
              <span className="font-editorial italic font-normal text-[#0052cb] dark:text-sky-400">
                lasting business value.
              </span>
            </h2>
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-dashed lg:border-slate-200 dark:lg:border-white/15 lg:pl-8 space-y-3">
            <p className="text-sm sm:text-base text-[#425466] dark:text-slate-300 leading-relaxed">
              We unite business strategy, custom software engineering, practical AI, and enterprise security — delivering technology you own cleanly without vendor lock-in.
            </p>
            <SmartLink
              href="/about"
              className="group inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#0052cb] dark:text-sky-400 hover:underline"
            >
              <span>About Our Governance &amp; Leadership</span>
              <HoverArrow />
            </SmartLink>
          </div>
        </div>

        {/* Interactive Accenture-Style Value Matrix + Deep Navy Executive Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Left Pillar Selector Column */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            {VALUE_PILLARS.map((pillar, idx) => {
              const isSelected = idx === activeIndex
              const Icon = pillar.icon
              return (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-pressed={isSelected}
                  className={`text-left rounded-2xl p-5 border transition-all duration-200 cursor-pointer flex items-start gap-4 ${
                    isSelected
                      ? 'bg-[#F8FAFC] dark:bg-[#101E36] border-[#0052cb] dark:border-sky-400 shadow-md shadow-blue-900/5 border-l-4'
                      : 'bg-white dark:bg-[#0B1526] border-slate-200/90 dark:border-white/15 hover:border-slate-300 dark:hover:border-white/25 hover:bg-slate-50/70 dark:hover:bg-[#101E36]/70'
                  }`}
                >
                  <div
                    className={`size-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-[#0052cb] text-white'
                        : 'bg-blue-50 dark:bg-sky-500/15 text-[#0052cb] dark:text-sky-400 border border-blue-100 dark:border-sky-400/25'
                    }`}
                  >
                    <Icon className="size-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#0052cb] dark:text-sky-400">
                        {pillar.number} • Pillar
                      </span>
                    </div>
                    <h3 className="font-bricolage text-lg font-bold text-[#0A1628] dark:text-white mt-1">
                      {pillar.category}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-1 line-clamp-2">
                      {pillar.headline}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Right Executive Statement & Outcomes Panel */}
          <div className="lg:col-span-7 lg:sticky lg:top-24 self-start">
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={{ opacity: 0.92, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.14 }}
                className="h-full rounded-3xl bg-gradient-to-br from-[#060E1B] via-[#0A1628] to-[#0D2552] text-white p-7 sm:p-10 stripe-card-dark flex flex-col justify-between relative overflow-hidden"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-[radial-gradient(circle,rgba(0,102,255,0.28)_0%,transparent_70%)] blur-2xl"
                />

                <div className="relative z-10 space-y-6">
                  <div className="flex items-center justify-between gap-4">
                    <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-mono uppercase tracking-[0.16em] text-sky-300">
                      <ActiveIcon className="size-3.5" aria-hidden="true" />
                      <span>{active.category}</span>
                    </span>
                    <span className="font-mono text-xs text-slate-300">{active.number} / 04</span>
                  </div>

                  <div className="space-y-3">
                    <h3 className="font-bricolage text-2xl sm:text-3xl font-bold leading-snug text-white">
                      {active.headline}
                    </h3>
                    <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                      {active.summary}
                    </p>
                  </div>

                  {/* Accenture-Inspired Editorial Serif Callout Quote */}
                  <blockquote className="rounded-2xl bg-white/[0.06] border-l-2 border-sky-400 p-5 space-y-2">
                    <div className="flex items-start gap-3">
                      <Quote className="size-5 text-sky-300 shrink-0 mt-1" aria-hidden="true" />
                      <p className="font-editorial italic text-base sm:text-lg text-white/95 leading-relaxed">
                        &ldquo;{active.quote}&rdquo;
                      </p>
                    </div>
                    <cite className="block not-italic pl-8 text-[11px] font-mono uppercase tracking-wider text-sky-300/90">
                      — {active.quoteAttribution}
                    </cite>
                  </blockquote>

                  <div className="space-y-2.5 pt-1">
                    {active.outcomes.map((outcome) => (
                      <div key={outcome} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-200">
                        <CheckCircle2 className="size-4 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{outcome}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="relative z-10 mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
                  <span className="inline-flex items-center gap-2 text-xs text-slate-300">
                    <ShieldCheck className="size-4 text-emerald-400" aria-hidden="true" />
                    <span>Designed around open cloud &amp; zero-trust principles</span>
                  </span>
                  <SmartLink
                    href="/contact"
                    className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0052cb] hover:bg-[#0066ff] text-white text-xs font-semibold transition-colors shadow-md shadow-blue-600/25"
                  >
                    <span>Discuss Your Initiative</span>
                    <HoverArrow />
                  </SmartLink>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Verified Enterprise Commitments + CMS Verified Stats Strip */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-white/15 bg-white dark:bg-[#0B1526] stripe-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x sm:divide-dashed divide-slate-200 dark:divide-white/15 overflow-hidden">
          {verifiedStats.slice(0, 2).map((stat) => (
            <div key={String(stat.id)} className="p-6 space-y-1.5">
              <div className="font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#0052cb] dark:text-sky-400">
                Verified Standard
              </div>
              <div className="font-bricolage text-2xl sm:text-3xl font-bold text-[#0A1628] dark:text-white">
                {sanitizePublicClaimText(String(stat.metricValue))} {sanitizePublicClaimText(stat.unitOrSuffix)}
              </div>
              <div className="text-xs font-semibold text-[#0A1628] dark:text-slate-200">{sanitizePublicClaimText(stat.label)}</div>
              {stat.context ? (
                <p className="text-[11.5px] text-slate-500 dark:text-slate-400 leading-snug">{sanitizePublicClaimText(stat.context)}</p>
              ) : null}
            </div>
          ))}

          {CORE_COMMITMENTS.slice(
            0,
            Math.max(2, 4 - Math.min(2, verifiedStats.length)),
          ).map((item) => (
            <div key={item.label} className="p-6 space-y-1.5">
              <div className="font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#0052cb] dark:text-sky-400">
                Engagement Principle
              </div>
              <div className="font-bricolage text-2xl sm:text-3xl font-bold text-[#0A1628] dark:text-white">
                {item.metric}
              </div>
              <div className="text-xs font-semibold text-[#0A1628] dark:text-slate-200">{item.label}</div>
              <p className="text-[11.5px] text-slate-500 dark:text-slate-400 leading-snug">{item.context}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
