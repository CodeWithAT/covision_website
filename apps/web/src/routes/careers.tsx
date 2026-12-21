import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Clock,
  Code2,
  Cpu,
  Globe2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import { serializeJsonLdSafe } from '@covision/shared'
import { ArchitecturalContactSection } from '../components/contact/ArchitecturalContactSection'
import { Breadcrumbs } from '../components/ui/Breadcrumbs'
import { CmsErrorBanner } from '../components/ui/CmsStates'
import { SectionEyebrow } from '../components/ui/SectionEyebrow'
import { SmartLink } from '../components/ui/SmartLink'
import { resolvePublicMediaBaseUrl } from '../lib/media-url'
import { buildHeadMeta } from '../lib/seo'
import { fetchPublishedServices, fetchSiteChromeGlobals } from '../server/cms/content-api'

interface CareerRole {
  id: string
  title: string
  department: 'Engineering' | 'AI & Data' | 'Cloud & DevOps' | 'Product Design'
  location: string
  employmentType: string
  experience: string
  summary: string
  highlights: string[]
  stack: string[]
}

const OPEN_ROLES: CareerRole[] = [
  {
    id: 'principal-fullstack-architect',
    title: 'Principal Full-Stack Architect (TypeScript / Node / React)',
    department: 'Engineering',
    location: 'Hybrid / Remote (Global Delivery)',
    employmentType: 'Full-Time',
    experience: '7+ Years',
    summary:
      'Lead architectural design and end-to-end delivery of SSR web platforms, multi-tenant SaaS systems, and decoupled CMS ecosystems for enterprise clients.',
    highlights: [
      'Architect high-throughput TypeScript applications with TanStack Start, React, and PostgreSQL',
      'Establish clean API contracts, automated testing pipelines, and zero-downtime deployment standards',
      'Mentor senior engineering pods and collaborate directly with client CTOs during technical scoping',
    ],
    stack: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Docker', 'GraphQL'],
  },
  {
    id: 'staff-ai-agentic-engineer',
    title: 'Staff AI & Agentic Systems Engineer',
    department: 'AI & Data',
    location: 'Hybrid / Remote (Global Delivery)',
    employmentType: 'Full-Time',
    experience: '5+ Years',
    summary:
      'Design and deploy production-grade autonomous AI agents, private RAG pipelines, and enterprise software connectors with strict governance guardrails.',
    highlights: [
      'Build multi-agent orchestration workflows grounded in private enterprise ERP, CRM, and document systems',
      'Implement evaluation harnesses, prompt security controls, and audited tool-calling pipelines',
      'Optimize inference latency and observability across hybrid cloud environments',
    ],
    stack: ['Python', 'TypeScript', 'PyTorch', 'Vector Search', 'FastAPI', 'OpenTelemetry'],
  },
  {
    id: 'senior-cloud-platform-engineer',
    title: 'Senior Cloud & DevOps Platform Engineer',
    department: 'Cloud & DevOps',
    location: 'Hybrid / Remote (Global Delivery)',
    employmentType: 'Full-Time',
    experience: '5+ Years',
    summary:
      'Engineer portable multi-cloud infrastructure across AWS, Azure, and GCP with automated CI/CD, Kubernetes orchestration, and least-privilege security.',
    highlights: [
      'Codify reproducible multi-region infrastructure using Terraform, OpenTofu, and Kubernetes',
      'Design progressive delivery pipelines with canary rollouts, automated rollback, and synthetic monitoring',
      'Enforce least-privilege IAM, network isolation, and continuous vulnerability scanning',
    ],
    stack: ['Kubernetes', 'Docker', 'Terraform', 'AWS / GCP / Azure', 'CI/CD', 'Prometheus'],
  },
  {
    id: 'lead-product-design-systems',
    title: 'Lead Product & Design Systems Engineer',
    department: 'Product Design',
    location: 'Hybrid / Remote (Global Delivery)',
    employmentType: 'Full-Time',
    experience: '5+ Years',
    summary:
      'Craft high-precision enterprise interfaces, interactive data visualizations, and accessible design systems powering CoVision client applications and SaaS suites.',
    highlights: [
      'Evolve the CoVision Lattice design token system for crisp visual hierarchy and fluid micro-interactions',
      'Partner directly with frontend engineers to ship accessible, responsive UI components',
      'Translate complex AI, cloud, and analytics workflows into intuitive executive dashboards',
    ],
    stack: ['Figma', 'Design Tokens', 'Tailwind CSS', 'React', 'WCAG Accessibility', 'Motion'],
  },
  {
    id: 'senior-data-analytics-engineer',
    title: 'Senior Data & Predictive Analytics Engineer',
    department: 'AI & Data',
    location: 'Hybrid / Remote (Global Delivery)',
    employmentType: 'Full-Time',
    experience: '4+ Years',
    summary:
      'Architect scalable real-time telemetry pipelines, enterprise data warehouses, and executive BI models that turn operational signals into measurable decisions.',
    highlights: [
      'Design streaming and batch ingestion fabrics with strict data quality contracts',
      'Build executive attribution models and predictive forecasting pipelines',
      'Collaborate with software engineering pods to embed analytics directly into client products',
    ],
    stack: ['SQL', 'Python', 'PostgreSQL', 'dbt', 'Apache Kafka', 'BI Platforms'],
  },
]

const CULTURE_PILLARS = [
  {
    icon: Code2,
    title: 'Principal-Led Engineering Pods',
    description:
      'Work alongside seasoned architects in small, high-autonomy delivery teams with direct ownership of production systems.',
  },
  {
    icon: Cpu,
    title: 'AI-Native Delivery Workflows',
    description:
      'Every stage of our SDLC blends Agile discipline with modern AI tooling, letting engineers focus on high-leverage design.',
  },
  {
    icon: Globe2,
    title: 'Global Enterprise Impact',
    description:
      'Ship resilient software, SaaS platforms, and multi-cloud infrastructure deployed across international markets.',
  },
  {
    icon: ShieldCheck,
    title: 'Craftsmanship Without Burnout',
    description:
      'Sustainable sprint cadences, clean architectural standards, continuous learning stipends, and transparent career growth.',
  },
]

const HIRING_STAGES = [
  {
    step: '01',
    title: 'Profile & Portfolio Review',
    detail: 'Direct review by engineering leads — no automated keyword filtering or opaque queues.',
  },
  {
    step: '02',
    title: 'Architecture & Craft Conversation',
    detail: 'A 45-minute technical discussion around real systems you have designed, debugged, or scaled.',
  },
  {
    step: '03',
    title: 'Collaborative Pairing Session',
    detail: 'Practical, real-world problem solving with future teammates — zero whiteboard trick questions.',
  },
  {
    step: '04',
    title: 'Leadership Alignment & Offer',
    detail: 'Meet our principal partners to align on domain impact, growth trajectory, and onboarding timeline.',
  },
]

const DEPARTMENTS = ['All', 'Engineering', 'AI & Data', 'Cloud & DevOps', 'Product Design'] as const

const getCareersPageFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [chrome, servicesRes] = await Promise.all([
    fetchSiteChromeGlobals(),
    fetchPublishedServices(),
  ])
  return {
    chrome,
    services: servicesRes.services,
    cmsUnavailable: chrome.cmsUnavailable || servicesRes.cmsUnavailable,
  }
})

export const Route = createFileRoute('/careers')({
  loader: () => getCareersPageFn(),
  head: ({ loaderData }) => {
    const chrome = loaderData?.chrome
    const seo = buildHeadMeta({
      title: 'Careers at CoVision Infotech — Build Living Technology',
      description:
        'Join CoVision Infotech engineering, AI, cloud, and design teams building enterprise platforms and autonomous digital ecosystems.',
      pathname: '/careers',
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: CareersPage,
})

function CareersPage() {
  const { chrome, services, cmsUnavailable } = Route.useLoaderData()
  const [selectedDept, setSelectedDept] = useState<(typeof DEPARTMENTS)[number]>('All')
  const [expandedRoleId, setExpandedRoleId] = useState<string | null>(OPEN_ROLES[0].id)

  const filteredRoles =
    selectedDept === 'All'
      ? OPEN_ROLES
      : OPEN_ROLES.filter((role) => role.department === selectedDept)

  const careersJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Careers at CoVision Infotech',
    description:
      'Open engineering, AI, cloud infrastructure, and product design opportunities at CoVision Infotech.',
    publisher: {
      '@type': 'Organization',
      name: chrome.websiteSettings?.siteName || 'CoVision Infotech',
    },
  }

  return (
    <div className="w-full overflow-x-clip bg-white text-[#0A1628] font-inter-tight">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(careersJsonLd) }}
      />

      {cmsUnavailable ? (
        <div className="mx-auto max-w-7xl px-4 pt-24">
          <CmsErrorBanner />
        </div>
      ) : null}

      {/* Executive White + Deep Navy / Electric Blue Careers Hero */}
      <section className="relative pt-32 pb-20 md:pt-40 md:pb-28 bg-[#0B132B] border-b border-white/10 text-white overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-grid-pattern opacity-15 pointer-events-none"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6">
            <Breadcrumbs
              tone="dark"
              canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
              items={[
                { label: 'Home', href: '/' },
                { label: 'Company', href: '/about' },
                { label: 'Careers' },
              ]}
            />
          </div>
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-mono uppercase tracking-[0.18em] text-zinc-300">
              <Sparkles className="size-3.5" aria-hidden="true" />
              <span>Careers at CoVision Infotech</span>
            </div>

            <h1 className="font-bricolage text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.03em] leading-[1.03] text-white">
              Create meaningful technology that{' '}
              <span className="font-editorial italic font-normal text-[#7CD5C7]">
                moves industries forward.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              Join our software, AI, cloud, and product design teams working directly with enterprise leaders to shape resilient systems and measurable outcomes.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3.5">
              <a
                href="#open-positions"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#0052cb] dark:bg-[#7CD5C7] hover:bg-[#0066ff] dark:hover:bg-[#91DFD3] text-white dark:text-[#0B132B] text-sm font-semibold shadow-lg shadow-blue-600/30 dark:shadow-none transition-all"
              >
                <span>Explore Open Positions</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
              <SmartLink
                href="/contact?service=Careers%20-%20Open%20Application"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/20 text-sm font-semibold transition-all"
              >
                <span>Send Open Application</span>
              </SmartLink>
            </div>
          </div>

          {/* Crisp Executive Hiring Highlights Bar */}
          <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-4 pt-8 border-t border-white/10">
            {[
              { label: 'Studio Structure', value: 'Principal-Led Pods' },
              { label: 'Innovation Focus', value: 'AI Studios • Cloud • SaaS' },
              { label: 'Work Culture', value: 'Global Hybrid & Remote' },
              { label: 'Active Openings', value: `${OPEN_ROLES.length} Core Roles` },
            ].map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="text-[0.6875rem] font-mono uppercase tracking-wider text-slate-400">
                  {item.label}
                </div>
                <div className="font-bricolage text-lg sm:text-xl font-semibold text-white">
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 01: Why Engineers Choose CoVision */}
      <section className="py-20 md:py-28 bg-white dark:bg-[#0B132B] border-b border-slate-200/80 dark:border-[#3A506B]/85">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-14">
            <SectionEyebrow number="01" label="Engineering Culture" tone="dark" className="mb-4" />
            <h2 className="font-bricolage text-3xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#0A1628] dark:text-white leading-[1.06]">
              Built for people who care about{' '}
              <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#7CD5C7]">
                lasting craft &amp; client impact.
              </span>
            </h2>
            <p className="mt-4 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              We operate without layers of middle management — giving senior practitioners the autonomy, modern stack, and direct executive access needed to ship meaningful work.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {CULTURE_PILLARS.map((pillar) => {
              const Icon = pillar.icon
              return (
                <div
                  key={pillar.title}
                  className="rounded-2xl bg-white dark:bg-[#1C2541] stripe-card p-6 sm:p-7 space-y-4"
                >
                  <div className="size-11 rounded-xl bg-blue-50 dark:bg-[#3A506B]/45 border border-blue-100 dark:border-[#3A506B]/85 text-[#0052cb] dark:text-slate-200 flex items-center justify-center">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-bricolage text-xl font-bold text-[#0A1628] dark:text-white">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-[#425466] dark:text-slate-300 leading-relaxed">{pillar.description}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Section 02: Interactive Open Positions Explorer */}
      <section id="open-positions" className="py-20 md:py-28 bg-[#F8FAFC] dark:bg-[#0B132B] border-b border-slate-200/80 dark:border-[#3A506B]/85">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <SectionEyebrow number="02" label="Open Opportunities" tone="dark" className="mb-4" />
              <h2 className="font-bricolage text-3xl sm:text-5xl font-semibold tracking-tight text-[#0A1628] dark:text-white leading-[1.08]">
                Open Positions Across Our Practices.
              </h2>
              <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
                Filter by discipline to inspect technical scope, stack requirements, and apply directly to our engineering hiring desk.
              </p>
            </div>

            <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-full bg-white dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 shadow-xs">
              {DEPARTMENTS.map((dept) => {
                const isActive = selectedDept === dept
                return (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => setSelectedDept(dept)}
                    className={`relative px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      isActive ? 'text-white dark:text-[#0B132B]' : 'text-[#425466] dark:text-slate-300 hover:text-[#0052cb] dark:hover:text-[#7CD5C7]'
                    }`}
                  >
                    {isActive ? (
                      <motion.span
                        layoutId="career-dept-pill"
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute inset-0 rounded-full bg-[#0052cb] dark:bg-[#7CD5C7] shadow-sm shadow-blue-600/25 dark:shadow-none"
                      />
                    ) : null}
                    <span className="relative z-10">{dept}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-4">
            {filteredRoles.map((role) => {
              const isOpen = expandedRoleId === role.id
              return (
                <div
                  key={role.id}
                  className={`rounded-2xl bg-white dark:bg-[#1C2541] border transition-all duration-200 overflow-hidden ${
                    isOpen
                      ? 'border-[#0052cb]/50 dark:border-[#3A506B] shadow-md'
                      : 'border-slate-200/90 dark:border-[#3A506B]/85 hover:border-slate-300 dark:hover:border-[#7CD5C7]/60 shadow-2xs'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedRoleId(isOpen ? null : role.id)}
                    aria-expanded={isOpen}
                    className="w-full text-left p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-[#3A506B]/45 text-[#0052cb] dark:text-slate-300 text-[0.6875rem] font-mono font-semibold">
                          {role.department}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
                          <MapPin className="size-3.5 text-slate-500 dark:text-slate-300" aria-hidden="true" />
                          {role.location}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
                          <Clock className="size-3.5 text-slate-500 dark:text-slate-300" aria-hidden="true" />
                          {role.employmentType} • {role.experience}
                        </span>
                      </div>
                      <h3 className="font-bricolage text-xl sm:text-2xl font-bold text-[#0A1628] dark:text-white">
                        {role.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-semibold text-[#0052cb] dark:text-slate-200">
                        {isOpen ? 'Hide Role Specs' : 'View Role Specs'}
                      </span>
                      <ChevronDown
                        className={`size-5 text-slate-600 dark:text-slate-300 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#0052cb] dark:text-slate-200' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen ? (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        className="overflow-hidden border-t border-slate-100 dark:border-[#3A506B]/65"
                      >
                        <div className="p-6 sm:p-7 bg-slate-50/50 dark:bg-[#1C2541]/70 space-y-6">
                          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                            {role.summary}
                          </p>

                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                            <div className="lg:col-span-8 space-y-2.5">
                              <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-300 font-semibold">
                                What You Will Own
                              </div>
                              <ul className="space-y-2">
                                {role.highlights.map((item) => (
                                  <li
                                    key={item}
                                    className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300"
                                  >
                                    <CheckCircle2
                                      className="size-4 text-[#0052cb] dark:text-slate-200 shrink-0 mt-0.5"
                                      aria-hidden="true"
                                    />
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="lg:col-span-4 space-y-4">
                              <div>
                                <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-300 font-semibold mb-2">
                                  Core Stack
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {role.stack.map((tech) => (
                                    <span
                                      key={tech}
                                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 text-xs font-medium text-slate-700 dark:text-slate-200"
                                    >
                                      {tech}
                                    </span>
                                  ))}
                                </div>
                              </div>

                              <SmartLink
                                href={`/contact?service=${encodeURIComponent(`Careers - ${role.title}`)}`}
                                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0052cb] hover:bg-[#003da8] text-white dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] dark:text-[#0B132B] text-xs font-semibold shadow-sm transition-colors"
                              >
                                <Briefcase className="size-3.5" aria-hidden="true" />
                                <span>Apply for This Role</span>
                                <ArrowRight className="size-3.5" aria-hidden="true" />
                              </SmartLink>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Section 03: Transparent 4-Stage Hiring Process */}
      <section className="py-20 md:py-28 bg-white dark:bg-[#1C2541] border-b border-slate-200/80 dark:border-[#3A506B]/85">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-14">
            <SectionEyebrow number="03" label="Hiring Process" tone="dark" className="mb-4" />
            <h2 className="font-bricolage text-3xl sm:text-5xl font-semibold tracking-tight text-[#0A1628] dark:text-white">
              Fast, respectful, engineer-to-engineer evaluation.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {HIRING_STAGES.map((stage) => (
              <div
                key={stage.step}
                className="rounded-2xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200/80 dark:border-[#3A506B]/85 p-6 space-y-3"
              >
                <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-[#0A1628] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B] font-mono text-xs font-bold">
                  {stage.step}
                </span>
                <h3 className="font-bricolage text-lg font-bold text-[#0A1628] dark:text-white">{stage.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{stage.detail}</p>
              </div>
            ))}
          </div>

          {/* Open Application Banner */}
          <div className="mt-12 rounded-3xl bg-[#0A1628] text-white p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-zinc-300">
                <Users className="size-3.5" aria-hidden="true" />
                <span>Don&apos;t see your exact role?</span>
              </div>
              <h3 className="font-bricolage text-2xl sm:text-3xl font-bold">
                We always welcome exceptional architects and builders.
              </h3>
              <p className="text-sm text-slate-300 max-w-xl">
                Share your GitHub, portfolio, or architectural work with our leadership desk and we will reach out when a matching practice pod opens.
              </p>
            </div>
            <SmartLink
              href="/contact?service=Careers%20-%20Open%20Application"
              className="shrink-0 inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#0052cb] dark:bg-[#7CD5C7] hover:bg-[#0066ff] dark:hover:bg-[#91DFD3] text-white dark:text-[#0B132B] text-sm font-semibold transition-colors"
            >
              <span>Introduce Yourself</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </SmartLink>
          </div>
        </div>
      </section>

      <ArchitecturalContactSection
        companyInfo={chrome.companyInfo}
        services={services}
        defaultService="Careers - Engineering Application"
        sectionNumber="04"
      />
    </div>
  )
}
