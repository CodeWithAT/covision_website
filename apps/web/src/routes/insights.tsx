import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { motion } from 'framer-motion'
import { BookOpen, Cpu, FileText, Video } from 'lucide-react'
import { serializeJsonLdSafe } from '@covision/shared'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { ContinueExploringStrip } from '../components/shared/ContinueExploringStrip'
import { CmsEmptyState, CmsErrorBanner } from '../components/ui/CmsStates'
import { HoverArrow } from '../components/ui/HoverArrow'
import { SafeMediaImage } from '../components/ui/SafeMediaImage'
import { SectionEyebrow } from '../components/ui/SectionEyebrow'
import { SmartLink } from '../components/ui/SmartLink'
import { getBalancedGridClass } from '../lib/layout-grid'
import { resolveMediaUrl, resolvePublicMediaBaseUrl } from '../lib/media-url'
import { buildHeadMeta, buildWebPageSchema, resolveCanonicalBaseUrl } from '../lib/seo'
import {
  fetchPublishedBlogPosts,
  fetchPublishedCategories,
  fetchPublishedResources,
  fetchPublishedVideos,
  fetchSiteChromeGlobals,
} from '../server/cms/content-api'

const getInsightsHubFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [chrome, postsRes, videosRes, resourcesRes, categoriesRes] = await Promise.all([
    fetchSiteChromeGlobals(),
    fetchPublishedBlogPosts({ limit: 24 }),
    fetchPublishedVideos({ limit: 24 }),
    fetchPublishedResources({ limit: 24 }),
    fetchPublishedCategories(),
  ])
  return {
    chrome,
    posts: postsRes.posts,
    videos: videosRes.videos,
    resources: resourcesRes.resources,
    categories: categoriesRes.categories,
    cmsUnavailable: chrome.cmsUnavailable,
  }
})

const INSIGHTS_AUTHORITY_PILLARS = [
  {
    id: 'ai-automation',
    title: 'AI & Automation',
    topics: 'Workflow automation vs AI agents, human-approval checkpoints, secure enterprise knowledge search.',
    href: '/services/ai-ml-integration',
    cta: 'Explore AI practice',
  },
  {
    id: 'custom-software',
    title: 'Custom Software',
    topics: 'Build vs buy decisions, legacy application modernisation, API-first delivery governance.',
    href: '/services/software-engineering',
    cta: 'View engineering',
  },
  {
    id: 'cloud-engineering',
    title: 'Cloud & Engineering',
    topics: 'Cloud migration planning, observability fundamentals, resilient design, cost control.',
    href: '/services/cloud-infrastructure',
    cta: 'View cloud practice',
  },
  {
    id: 'products',
    title: 'Products & Releases',
    topics: 'Platform use cases, integration guides, maturity milestones, and guided demos.',
    href: '/saas',
    cta: 'Explore SaaS suite',
  },
  {
    id: 'customer-outcomes',
    title: 'Customer Outcomes',
    topics: 'Architecture blueprints, implementation lessons, and representative delivery outcomes.',
    href: '/case-studies',
    cta: 'Browse case studies',
  },
] as const

export const Route = createFileRoute('/insights')({
  loader: () => getInsightsHubFn(),
  head: ({ loaderData }) => {
    const chrome = loaderData?.chrome
    const seo = buildHeadMeta({
      title: 'Engineering Insights, Videos & Resources',
      description:
        'Enterprise insights, AI strategy notes, video briefings, and executive playbooks from CoVision Infotech.',
      pathname: '/insights',
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: InsightsHubPage,
})

function InsightsHubPage() {
  const { chrome, posts, videos, resources, categories, cmsUnavailable } = Route.useLoaderData()
  const [activeTab, setActiveTab] = useState<'all' | 'blog' | 'videos' | 'resources'>('all')
  const publicMediaBaseUrl = chrome.publicMediaBaseUrl

  const hasAnyContent = posts.length > 0 || videos.length > 0 || resources.length > 0

  const insightsJsonLd = buildWebPageSchema({
    type: 'CollectionPage',
    name: 'Engineering Insights, Videos & Resources — CoVision Infotech',
    description: 'Enterprise insights, AI strategy notes, video briefings, and executive playbooks.',
    pathname: '/insights',
    canonicalBaseUrl: resolveCanonicalBaseUrl(chrome.globalSeo),
  })

  return (
    <div className="w-full overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(insightsJsonLd) }}
      />
      {cmsUnavailable ? <CmsErrorBanner /> : null}

      <PageHeroBanner
        eyebrow="Perspectives & Research"
        headline="Insights, Engineering Briefings & Guides"
        subheadline="Executive perspectives, technical walkthroughs, and transformation playbooks for modern business leaders."
        heroMedia={chrome.websiteSettings?.brandLogo}
        publicMediaBaseUrl={publicMediaBaseUrl}
        canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Resources' }]}
        tone="dark"
        layoutVariant="hero-overlay-left"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-12">
        {/* Inline Recently Viewed / Continue Exploring Strip (Roadmap Section 9.1) */}
        <ContinueExploringStrip contextTitle="Continue Exploring Insights & Solutions" />

        {/* Featured Digital Innovation & AI Hub Briefing Callout */}
        <div className="rounded-3xl bg-[#1C2541] border border-white/10 text-white p-6 sm:p-8 stripe-card-dark flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[0.6875rem] font-mono uppercase tracking-wider text-zinc-300">
              <Cpu className="size-3.5" aria-hidden="true" />
              <span>AI &amp; Digital Innovation Spotlight</span>
            </span>
            <h2 className="font-bricolage text-2xl sm:text-3xl font-bold text-white leading-tight">
              From Idea to Supervised{' '}
              <span className="font-editorial italic font-normal text-[#7CD5C7]">
                Enterprise AI.
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Explore how our Innovation Studios and AI-accelerated delivery pods connect private company knowledge with everyday engineering speed.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <SmartLink
              href="/ai"
              className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0052cb] dark:bg-[#7CD5C7] hover:bg-[#0066ff] dark:hover:bg-[#91DFD3] text-white dark:text-[#0B132B] text-xs font-bold transition-colors"
            >
              <span>Explore AI Hub</span>
              <HoverArrow />
            </SmartLink>
            <SmartLink
              href="/living-tech"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-semibold transition-colors"
            >
              <span>Living Technology</span>
            </SmartLink>
          </div>
        </div>

        {/* Format & Category Navigation */}
        <div className="space-y-4">
          <div className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-full bg-white dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 shadow-xs">
            {(
              [
                ['all', `All Content (${posts.length + videos.length + resources.length})`],
                ['blog', `Articles (${posts.length})`],
                ['videos', `Videos (${videos.length})`],
                ['resources', `Resources (${resources.length})`],
              ] as const
            ).map(([tabKey, label]) => {
              const isSelected = activeTab === tabKey
              return (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => setActiveTab(tabKey)}
                  className={`relative rounded-full px-4 py-2 text-xs md:text-sm font-semibold transition-colors cursor-pointer ${
                    isSelected ? 'text-white dark:text-[#0B132B]' : 'text-[#425466] dark:text-slate-300 hover:text-ink'
                  }`}
                >
                  {isSelected ? (
                    <motion.span
                      layoutId="insights-tab-pill"
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-0 rounded-full bg-[#0052cb] dark:bg-[#7CD5C7]"
                    />
                  ) : null}
                  <span className="relative z-10">{label}</span>
                </button>
              )
            })}
          </div>

          {categories.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="font-mono text-[0.6875rem] uppercase tracking-wider text-neutral-500 dark:text-slate-300 mr-1">
                Topics:
              </span>
              {categories.map((cat) => (
                <SmartLink
                  key={cat.slug}
                  href={`/categories/${cat.slug}`}
                  className="rounded-full bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 px-3 py-1 text-xs font-medium text-neutral-700 dark:text-slate-300 hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors"
                >
                  {cat.name}
                </SmartLink>
              ))}
            </div>
          ) : null}
        </div>

        {!hasAnyContent ? (
          <CmsEmptyState
            title="Editorial Publications Coming Soon"
            description="New articles, executive briefings, and transformation playbooks are currently in editorial review."
          />
        ) : (
          <div className="space-y-14">
            {(activeTab === 'all' || activeTab === 'blog') ? (
              <section className="space-y-6">
                <div className="flex items-center justify-between">
                  <SectionEyebrow number="01" label="Technical Articles & Engineering Blog" />
                  <SmartLink href="/blog" className="text-xs font-semibold text-[#0052cb] dark:text-slate-200 hover:underline">
                    View Blog Index →
                  </SmartLink>
                </div>
                {posts.length === 0 ? (
                  <CmsEmptyState
                    title="No Articles Published"
                    description="Upcoming articles and research notes will appear here as soon as our editorial review finalizes."
                  />
                ) : (
                  <div
                    className={`grid ${getBalancedGridClass(posts.length, 3)} ${
                      posts.length === 1 ? 'max-w-2xl' : ''
                    } gap-6`}
                  >
                    {posts.map((post) => {
                      const hasCover = Boolean(resolveMediaUrl(post.coverImage, publicMediaBaseUrl))
                      return (
                        <SmartLink
                          key={post.slug}
                          href={`/blog/${post.slug}`}
                          className="group rounded-3xl bg-white dark:bg-[#1C2541] stripe-card overflow-hidden flex flex-col justify-between"
                        >
                          {hasCover ? (
                            <div className="aspect-[16/10] bg-[#F8FAFC] dark:bg-[#1C2541]">
                              <SafeMediaImage
                                media={post.coverImage}
                                publicMediaBaseUrl={publicMediaBaseUrl}
                                fallbackAlt={post.title}
                              />
                            </div>
                          ) : (
                            <div className="h-28 bg-[#1C2541] border border-white/10 p-5 flex items-end justify-between text-white">
                              <span className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-zinc-300">
                                CoVision Perspectives
                              </span>
                              <BookOpen className="size-4 text-zinc-300" aria-hidden="true" />
                            </div>
                          )}
                          <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                            <div className="space-y-2">
                              <div className="inline-flex items-center gap-1.5 font-mono text-[0.6875rem] uppercase text-[#0052cb] dark:text-slate-200">
                                <BookOpen className="size-3.5" aria-hidden="true" />
                                <span>Article</span>
                              </div>
                              <h2 className="font-bricolage text-xl font-bold text-ink group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors">
                                {post.title}
                              </h2>
                              <p className="text-sm text-neutral-600 dark:text-slate-300 line-clamp-3">{post.excerpt}</p>
                            </div>
                            <div className="pt-3 border-t border-dashed border-slate-200 dark:border-[#3A506B]/85 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-slate-200">
                              <span>Read Article</span>
                              <HoverArrow />
                            </div>
                          </div>
                        </SmartLink>
                      )
                    })}
                  </div>
                )}
              </section>
            ) : null}

            {(activeTab === 'all' || activeTab === 'videos') ? (
              <section className="space-y-6">
                <div className="flex items-center justify-between">
                  <SectionEyebrow number="02" label="Video Briefings & Architecture Demos" />
                  <SmartLink href="/videos" className="text-xs font-semibold text-[#0052cb] dark:text-slate-200 hover:underline">
                    View Videos Index →
                  </SmartLink>
                </div>
                {videos.length === 0 ? (
                  <CmsEmptyState
                    title="No Video Briefings Published"
                    description="New executive sessions and technical walkthroughs will appear here shortly."
                  />
                ) : (
                  <div
                    className={`grid ${getBalancedGridClass(videos.length, 3)} ${
                      videos.length === 1 ? 'max-w-2xl' : ''
                    } gap-6`}
                  >
                    {videos.map((vid) => (
                      <SmartLink
                        key={vid.slug}
                        href={`/videos/${vid.slug}`}
                        className="rounded-3xl bg-white dark:bg-[#1C2541] border border-neutral-200 dark:border-[#3A506B]/85 p-6 space-y-3 hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 transition-all"
                      >
                        <div className="inline-flex items-center gap-1.5 font-mono text-[0.6875rem] uppercase text-[#0052cb] dark:text-slate-200">
                          <Video className="size-3.5" aria-hidden="true" />
                          <span>Video</span>
                        </div>
                        <h3 className="font-bricolage text-xl font-bold text-ink">{vid.title}</h3>
                        <p className="text-sm text-neutral-600 dark:text-slate-300 line-clamp-3">{vid.summary}</p>
                      </SmartLink>
                    ))}
                  </div>
                )}
              </section>
            ) : null}

            {(activeTab === 'all' || activeTab === 'resources') ? (
              <section className="space-y-6">
                <div className="flex items-center justify-between">
                  <SectionEyebrow number="03" label="Whitepapers, Checklists & Datasheets" />
                  <SmartLink href="/resources" className="text-xs font-semibold text-[#0052cb] dark:text-slate-200 hover:underline">
                    View Resources Index →
                  </SmartLink>
                </div>
                {resources.length === 0 ? (
                  <CmsEmptyState
                    title="No Downloadable Resources Published"
                    description="New executive whitepapers, checklists, and transformation guides will be available soon."
                  />
                ) : (
                  <div
                    className={`grid ${getBalancedGridClass(resources.length, 3)} ${
                      resources.length === 1 ? 'max-w-2xl' : ''
                    } gap-6`}
                  >
                    {resources.map((res) => (
                      <SmartLink
                        key={res.slug}
                        href={`/resources/${res.slug}`}
                        className="rounded-3xl bg-white dark:bg-[#1C2541] border border-neutral-200 dark:border-[#3A506B]/85 p-6 space-y-3 hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 transition-all"
                      >
                        <div className="inline-flex items-center gap-1.5 font-mono text-[0.6875rem] uppercase text-[#0052cb] dark:text-slate-200">
                          <FileText className="size-3.5" aria-hidden="true" />
                          <span>{res.resourceType}</span>
                        </div>
                        <h3 className="font-bricolage text-xl font-bold text-ink">{res.title}</h3>
                        <p className="text-sm text-neutral-600 dark:text-slate-300 line-clamp-3">{res.summary}</p>
                      </SmartLink>
                    ))}
                  </div>
                )}
              </section>
            ) : null}
          </div>
        )}

        {/* Section 13 Topic Authority Pillars & Direct Service/Product Links */}
        <section className="rounded-3xl bg-white dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <SectionEyebrow number="04" label="Core Focus Pillars" />
              <h2 className="font-bricolage text-xl sm:text-2xl font-bold text-ink">
                Practical guidance mapped to our delivery practices
              </h2>
            </div>
            <SmartLink
              href="/about#faq"
              className="text-xs font-semibold text-[#0052cb] dark:text-slate-200 hover:underline shrink-0"
            >
              Read Engineering FAQs →
            </SmartLink>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {INSIGHTS_AUTHORITY_PILLARS.map((pillar) => (
              <SmartLink
                key={pillar.id}
                href={pillar.href}
                className="group rounded-2xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200/80 dark:border-[#3A506B]/85 p-4 flex flex-col justify-between gap-3 hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 hover:bg-white dark:hover:bg-[#3A506B] transition-all"
              >
                <div className="space-y-1.5">
                  <h3 className="font-bricolage text-sm font-bold text-ink group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors">
                    {pillar.title}
                  </h3>
                  <p className="text-xs text-neutral-600 dark:text-slate-300 leading-relaxed">{pillar.topics}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-[0.6875rem] font-semibold text-[#0052cb] dark:text-slate-200">
                  {pillar.cta} <HoverArrow />
                </span>
              </SmartLink>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
