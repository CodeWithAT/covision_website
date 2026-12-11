import React from 'react'
import { BookOpen, Clock, FileText, Sparkles } from 'lucide-react'
import type { BlogPostDto } from '@covision/shared'
import { sanitizePublicClaimText } from '../../lib/credibility-governance'
import { HoverArrow } from '../ui/HoverArrow'
import { SafeMediaImage } from '../ui/SafeMediaImage'
import { SectionEyebrow } from '../ui/SectionEyebrow'
import { SmartLink } from '../ui/SmartLink'

interface HomeInsightsSectionProps {
  posts: BlogPostDto[]
  publicMediaBaseUrl: string
  sectionNumber?: string
}

const EVERGREEN_RESOURCE_CARDS = [
  {
    id: 'ai-workflow-guide',
    eyebrow: 'AI & Automation Guide',
    title: 'Workflow automation vs AI agents: choosing the right architecture',
    excerpt:
      'A practical decision guide for business and engineering leaders on human approval checkpoints, private data boundaries, and measurable ROI.',
    href: '/ai',
    cta: 'Explore AI Hub',
    icon: Sparkles,
  },
  {
    id: 'platform-engineering-guide',
    eyebrow: 'Engineering Practices',
    title: 'Modernising legacy systems without disrupting daily operations',
    excerpt:
      'How incremental strangler-fig migrations, automated test suites, and portable cloud architectures lower delivery risk.',
    href: '/services/software-engineering',
    cta: 'Explore Software Engineering',
    icon: FileText,
  },
  {
    id: 'saas-readiness-guide',
    eyebrow: 'Product Strategy',
    title: 'Evaluating CoVision SaaS platforms: maturity, deployment & ownership',
    excerpt:
      'Compare our focused platforms across commerce, AI workflows, cloud edge architecture, design systems, and real-time analytics.',
    href: '/saas',
    cta: 'Explore SaaS Suite',
    icon: BookOpen,
  },
]

function formatPublishDate(iso?: string | null): string | null {
  if (!iso) return null
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return null
  return parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export const HomeInsightsSection: React.FC<HomeInsightsSectionProps> = ({
  posts,
  publicMediaBaseUrl,
  sectionNumber = '07',
}) => {
  const publishedPosts = (posts || []).slice(0, 3)
  const fallbackCount = Math.max(0, 3 - publishedPosts.length)
  const companionResources = EVERGREEN_RESOURCE_CARDS.slice(0, fallbackCount)

  return (
    <section
      id="home-insights"
      className="section-y bg-[#F8FAFC] dark:bg-[#0E0E11] border-t border-slate-200/80 dark:border-white/10 text-[#0A1628] dark:text-zinc-100 font-inter-tight"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <SectionEyebrow number={sectionNumber} label="Insights & Technical Resources" tone="dark" />
            <h2 className="font-bricolage text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.025em] text-[#0A1628] dark:text-white leading-[1.06]">
              Practical engineering{' '}
              <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#E5C07B]">
                insights &amp; guides.
              </span>
            </h2>
            <p className="text-sm sm:text-base text-[#425466] dark:text-zinc-300 leading-relaxed">
              Architecture notes, AI implementation lessons, and product engineering updates written for technical and business decision-makers.
            </p>
          </div>

          <SmartLink
            href="/insights"
            className="group shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white dark:bg-[#18181C] border border-slate-200 dark:border-white/15 hover:border-[#0052cb] dark:hover:border-white/30 text-xs sm:text-sm font-semibold text-[#0A1628] dark:text-zinc-100 transition-colors shadow-2xs"
          >
            <span>Browse All Insights</span>
            <HoverArrow />
          </SmartLink>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {publishedPosts.map((post) => {
            const firstCategory = (post.categories || []).find(
              (c): c is Exclude<typeof c, string | number> => Boolean(c) && typeof c === 'object',
            )
            const dateStr = formatPublishDate(post.publishedAt)
            return (
              <SmartLink
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="group rounded-2xl bg-white dark:bg-[#111114] stripe-card vercel-grid-frame overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {post.coverImage ? (
                    <div className="relative aspect-[16/9] bg-[#0A1628] overflow-hidden border-b border-slate-200/80 dark:border-white/10">
                      <SafeMediaImage
                        media={post.coverImage}
                        publicMediaBaseUrl={publicMediaBaseUrl}
                        fallbackAlt={post.title}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                      />
                    </div>
                  ) : null}
                  <div className="p-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-white/[0.06] border border-blue-100 dark:border-white/15 font-bold text-[#0052cb] dark:text-zinc-300">
                        {firstCategory?.name || 'Technical Article'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-500 dark:text-zinc-400">
                        {dateStr ? <span>{dateStr}</span> : null}
                        {post.readingMinutes ? (
                          <>
                            <Clock className="size-3 ml-1" aria-hidden="true" />
                            <span>{post.readingMinutes} min</span>
                          </>
                        ) : null}
                      </span>
                    </div>

                    <h3 className="font-bricolage text-lg sm:text-xl font-bold text-[#0A1628] dark:text-zinc-100 group-hover:text-[#0052cb] dark:group-hover:text-[#E5C07B] transition-colors leading-snug">
                      {sanitizePublicClaimText(post.title)}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#425466] dark:text-zinc-300 line-clamp-3 leading-relaxed">
                      {sanitizePublicClaimText(post.excerpt)}
                    </p>
                  </div>
                </div>

                <div className="px-6 py-4 border-t border-dashed border-slate-200 dark:border-white/15 flex items-center justify-between text-xs font-semibold text-[#0052cb] dark:text-zinc-200">
                  <span>Read Article</span>
                  <HoverArrow />
                </div>
              </SmartLink>
            )
          })}

          {companionResources.map((card) => {
            const Icon = card.icon
            return (
              <SmartLink
                key={card.id}
                href={card.href}
                className="group rounded-2xl bg-white dark:bg-[#111114] stripe-card vercel-grid-frame p-6 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-[#18181C] border border-slate-200 dark:border-white/15 text-[11px] font-mono font-bold text-slate-700 dark:text-zinc-200">
                      <Icon className="size-3 text-[#0052cb] dark:text-zinc-200" aria-hidden="true" />
                      <span>{card.eyebrow}</span>
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                      Resource
                    </span>
                  </div>

                  <h3 className="font-bricolage text-lg sm:text-xl font-bold text-[#0A1628] dark:text-zinc-100 group-hover:text-[#0052cb] dark:group-hover:text-[#E5C07B] transition-colors leading-snug">
                    {card.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#425466] dark:text-zinc-300 leading-relaxed">
                    {card.excerpt}
                  </p>
                </div>

                <div className="pt-4 border-t border-dashed border-slate-200 dark:border-white/15 flex items-center justify-between text-xs font-semibold text-[#0052cb] dark:text-zinc-200">
                  <span>{card.cta}</span>
                  <HoverArrow />
                </div>
              </SmartLink>
            )
          })}
        </div>
      </div>
    </section>
  )
}
