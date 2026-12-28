import React from 'react'
import type { BlogPostDto } from '@covision/shared'
import { sanitizePublicClaimText } from '../../lib/credibility-governance'
import { HoverArrow } from '../ui/HoverArrow'
import { SafeMediaImage } from '../ui/SafeMediaImage'
import { SmartLink } from '../ui/SmartLink'

interface HomeInsightsSectionProps {
  posts: BlogPostDto[]
  publicMediaBaseUrl: string
  sectionNumber?: string
}

const EVERGREEN_RESOURCE_CARDS = [
  {
    id: 'ai-workflow-guide',
    eyebrow: 'AI & Automation',
    title: 'Workflow automation vs AI agents: choosing the right architecture',
    excerpt:
      'A practical decision guide on human approval checkpoints, private data boundaries, and reliable workflow design.',
    href: '/ai',
  },
  {
    id: 'platform-engineering-guide',
    eyebrow: 'Software Engineering',
    title: 'Modernising legacy systems without disrupting daily operations',
    excerpt:
      'How incremental strangler-fig migrations, automated test suites, and portable cloud architectures lower delivery risk.',
    href: '/services/software-engineering',
  },
  {
    id: 'saas-readiness-guide',
    eyebrow: 'SaaS Platforms',
    title: 'Evaluating CoVision SaaS platforms: maturity, deployment & ownership',
    excerpt:
      'Compare our focused platforms across multi-tenant CRM, enterprise HRMS & ATS, and FinTech mutual fund infrastructure.',
    href: '/saas',
  },
]

function formatPublishDate(iso?: string | null): string | null {
  if (!iso) return null
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return null
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export const HomeInsightsSection: React.FC<HomeInsightsSectionProps> = ({
  posts,
  publicMediaBaseUrl,
}) => {
  const publishedPosts = (posts || []).slice(0, 3)
  const fallbackCount = Math.max(0, 3 - publishedPosts.length)
  const companionResources = EVERGREEN_RESOURCE_CARDS.slice(0, fallbackCount)

  return (
    <section
      id="home-insights"
      className="section-y bg-[#F8FAFC] dark:bg-[#1C2541]/40 border-t border-slate-200/70 dark:border-[#3A506B]/60 text-[#0A1628] dark:text-slate-100 font-inter-tight"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 lg:mb-14">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0052cb] dark:text-[#7CD5C7]">
              Insights
            </p>
            <h2 className="font-bricolage text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-[-0.025em] text-[#0A1628] dark:text-white leading-[1.1]">
              Practical engineering perspectives.
            </h2>
          </div>

          <SmartLink
            href="/insights"
            className="group shrink-0 inline-flex items-center gap-2 text-sm font-semibold text-[#0052cb] dark:text-[#7CD5C7] hover:underline"
          >
            <span>All Insights</span>
            <HoverArrow />
          </SmartLink>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-12">
          {publishedPosts.map((post) => {
            const firstCategory = (post.categories || []).find(
              (c): c is Exclude<typeof c, string | number> => Boolean(c) && typeof c === 'object',
            )
            const dateStr = formatPublishDate(post.publishedAt)
            return (
              <SmartLink
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="group flex flex-col"
              >
                {post.coverImage ? (
                  <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-[#0B132B]">
                    <SafeMediaImage
                      media={post.coverImage}
                      publicMediaBaseUrl={publicMediaBaseUrl}
                      fallbackAlt={post.title}
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  </div>
                ) : null}

                <p className="mt-4 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {firstCategory?.name || 'Engineering'}
                  {dateStr ? ` · ${dateStr}` : ''}
                </p>

                <h3 className="mt-2 font-bricolage text-lg sm:text-xl font-semibold text-[#0A1628] dark:text-white group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors leading-snug line-clamp-2">
                  {sanitizePublicClaimText(post.title)}
                </h3>

                <p className="mt-2 text-sm text-[#425466] dark:text-slate-300 line-clamp-2 leading-relaxed">
                  {sanitizePublicClaimText(post.excerpt)}
                </p>
              </SmartLink>
            )
          })}

          {companionResources.map((card) => (
            <SmartLink key={card.id} href={card.href} className="group flex flex-col">
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                {card.eyebrow}
              </p>
              <h3 className="mt-2 font-bricolage text-lg sm:text-xl font-semibold text-[#0A1628] dark:text-white group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors leading-snug">
                {card.title}
              </h3>
              <p className="mt-2 text-sm text-[#425466] dark:text-slate-300 leading-relaxed line-clamp-3">
                {card.excerpt}
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#0052cb] dark:text-[#7CD5C7]">
                <span>Read guide</span>
                <HoverArrow />
              </span>
            </SmartLink>
          ))}
        </div>
      </div>
    </section>
  )
}
