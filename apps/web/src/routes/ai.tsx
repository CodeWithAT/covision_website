import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { motion } from 'framer-motion'
import {
  Bot,
  CheckCircle2,
  Cpu,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Workflow,
} from 'lucide-react'
import { PageBuilderBlockSchema, serializeJsonLdSafe, type PageBuilderBlock } from '@covision/shared'
import { ArchitecturalContactSection } from '../components/contact/ArchitecturalContactSection'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { CaseStudiesSection } from '../components/shared/CaseStudiesSection'
import { CmsEmptyState, CmsErrorBanner } from '../components/ui/CmsStates'
import { HoverArrow } from '../components/ui/HoverArrow'
import { SafeMediaImage } from '../components/ui/SafeMediaImage'
import { SectionEyebrow } from '../components/ui/SectionEyebrow'
import { SmartLink } from '../components/ui/SmartLink'
import { extractLexicalStructure, parseStructuredBulletItem } from '../lib/cms-section-adapters'
import { getBalancedGridClass } from '../lib/layout-grid'
import { resolvePublicMediaBaseUrl } from '../lib/media-url'
import { buildHeadMeta, buildWebPageSchema, resolveCanonicalBaseUrl } from '../lib/seo'
import {
  fetchPublishedCaseStudies,
  fetchPublishedPageBySlug,
  fetchPublishedServices,
  fetchPublishedSolutions,
  fetchSiteChromeGlobals,
} from '../server/cms/content-api'

const getAiPageFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [chrome, pageRes, solutionsRes, servicesRes, caseStudiesRes] = await Promise.all([
    fetchSiteChromeGlobals(),
    fetchPublishedPageBySlug('ai'),
    fetchPublishedSolutions(),
    fetchPublishedServices(),
    fetchPublishedCaseStudies(),
  ])
  return {
    chrome,
    page: pageRes.page,
    solutions: solutionsRes.solutions,
    services: servicesRes.services,
    caseStudies: caseStudiesRes.caseStudies,
    cmsUnavailable: chrome.cmsUnavailable || pageRes.cmsUnavailable || solutionsRes.cmsUnavailable,
  }
})

export const Route = createFileRoute('/ai')({
  loader: () => getAiPageFn(),
  head: ({ loaderData }) => {
    const page = loaderData?.page
    const chrome = loaderData?.chrome
    const seo = buildHeadMeta({
      title: page?.seo?.metaTitle || page?.title || 'AI & Automation Practice',
      description: page?.seo?.metaDescription || page?.summary,
      pathname: '/ai',
      seo: page?.seo,
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: AiAutomationPage,
})

type CapabilityFilter = 'all' | 'operations' | 'solutions' | 'marketing' | 'engineering'

function classifyCapabilityCategory(heading: string): CapabilityFilter {
  const lower = heading.toLowerCase()
  if (lower.includes('(a)') || lower.includes('(b)') || lower.includes('(c)') || lower.includes('(d)')) {
    return 'operations'
  }
  if (lower.includes('(e)') || lower.includes('(f)')) {
    return 'solutions'
  }
  if (lower.includes('marketing')) {
    return 'marketing'
  }
  if (lower.includes('(g)') || lower.includes('software engineering')) {
    return 'engineering'
  }
  return 'operations'
}

const AGENTIC_STEP_ICONS = [Cpu, Workflow, ShieldCheck]

const AI_ARCHITECTURE_LAYERS = [
  {
    id: 'foundation',
    step: 'Layer 01',
    title: 'Private Company Knowledge & Model Choice',
    summary:
      'Your proprietary documents, product catalogs, and internal databases stay strictly private while avoiding lock-in to any single AI provider.',
    points: [
      'Role-based permissions before any information is retrieved',
      'Model-flexible routing so cost and speed match each task',
      'Designed to avoid external training on company files or customer records',
    ],
    icon: Lock,
  },
  {
    id: 'workflows',
    step: 'Layer 02',
    title: 'Connected Business Workflows & Digital Assistants',
    summary:
      'Bridge everyday work across CRM, ERP, HR systems, and support desks — moving beyond disconnected chat boxes to useful operational progress.',
    points: [
      'Automatic sorting of invoices, support tickets, and forms',
      'Clean CRM, ticketing, and database updates via approved APIs',
      'Personalized customer guidance backed by verified catalog data',
    ],
    icon: Workflow,
  },
  {
    id: 'governance',
    step: 'Layer 03',
    title: 'Human Oversight, Quality Gates & Auditability',
    summary:
      'Trained leaders and operational staff remain firmly in command with review queues, approval rules, and complete activity visibility.',
    points: [
      'Human-in-the-loop sign-off on sensitive customer or billing actions',
      'Traceable logs showing source records and output summaries',
      'Clear KPI tracking focused on saved hours and error reduction',
    ],
    icon: UserCheck,
  },
]

function AiAutomationPage() {
  const { chrome, page, solutions, services, caseStudies, cmsUnavailable } = Route.useLoaderData()
  const [selectedCategory, setSelectedCategory] = useState<CapabilityFilter>('all')
  const [activeLayerId, setActiveLayerId] = useState<string>(AI_ARCHITECTURE_LAYERS[0].id)
  const publicMediaBaseUrl = chrome.publicMediaBaseUrl
  const activeLayer =
    AI_ARCHITECTURE_LAYERS.find((l) => l.id === activeLayerId) || AI_ARCHITECTURE_LAYERS[0]
  const ActiveLayerIcon = activeLayer.icon

  const firstHeroParsed =
    Array.isArray(page?.sections) && page.sections[0]
      ? PageBuilderBlockSchema.safeParse(page.sections[0])
      : null
  const heroBlock =
    firstHeroParsed?.success && firstHeroParsed.data.blockType === 'hero'
      ? firstHeroParsed.data
      : null

  const introBlockParsed =
    Array.isArray(page?.sections) && page.sections[1]
      ? PageBuilderBlockSchema.safeParse(page.sections[1])
      : null
  const introBlock =
    introBlockParsed?.success && introBlockParsed.data.blockType === 'rich-text'
      ? introBlockParsed.data
      : null
  const introParagraphs = introBlock ? extractLexicalStructure(introBlock.body).paragraphs : []

  const genAiSol = solutions.find((s) => s.slug === 'generative-ai-creative-production')
  const agenticSol = solutions.find((s) => s.slug === 'autonomous-agentic-ai')
  const capabilitiesSol = solutions.find((s) => s.slug === 'enterprise-ai-capabilities-suite')

  const extractImageBlocks = (sections?: unknown[] | null) => {
    const out: Extract<PageBuilderBlock, { blockType: 'image-and-text' }>[] = []
    if (!Array.isArray(sections)) return out
    for (const s of sections) {
      const r = PageBuilderBlockSchema.safeParse(s)
      if (r.success && r.data.blockType === 'image-and-text') {
        out.push(r.data)
      }
    }
    return out
  }

  const genAiCards = extractImageBlocks(genAiSol?.sections)
  const agenticCards = extractImageBlocks(agenticSol?.sections)
  const agenticPipelineSteps = agenticCards
    .flatMap((c) => extractLexicalStructure(c.body).lists.flatMap((l) => l.items))
    .map(parseStructuredBulletItem)

  const allCapabilityBlocks = extractImageBlocks(capabilitiesSol?.sections)
  const capabilityBlocks = allCapabilityBlocks.filter((blk) => {
    if (selectedCategory === 'all') return true
    return classifyCapabilityCategory(blk.heading) === selectedCategory
  })
  const gridCapabilities = capabilityBlocks.filter(
    (blk) => !['marketing', 'engineering'].includes(classifyCapabilityCategory(blk.heading)),
  )
  const executiveCapabilities = capabilityBlocks.filter((blk) =>
    ['marketing', 'engineering'].includes(classifyCapabilityCategory(blk.heading)),
  )

  const aiPageJsonLd = buildWebPageSchema({
    name: page?.title || 'AI & Automation Practice',
    description: page?.summary || 'Enterprise AI automation, private knowledge RAG, and autonomous workflow orchestration.',
    pathname: '/ai',
    canonicalBaseUrl: resolveCanonicalBaseUrl(chrome.globalSeo),
    dateModified: page?.updatedAt,
  })

  return (
    <div className="w-full overflow-x-clip bg-paper text-ink font-inter-tight">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(aiPageJsonLd) }}
      />
      {cmsUnavailable ? (
        <div className="mx-auto max-w-7xl px-4 pt-24">
          <CmsErrorBanner />
        </div>
      ) : null}

      <PageHeroBanner
        eyebrow={heroBlock?.eyebrow || 'AI & Automation Practice'}
        headline={heroBlock?.headline || page?.title || 'Transform Intelligence into Business Impact.'}
        subheadline={heroBlock?.subheadline || page?.summary}
        heroMedia={heroBlock?.media}
        publicMediaBaseUrl={publicMediaBaseUrl}
        canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Services', href: '/services' },
          { label: 'AI & Automation' },
        ]}
        tone="dark"
        layoutVariant="hero-overlay-left"
      />

      {/* Strategic Lead Overview matching Original AIAutomationSection */}
      <section className="py-20 md:py-24 bg-paper border-b border-ink-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionEyebrow number="01" label="Practical AI for Business" tone="dark" className="mb-6" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-6">
              <h2 className="font-bricolage text-3xl sm:text-5xl lg:text-[2.75rem] font-semibold text-ink tracking-[-0.03em] leading-[1.06]">
                Practical Artificial Intelligence Built for{' '}
                <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#7CD5C7]">
                  Enterprise Value.
                </span>
              </h2>
            </div>

            <div className="lg:col-span-6 space-y-6">
              <p className="text-base sm:text-lg text-[#425466] dark:text-slate-300 leading-relaxed">
                {introParagraphs[0] ||
                  'We combine creative AI and smart digital assistants to save hours of repetitive work, personalize customer experiences, and help your team make faster, better decisions.'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-dashed border-slate-200 dark:border-[#3A506B]/85">
                <div className="p-4 rounded-xl bg-white dark:bg-[#1C2541] stripe-card">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase text-[#0052cb] dark:text-slate-200 mb-1">
                    <UserCheck className="size-3.5" aria-hidden="true" />
                    <span>Human Oversight, Always</span>
                  </div>
                  <p className="text-xs text-[#425466] dark:text-slate-300 leading-normal">
                    Your team stays in full control while AI handles routine research, drafting, and analysis behind the scenes.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-white dark:bg-[#1C2541] stripe-card">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase text-[#0052cb] dark:text-slate-200 mb-1">
                    <ShieldCheck className="size-3.5" aria-hidden="true" />
                    <span>Private &amp; Secure by Design</span>
                  </div>
                  <p className="text-xs text-[#425466] dark:text-slate-300 leading-normal">
                    Your company files and customer data remain strictly private — never shared with outside public AI models.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive 3-Layer Enterprise AI Architecture Explorer */}
          <div className="mt-14 pt-12 border-t border-slate-200/80 dark:border-[#3A506B]/85 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
            <div className="lg:col-span-5 flex flex-col gap-3">
              {AI_ARCHITECTURE_LAYERS.map((layer) => {
                const Icon = layer.icon
                const isSelected = layer.id === activeLayer.id
                return (
                  <button
                    key={layer.id}
                    type="button"
                    onClick={() => setActiveLayerId(layer.id)}
                    className={`text-left p-5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3.5 ${
                      isSelected
                        ? 'bg-white dark:bg-[#1C2541] border-[#0052cb] dark:border-[#7CD5C7]/55 shadow-md ring-1 ring-[#0052cb]/15 dark:ring-[#7CD5C7]/30'
                        : 'bg-white/80 dark:bg-[#1C2541] border-slate-200 dark:border-[#3A506B]/85 hover:border-slate-300 dark:hover:border-[#7CD5C7]/60'
                    }`}
                  >
                    <div
                      className={`size-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-[#0052cb] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B]'
                          : 'bg-blue-50 dark:bg-[#3A506B]/45 text-[#0052cb] dark:text-slate-200 border border-blue-100 dark:border-[#3A506B]/85'
                      }`}
                    >
                      <Icon className="size-4.5" aria-hidden="true" />
                    </div>
                    <div>
                      <span className="font-mono text-[0.625rem] font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-200">
                        {layer.step}
                      </span>
                      <div className="font-bricolage text-base font-bold text-[#0A1628] dark:text-white mt-0.5">
                        {layer.title}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>

            <div className="lg:col-span-7 lg:sticky lg:top-24 self-start rounded-3xl bg-[#1C2541] border border-white/10 text-white p-7 sm:p-9 stripe-card-dark flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[0.6875rem] font-mono uppercase tracking-wider text-zinc-300">
                  <ActiveLayerIcon className="size-3.5" aria-hidden="true" />
                  <span>{activeLayer.step} • Enterprise AI Backbone</span>
                </span>
                <h3 className="font-bricolage text-2xl sm:text-3xl font-bold text-white leading-tight">
                  {activeLayer.title}
                </h3>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  {activeLayer.summary}
                </p>
                <div className="space-y-2.5 pt-2">
                  {activeLayer.points.map((pt) => (
                    <div key={pt} className="flex items-start gap-2.5 text-sm text-slate-100">
                      <CheckCircle2 className="size-4 text-zinc-300 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{pt}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-4">
                <span className="font-editorial italic text-sm text-[#7CD5C7]">
                  Built to earn enterprise trust from initial workshop through daily operations.
                </span>
                <SmartLink
                  href="/contact?service=Enterprise+AI+Architecture"
                  className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-[#0A1628] hover:bg-zinc-200 text-xs font-bold transition-colors"
                >
                  <span>Discuss Your AI Roadmap</span>
                  <HoverArrow />
                </SmartLink>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 01: Generative AI 3-Column Visual Grid */}
      {genAiSol ? (
        <section id="generative-ai" className="py-20 md:py-24 bg-paper-deep border-b border-ink-line">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mb-12">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-300 bg-blue-50 dark:bg-[#3A506B]/45 px-3 py-1 rounded-full border border-blue-200/60 dark:border-[#3A506B]/85 inline-flex items-center gap-1.5 mb-3">
                <Sparkles className="size-3" aria-hidden="true" />
                <span>{genAiSol.badge || 'Generative AI'}</span>
              </span>
              <h2 className="font-bricolage text-3xl sm:text-4xl lg:text-5xl font-bold text-ink tracking-tight leading-[1.05]">
                {genAiSol.title}
              </h2>
              <p className="mt-4 text-base sm:text-lg text-neutral-600 dark:text-slate-300 leading-relaxed">
                {genAiSol.summary}
              </p>
            </div>

            <div className={`grid ${getBalancedGridClass(genAiCards.length, 3)} gap-6`}>
              {genAiCards.map((card, idx) => {
                const copy = extractLexicalStructure(card.body).paragraphs[0] || ''
                return (
                  <motion.article
                    key={`${card.heading}-${idx}`}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                    transition={{ duration: 0.5, delay: idx * 0.08 }}
                    className="group rounded-2xl overflow-hidden bg-white dark:bg-[#1C2541] stripe-card flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative w-full h-60 sm:h-64 overflow-hidden bg-paper-deep">
                        <SafeMediaImage
                          media={card.image}
                          publicMediaBaseUrl={publicMediaBaseUrl}
                          fallbackAlt={card.heading}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <div className="p-5">
                        <h3 className="font-bricolage text-lg font-bold text-ink mb-1.5">
                          {card.heading}
                        </h3>
                        <p className="text-xs sm:text-sm text-neutral-600 dark:text-slate-300 leading-relaxed">
                          {copy}
                        </p>
                      </div>
                    </div>
                  </motion.article>
                )
              })}
            </div>
          </div>
        </section>
      ) : null}

      {/* Section 02: Autonomous Agentic AI */}
      {agenticSol ? (
        <section className="py-20 md:py-24 bg-paper border-b border-ink-line">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mb-12">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-300 bg-blue-50 dark:bg-[#3A506B]/45 px-3 py-1 rounded-full border border-blue-200/60 dark:border-[#3A506B]/85 inline-flex items-center gap-1.5 mb-3">
                <Bot className="size-3" aria-hidden="true" />
                <span>{agenticSol.badge || 'Autonomous Agents'}</span>
              </span>
              <h2 className="font-bricolage text-3xl sm:text-4xl lg:text-5xl font-bold text-ink tracking-tight leading-[1.05]">
                {agenticSol.title}
              </h2>
              {agenticSol.tagline ? (
                <p className="mt-3 text-xl sm:text-2xl font-bricolage font-semibold text-ink">
                  {agenticSol.tagline}
                </p>
              ) : null}
              <p className="mt-2 text-sm sm:text-base text-neutral-600 dark:text-slate-300 leading-relaxed">
                {agenticSol.summary}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
              {agenticCards.map((card, idx) => {
                const copy = extractLexicalStructure(card.body).paragraphs[0] || ''
                return (
                  <motion.article
                    key={`${card.heading}-${idx}`}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                    transition={{ duration: 0.55, delay: idx * 0.1 }}
                    className="rounded-2xl overflow-hidden bg-white dark:bg-[#1C2541] border border-ink-line shadow-sm group flex flex-col justify-between"
                  >
                    <div className="relative w-full h-60 sm:h-64 overflow-hidden bg-paper-deep">
                      <SafeMediaImage
                        media={card.image}
                        publicMediaBaseUrl={publicMediaBaseUrl}
                        fallbackAlt={card.heading}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-6">
                      <span className="text-[0.6875rem] font-mono font-bold uppercase text-[#0052cb] dark:text-slate-300 bg-blue-50 dark:bg-[#3A506B]/45 px-2.5 py-1 rounded border border-blue-200 dark:border-[#3A506B]/85 mb-2 inline-block">
                        {idx === 0 ? 'Smart Automated Workflows' : 'Private Company Knowledge'}
                      </span>
                      <h3 className="text-ink font-bricolage text-lg font-bold">{card.heading}</h3>
                      <p className="text-xs sm:text-sm text-neutral-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                        {copy}
                      </p>
                    </div>
                  </motion.article>
                )
              })}
            </div>

            {agenticPipelineSteps.length > 0 ? (
              <div className={`grid ${getBalancedGridClass(agenticPipelineSteps.length, 3)} gap-6`}>
                {agenticPipelineSteps.map((step, idx) => {
                  const Icon = AGENTIC_STEP_ICONS[idx % AGENTIC_STEP_ICONS.length]
                  return (
                    <div key={`${step.title}-${idx}`} className="p-6 rounded-2xl bg-white dark:bg-[#1C2541] border border-ink-line shadow-xs">
                      <div className="size-10 rounded-xl bg-blue-50 dark:bg-[#3A506B]/45 border border-blue-200/60 dark:border-[#3A506B]/85 flex items-center justify-center text-[#0052cb] dark:text-slate-200 mb-4">
                        <Icon className="size-5" aria-hidden="true" />
                      </div>
                      <h3 className="font-bricolage text-base font-bold text-ink mb-2">
                        {step.title}
                      </h3>
                      <p className="text-xs text-neutral-600 dark:text-slate-300 leading-relaxed">{step.description}</p>
                    </div>
                  )
                })}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Capabilities Filterable Bento Grid */}
      {capabilitiesSol ? (
        <section className="py-20 md:py-24 bg-paper-deep border-b border-ink-line">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div>
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-300 bg-blue-50 dark:bg-[#3A506B]/45 px-3 py-1 rounded-full border border-blue-200/60 dark:border-[#3A506B]/85 inline-flex items-center gap-1.5 mb-3">
                  <Layers className="size-3" aria-hidden="true" />
                  <span>{capabilitiesSol.badge || 'Core AI Capabilities'}</span>
                </span>
                <h2 className="font-bricolage text-3xl sm:text-4xl lg:text-5xl font-bold text-ink tracking-tight leading-[1.05]">
                  How Can We Help
                </h2>
                <p className="mt-3 text-base text-neutral-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                  {capabilitiesSol.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 rounded-2xl shadow-xs">
                {(
                  [
                    ['all', 'All Areas'],
                    ['operations', 'Operations (a–d)'],
                    ['solutions', 'Solutions (e, f)'],
                    ['marketing', 'Marketing'],
                    ['engineering', 'Engineering (g)'],
                  ] as const
                ).map(([filterKey, label]) => {
                  const isActive = selectedCategory === filterKey
                  return (
                    <button
                      key={filterKey}
                      type="button"
                      onClick={() => setSelectedCategory(filterKey)}
                      className={`relative px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        isActive ? 'text-white dark:text-[#0B132B]' : 'text-[#425466] dark:text-slate-300 hover:text-ink'
                      }`}
                    >
                      {isActive ? (
                        <motion.span
                          layoutId="ai-category-pill"
                          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                          className="absolute inset-0 rounded-xl bg-[#0052cb] dark:bg-[#7CD5C7] shadow-xs"
                        />
                      ) : null}
                      <span className="relative z-10">{label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {capabilityBlocks.length === 0 ? (
              <CmsEmptyState
                title="AI Capabilities Filtered"
                description="Select another capability track or view All Areas."
              />
            ) : (
              <>
                {gridCapabilities.length > 0 ? (
                  <div
                    className={`grid ${getBalancedGridClass(gridCapabilities.length, 3)} ${
                      gridCapabilities.length === 1 ? 'max-w-2xl' : ''
                    } gap-6`}
                  >
                    {gridCapabilities.map((cap, idx) => {
                      const lex = extractLexicalStructure(cap.body)
                      const bullets = lex.lists.flatMap((l) => l.items).slice(0, 2)
                      return (
                        <motion.article
                          key={`${cap.heading}-${idx}`}
                          initial={{ opacity: 0, y: 20 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: 0.1 }}
                          transition={{ duration: 0.5, delay: (idx % 3) * 0.08 }}
                          className="rounded-3xl overflow-hidden bg-white dark:bg-[#1C2541] stripe-card flex flex-col justify-between group"
                        >
                          <div>
                            <div className="relative w-full h-52 overflow-hidden bg-paper-deep">
                                <SafeMediaImage
                                media={cap.image}
                                publicMediaBaseUrl={publicMediaBaseUrl}
                                fallbackAlt={cap.heading}
                                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                              />
                            </div>
                            <div className="p-6 space-y-2.5">
                              <h3 className="font-bricolage text-xl font-bold text-ink group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors">
                                {cap.heading}
                              </h3>
                              <p className="text-sm text-neutral-600 dark:text-slate-300 leading-relaxed">
                                {lex.paragraphs[0] || ''}
                              </p>
                              {bullets.length > 0 ? (
                                <ul className="space-y-1 pt-1">
                                  {bullets.map((b, bIdx) => (
                                    <li key={`${b}-${bIdx}`} className="flex items-start gap-2 text-xs text-neutral-600 dark:text-slate-300">
                                      <CheckCircle2 className="size-3.5 text-[#0052cb] dark:text-slate-200 shrink-0 mt-0.5" aria-hidden="true" />
                                      <span>{b}</span>
                                    </li>
                                  ))}
                                </ul>
                              ) : null}
                            </div>
                          </div>
                          <div className="p-6 pt-0">
                            <div className="pt-3.5 border-t border-ink-line flex items-center justify-between text-xs text-[#0052cb] dark:text-slate-200 font-semibold">
                              <span>Enterprise AI Practice</span>
                              <CheckCircle2 className="size-4" aria-hidden="true" />
                            </div>
                          </div>
                        </motion.article>
                      )
                    })}
                  </div>
                ) : null}

                {executiveCapabilities.length > 0 ? (
                  <div
                    className={`mt-8 grid gap-8 ${
                      executiveCapabilities.length === 1
                        ? 'grid-cols-1 max-w-4xl mx-auto'
                        : 'grid-cols-1 lg:grid-cols-2'
                    }`}
                  >
                    {executiveCapabilities.map((cap, idx) => {
                      const lex = extractLexicalStructure(cap.body)
                      const bullets = lex.lists.flatMap((l) => l.items).slice(0, 4)
                      const isEng = classifyCapabilityCategory(cap.heading) === 'engineering'
                      return (
                        <motion.article
                          key={`${cap.heading}-${idx}`}
                          initial={{ opacity: 0, y: 24 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: 0.1 }}
                          transition={{ duration: 0.55, delay: idx * 0.1 }}
                          className={`rounded-3xl overflow-hidden bg-white dark:bg-[#1C2541] stripe-card flex flex-col justify-between group ${
                            isEng ? 'border-l-4 border-l-[#0052cb] dark:border-l-[#7CD5C7]' : ''
                          }`}
                        >
                          <div>
                            <div className="relative w-full h-64 overflow-hidden bg-paper-deep">
                              <SafeMediaImage
                                media={cap.image}
                                publicMediaBaseUrl={publicMediaBaseUrl}
                                fallbackAlt={cap.heading}
                                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                              />
                            </div>
                            <div className="p-7 sm:p-8">
                              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-[#3A506B]/45 text-[#0052cb] dark:text-slate-300 text-xs font-mono font-bold uppercase tracking-wider mb-3">
                                <Sparkles className="size-3 text-[#0052cb] dark:text-slate-300" aria-hidden="true" />
                                <span>{isEng ? 'Core Engineering • Capability (g)' : 'Growth & Acquisition Engine'}</span>
                              </div>
                              <h3 className="font-bricolage text-2xl sm:text-3xl font-bold text-ink mb-2 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors">
                                {cap.heading}
                              </h3>
                              <p className="text-sm sm:text-base text-neutral-600 dark:text-slate-300 leading-relaxed mb-5">
                                {lex.paragraphs[0] || ''}
                              </p>
                              {bullets.length > 0 ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                  {bullets.map((b, bIdx) => (
                                    <div key={`${b}-${bIdx}`} className="flex items-start gap-2 text-xs font-medium text-neutral-700 dark:text-slate-300">
                                      <CheckCircle2 className="size-4 text-[#0052cb] dark:text-slate-200 shrink-0 mt-0.5" aria-hidden="true" />
                                      <span>{b}</span>
                                    </div>
                                  ))}
                                </div>
                              ) : null}
                            </div>
                          </div>
                          <div className="p-7 sm:p-8 pt-0 mt-auto">
                            <div className="pt-4 border-t border-ink-line flex items-center justify-between gap-3">
                              <span className="text-xs font-mono text-neutral-500 dark:text-slate-300 font-semibold">
                                {isEng ? 'Human-In-The-Loop Quality Control' : 'Lead Scoring • Campaign Automation'}
                              </span>
                              <SmartLink
                                href={`/contact?service=${encodeURIComponent(cap.heading)}`}
                                className="group inline-flex items-center gap-1.5 text-xs font-bold text-[#0052cb] dark:text-slate-200 hover:underline"
                              >
                                <span>{isEng ? 'Scope Engineering Engagement' : 'Explore Marketing Intelligence'}</span>
                                <HoverArrow />
                              </SmartLink>
                            </div>
                          </div>
                        </motion.article>
                      )
                    })}
                  </div>
                ) : null}
              </>
            )}
          </div>
        </section>
      ) : null}

      <CaseStudiesSection
        caseStudies={caseStudies}
        publicMediaBaseUrl={chrome.publicMediaBaseUrl}
        sectionNumber="05"
      />

      <ArchitecturalContactSection
        companyInfo={chrome.companyInfo}
        services={services}
        defaultService="AI & Automation Strategy Scoping"
        sectionNumber="06"
      />
    </div>
  )
}
