import React, { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Building2, Check, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react'
import { DEFAULT_PUBLIC_MEDIA_BASE_URL, formatMediaUrl } from '../../lib/media-url'
import { HoverArrow } from '../ui/HoverArrow'
import { SectionEyebrow } from '../ui/SectionEyebrow'
import { SmartLink } from '../ui/SmartLink'

interface DeliveryPillar {
  id: string
  number: string
  title: string
  subtitle: string
  category: string
  tagValue: string
  tagLabel: string
  description: string
  imagePath: string
  accentBg: string
  highlights: {
    title: string
    detail: string
    badge: string
  }[]
  footerMetrics: {
    label: string
    value: string
  }[]
}

const DELIVERY_PILLARS: DeliveryPillar[] = [
  {
    id: 'cloud-fabric',
    number: '01',
    title: 'Multi-Cloud & Resilient Digital Core',
    subtitle: 'Portable Cloud Foundations Across AWS, Microsoft Azure & Google Cloud',
    category: 'Cloud Architecture',
    tagValue: 'Multi-Cloud',
    tagLabel: 'Open Cloud Portability',
    description:
      'We build dependable, portable cloud foundations so your business platforms scale smoothly for global demand without locking you into a single cloud provider.',
    imagePath: '/api/media/file/images_services_cloud_infrastructure_isometric.webp',
    accentBg: 'bg-blue-50 dark:bg-[#3A506B]/45 text-[#0052cb] dark:text-[#7CD5C7] border border-blue-200/80 dark:border-[#3A506B]',
    highlights: [
      {
        title: 'AWS Architecture & EKS',
        detail: 'Microservice orchestration, managed relational databases, and automated multi-region failover topologies.',
        badge: 'AWS Stack',
      },
      {
        title: 'Microsoft Azure Hybrid Fabric',
        detail: 'Enterprise cloud migration, identity federation, and secure private networking pipelines.',
        badge: 'Azure Stack',
      },
      {
        title: 'Google Cloud & Data Mesh',
        detail: 'Distributed analytics pipelines, Kubernetes Engine clusters, and global CDN edge routing.',
        badge: 'GCP Stack',
      },
      {
        title: 'AI Inference Acceleration',
        detail: 'Private enterprise RAG pipelines, vector indexing, and containerized model serving endpoints.',
        badge: 'AI Fabric',
      },
    ],
    footerMetrics: [
      { label: 'Infrastructure Model', value: 'Open Cloud & Portable IaC' },
      { label: 'Deployment Standard', value: 'Staged Blue/Green CI/CD' },
    ],
  },
  {
    id: 'engineering-pods',
    number: '02',
    title: 'Autonomous Engineering Pods',
    subtitle: 'The Synergy of Agile × Scrum × DevOps × AI: Dedicated Cross-Functional Squads',
    category: 'Delivery Methodology',
    tagValue: 'Bi-Weekly',
    tagLabel: 'Sprint Production Releases',
    description:
      'We combine architecture-led software engineering, agile sprint execution, automated CI/CD pipelines, and AI-assisted development into cross-functional pods delivering continuous value.',
    imagePath: '/api/media/file/images_disciplines_software_engineering.webp',
    accentBg: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
    highlights: [
      {
        title: 'Dedicated Cross-Functional Squads',
        detail: 'Senior Solutions Architect, Full-Stack Engineers, QA Automation, and DevOps SRE aligned on outcomes.',
        badge: 'Turnkey Pods',
      },
      {
        title: 'Bi-Weekly Sprints & Visibility',
        detail: 'Transparent issue tracking, shared communication channels, weekly demos, and clear sprint milestones.',
        badge: 'Agile & Scrum',
      },
      {
        title: 'Full Client IP Ownership',
        detail: 'All source code, infrastructure-as-code modules, and data schemas remain cleanly owned by your organization.',
        badge: 'Full IP',
      },
      {
        title: 'AI-Assisted Engineering',
        detail: 'Automated unit test generation, static code analysis, and structured refactoring with human oversight.',
        badge: 'AI-Powered',
      },
    ],
    footerMetrics: [
      { label: 'Delivery Cadence', value: 'Iterative Sprint Releases' },
      { label: 'Codebase Ownership', value: 'Full Repository Transfer' },
    ],
  },
  {
    id: 'governance-security',
    number: '03',
    title: 'Zero-Trust Security & Engineering Governance',
    subtitle: 'Mission-Critical Reliability Backed by Defense-in-Depth Architecture',
    category: 'Security & Governance',
    tagValue: 'Zero-Trust',
    tagLabel: 'Defense-in-Depth Topology',
    description:
      'Enterprise software must withstand production workloads safely. Every system enforces strict access controls, encrypted transport, automated static checks, and auditable change logs.',
    imagePath: '/api/media/file/images_services_data_analytics_hud.webp',
    accentBg: 'bg-purple-50 text-purple-700 border border-purple-200/80',
    highlights: [
      {
        title: 'Mutual NDA & Governance',
        detail: 'Structured technical scoping, milestone accountability, and strict confidentiality agreements from day one.',
        badge: 'MNDA Default',
      },
      {
        title: 'Zero-Trust Access & Encryption',
        detail: 'Principle of least privilege, TLS encryption, role-based access control, and parameterized query safety.',
        badge: 'Zero-Trust',
      },
      {
        title: 'Automated Quality & Audits',
        detail: 'Continuous type checking, dependency review, and integration test gates on every release.',
        badge: 'CI Gates',
      },
      {
        title: 'AI Privacy & Compliance',
        detail: 'Separate content editorial governance from customer-facing databases for clean data boundaries.',
        badge: 'Privacy First',
      },
    ],
    footerMetrics: [
      { label: 'Security Posture', value: 'Zero-Trust & Least Privilege' },
      { label: 'Release Hygiene', value: 'Automated Quality Gates' },
    ],
  },
]

const ENGAGEMENT_MODELS = [
  {
    title: 'Turnkey Platform Engineering',
    tag: 'Outcome-Based',
    description:
      'End-to-end digital transformation delivered with defined milestones, architectural blueprints, and clear outcome accountability from scoping to launch.',
    features: [
      'Comprehensive architecture roadmap',
      'Milestone-aligned engineering delivery',
      'Structured launch & stabilization hypercare',
      'Dedicated Lead Architect oversight',
    ],
  },
  {
    title: 'Dedicated Engineering Pod Augmentation',
    tag: 'Velocity-Driven',
    description:
      'Cross-functional engineering squads (Architect, Backend, Frontend, QA, DevOps) that integrate seamlessly with your internal engineering leadership.',
    features: [
      'Scalable cross-functional technical squads',
      'Direct integration with your issue tracker',
      'Iterative production sprint cadence',
      'Full source IP ownership without lock-in',
    ],
  },
  {
    title: 'Enterprise Architecture & Modernization Advisory',
    tag: 'Strategic Scoping',
    description:
      'Deep technical assessment of existing software landscapes, cloud migration roadmaps, legacy refactoring strategies, and security posture remediation.',
    features: [
      'Cloud & microservices readiness audit',
      'Database modernization & data fabric scoping',
      'Security posture & governance roadmap',
      'Executive architecture & migration blueprint',
    ],
  },
]

interface EnterpriseDeliverySectionProps {
  sectionNumber?: string
  publicMediaBaseUrl?: string
}

export const EnterpriseDeliverySection: React.FC<EnterpriseDeliverySectionProps> = ({
  sectionNumber = '02',
  publicMediaBaseUrl = DEFAULT_PUBLIC_MEDIA_BASE_URL,
}) => {
  const [activeFilter, setActiveFilter] = useState<string>('all')

  const displayedPillars =
    activeFilter === 'all'
      ? DELIVERY_PILLARS
      : DELIVERY_PILLARS.filter((pillar) => pillar.id === activeFilter)

  return (
    <section
      id="enterprise-delivery"
      className="py-20 md:py-28 bg-paper border-t border-ink-line font-inter-tight"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-4xl mx-auto mb-14">
          <SectionEyebrow
            number={sectionNumber}
            label="Enterprise Delivery Governance"
            className="justify-center mb-4"
          />

          <h2 className="font-bricolage text-3xl sm:text-5xl lg:text-[3.35rem] font-semibold tracking-[-0.03em] text-ink leading-[1.05]">
            Enterprise Delivery Framework &amp;{' '}
            <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#7CD5C7]">
              Governance Standards
            </span>
          </h2>

          <p className="mt-5 text-base sm:text-lg text-neutral-600 dark:text-slate-300 leading-relaxed font-normal">
            How CoVision Infotech delivers reliable impact at scale: portable cloud foundations, dedicated senior teams, and security built in from day one.
          </p>
        </div>

        {/* Filter Pills matching Original TechStackMatrix */}
        <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-12">
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className={`shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              activeFilter === 'all'
                ? 'bg-[#0052cb] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B] shadow-sm dark:shadow-none'
                : 'bg-white dark:bg-[#1C2541] text-neutral-700 dark:text-slate-300 hover:text-black dark:hover:text-[#7CD5C7] border border-ink-line hover:border-neutral-400 dark:hover:border-[#7CD5C7]/70'
            }`}
          >
            <Sparkles className="size-3.5" aria-hidden="true" />
            <span>All Delivery Governance Pillars</span>
          </button>

          {DELIVERY_PILLARS.map((pillar) => {
            const isActive = activeFilter === pillar.id
            return (
              <button
                key={pillar.id}
                type="button"
                onClick={() => setActiveFilter(pillar.id)}
                className={`shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#0052cb] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B] shadow-sm dark:shadow-none'
                    : 'bg-white dark:bg-[#1C2541] text-neutral-700 dark:text-slate-300 hover:text-black dark:hover:text-[#7CD5C7] border border-ink-line hover:border-neutral-400 dark:hover:border-[#7CD5C7]/70'
                }`}
              >
                <span className="font-mono text-[0.625rem] opacity-75">{pillar.number}.</span>
                <span>{pillar.title}</span>
              </button>
            )
          })}
        </div>

        {/* 3 Alternating Split Governance Cards */}
        <div className="space-y-12">
          <AnimatePresence mode="popLayout">
            {displayedPillars.map((pillar, idx) => {
              const isEven = idx % 2 === 1
              return (
                <motion.div
                  key={pillar.id}
                  layout
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.08 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  className="bg-white dark:bg-[#1C2541] rounded-3xl stripe-card overflow-hidden"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 p-6 sm:p-9 lg:p-10 items-stretch">
                    <div className={`flex flex-col justify-between ${isEven ? 'lg:order-2' : 'lg:order-1'}`}>
                      <div>
                        <div className="flex flex-wrap items-center gap-3 mb-4">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${pillar.accentBg}`}>
                            <span className="font-mono text-[0.6875rem]">{pillar.number}</span>
                            <span>•</span>
                            <span>{pillar.category}</span>
                          </span>

                          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-50 dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 text-slate-700 dark:text-slate-200 text-xs font-semibold">
                            <span className="font-mono font-bold text-ink">{pillar.tagValue}</span>
                            <span className="text-[0.6875rem] text-neutral-500 dark:text-slate-300">{pillar.tagLabel}</span>
                          </div>
                        </div>

                        <h3 className="font-bricolage text-2xl sm:text-3xl font-medium tracking-tight text-ink">
                          {pillar.title}
                        </h3>
                        <p className="text-xs sm:text-sm font-semibold text-[#0052cb] dark:text-slate-200 mt-1.5">
                          {pillar.subtitle}
                        </p>

                        <p className="mt-4 text-xs sm:text-sm text-neutral-600 dark:text-slate-300 leading-relaxed font-normal">
                          {pillar.description}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-6">
                          {pillar.highlights.map((item) => (
                            <div
                              key={item.title}
                              className="p-3.5 rounded-2xl bg-paper border border-ink-line hover:border-slate-300 dark:hover:border-[#7CD5C7]/60 transition-colors"
                            >
                              <div className="flex items-center justify-between gap-2 mb-1.5">
                                <h4 className="font-bricolage text-xs sm:text-sm font-bold text-ink truncate">
                                  {item.title}
                                </h4>
                                <span className="shrink-0 text-[0.625rem] font-mono font-bold px-2 py-0.5 rounded bg-blue-50 dark:bg-[#3A506B]/45 text-[#0052cb] dark:text-slate-300 border border-blue-200/60 dark:border-[#3A506B]/85">
                                  {item.badge}
                                </span>
                              </div>
                              <p className="text-[0.6875rem] text-neutral-600 dark:text-slate-300 leading-normal font-normal">
                                {item.detail}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3.5 mt-6 pt-6 border-t border-ink-line/80">
                        {pillar.footerMetrics.map((metric) => (
                          <div key={metric.label}>
                            <div className="text-[0.625rem] font-mono text-neutral-500 dark:text-slate-300 uppercase tracking-wider font-semibold">
                              {metric.label}
                            </div>
                            <div className="font-bricolage text-sm sm:text-base font-bold text-ink mt-0.5">
                              {metric.value}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className={`${isEven ? 'lg:order-1' : 'lg:order-2'} flex flex-col`}>
                      <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-ink-line shadow-md h-full min-h-[320px] group">
                        <img
                          src={formatMediaUrl(pillar.imagePath, publicMediaBaseUrl) || pillar.imagePath}
                          alt={pillar.title}
                          loading="eager"
                          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-104"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                        <div className="absolute bottom-4 left-4 right-4 text-white">
                          <div className="text-[0.625rem] font-mono uppercase tracking-wider text-blue-300 dark:text-[#7CD5C7] font-bold">
                            Production Architecture
                          </div>
                          <div className="font-bricolage text-sm font-bold truncate">
                            {pillar.title}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>

        {/* 3-Column Engagement Models */}
        <div className="mt-20">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="text-[0.6875rem] font-mono font-bold uppercase tracking-widest text-[#0052cb] dark:text-slate-300 bg-blue-50 dark:bg-[#3A506B]/45 px-3.5 py-1 rounded-full border border-blue-200/80 dark:border-[#3A506B]/85 inline-block mb-3">
              Operating Models
            </span>
            <h3 className="font-bricolage text-2xl sm:text-3xl font-medium tracking-tight text-ink">
              Enterprise Engagement Models Built for Scale
            </h3>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-slate-300 mt-2">
              Flexible partnership models tailored to match your organizational governance, velocity requirements, and budgetary frameworks.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ENGAGEMENT_MODELS.map((model) => (
              <div
                key={model.title}
                className="bg-white dark:bg-[#1C2541] rounded-3xl p-6 sm:p-7 stripe-card flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[0.625rem] font-mono font-bold px-2.5 py-1 rounded-full bg-blue-50 dark:bg-[#3A506B]/45 text-[#0052cb] dark:text-slate-300 border border-blue-200/80 dark:border-[#3A506B]/85">
                      {model.tag}
                    </span>
                    <Building2 className="size-4 text-neutral-400 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors" aria-hidden="true" />
                  </div>

                  <h4 className="font-bricolage text-lg font-bold text-ink">{model.title}</h4>
                  <p className="text-xs text-neutral-600 dark:text-slate-300 mt-2 leading-relaxed">{model.description}</p>

                  <div className="space-y-2 mt-5 pt-5 border-t border-ink-line/80">
                    {model.features.map((feature) => (
                      <div key={feature} className="flex items-start gap-2 text-xs text-neutral-700 dark:text-slate-300">
                        <Check className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-ink-line/80">
                  <SmartLink
                    href="/contact"
                    className="group inline-flex items-center gap-1.5 text-xs font-bold text-[#0052cb] dark:text-slate-200 hover:text-blue-800 dark:hover:text-[#7CD5C7] transition-colors"
                  >
                    <span>Discuss Engagement Scope</span>
                    <HoverArrow />
                  </SmartLink>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Governance & IP Protection Ribbon */}
        <div className="mt-14 bg-white dark:bg-[#1C2541] rounded-3xl border border-ink-line shadow-xs overflow-hidden">
          <div className="p-7 sm:p-9 border-b border-ink-line">
            <div className="flex items-start gap-4">
              <div className="size-12 rounded-2xl bg-blue-50 dark:bg-[#3A506B]/45 flex items-center justify-center shrink-0 border border-blue-200/80 dark:border-[#3A506B]/85">
                <ShieldCheck className="size-6 text-[#0052cb] dark:text-slate-200" aria-hidden="true" />
              </div>
              <div>
                <h4 className="font-bricolage text-base sm:text-xl font-bold text-ink">
                  Contractual Enterprise Governance, Security &amp; IP Protection
                </h4>
                <p className="text-xs sm:text-sm text-neutral-600 dark:text-slate-300 mt-1.5 font-normal leading-relaxed max-w-3xl">
                  Enterprise solutions are designed around zero-trust principles, automated static &amp; integration checks, and client ownership of intellectual property as agreed in contract.
                </p>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-7 bg-paper">
            <div className="flex flex-wrap items-center gap-3">
              {[
                'Zero-Trust Topology',
                'Mutual NDA Default',
                'Open Cloud Standard',
                'Full Client IP Ownership',
              ].map((badge) => (
                <span
                  key={badge}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white dark:bg-[#1C2541] text-neutral-700 dark:text-slate-200 text-xs font-semibold border border-ink-line shadow-2xs"
                >
                  <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>{badge}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
