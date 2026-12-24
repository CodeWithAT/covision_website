import { createFileRoute, notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { isPubliclyRenderable, serializeJsonLdSafe } from '@covision/shared'
import { setResponseStatus } from '@tanstack/react-start/server'
import { CheckCircle2, Layers, ShieldCheck, Users } from 'lucide-react'
import { LexicalRenderer } from '../components/LexicalRenderer'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { CmsEmptyState } from '../components/ui/CmsStates'
import { CtaPill } from '../components/ui/CtaPill'
import { HoverArrow } from '../components/ui/HoverArrow'
import { SafeMediaImage } from '../components/ui/SafeMediaImage'
import { SectionEyebrow } from '../components/ui/SectionEyebrow'
import { SmartLink } from '../components/ui/SmartLink'
import {
  anonymizePendingCaseStudy,
  sanitizePublicClaimText,
} from '../lib/credibility-governance'
import { getBalancedDividerGridClass, getBalancedGridClass } from '../lib/layout-grid'
import { resolvePublicMediaBaseUrl } from '../lib/media-url'
import { buildHeadMeta, buildWebPageSchema, resolveCanonicalBaseUrl } from '../lib/seo'
import {
  fetchPublishedCaseStudies,
  fetchPublishedCaseStudyBySlug,
  fetchSiteChromeGlobals,
} from '../server/cms/content-api'

const getCaseStudyBySlugFn = createServerFn({ method: 'GET' })
  .validator((input: { slug: string }) => input)
  .handler(async ({ data }) => {
    const [chrome, res, allRes] = await Promise.all([
      fetchSiteChromeGlobals(),
      fetchPublishedCaseStudyBySlug(data.slug),
      fetchPublishedCaseStudies(),
    ])
    if (!res.caseStudy && !res.cmsUnavailable) {
      setResponseStatus(404, 'Not Found')
    }
    const relatedStudies = allRes.caseStudies
      .filter((item) => item.slug !== data.slug)
      .slice(0, 2)
    return {
      chrome,
      caseStudy: res.caseStudy,
      relatedStudies,
      cmsUnavailable: chrome.cmsUnavailable || res.cmsUnavailable,
    }
  })

export const Route = createFileRoute('/case-studies/$slug')({
  loader: async ({ params }) => {
    const data = await getCaseStudyBySlugFn({ data: { slug: params.slug } })
    if (!data.caseStudy && !data.cmsUnavailable) {
      throw notFound()
    }
    return data
  },
  head: ({ loaderData, params }) => {
    const cs = loaderData?.caseStudy
    const safe = cs ? anonymizePendingCaseStudy(cs) : null
    const chrome = loaderData?.chrome
    const seo = buildHeadMeta({
      title: safe?.title || 'Case Study',
      description: safe?.summary,
      pathname: `/case-studies/${cs?.slug || params.slug}`,
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
      forceNoIndex: !cs,
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: CaseStudyDetailPage,
})

function CaseStudyDetailPage() {
  const { chrome, caseStudy, relatedStudies } = Route.useLoaderData()
  if (!caseStudy) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <CmsEmptyState
          title="Case Study Unavailable"
          description="Unable to load this case study right now."
        />
      </div>
    )
  }

  const techs = (caseStudy.technologies || []).filter(
    (t): t is Exclude<typeof t, string | number> => Boolean(t) && typeof t === 'object',
  )
  const services = (caseStudy.services || []).filter(
    (s): s is Exclude<typeof s, string | number> => Boolean(s) && typeof s === 'object',
  )
  const outcomes = (caseStudy.outcomes || []).filter(
    (o): o is Exclude<typeof o, string | number> =>
      Boolean(o) && typeof o === 'object' && isPubliclyRenderable(o, { requireVerified: true }),
  )
  const safeStudy = anonymizePendingCaseStudy(caseStudy)
  const clientName = safeStudy.clientName
  const industryName = safeStudy.industryLabel

  const caseStudyPageJsonLd = buildWebPageSchema({
    name: safeStudy.title,
    description: safeStudy.summary,
    pathname: `/case-studies/${caseStudy.slug}`,
    canonicalBaseUrl: resolveCanonicalBaseUrl(chrome.globalSeo),
    dateModified: caseStudy.updatedAt,
  })

  return (
    <div className="w-full overflow-x-clip bg-paper font-inter-tight text-[#0A1628] dark:text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(caseStudyPageJsonLd) }}
      />
      <PageHeroBanner
        eyebrow={`${clientName} • ${industryName}`}
        headline={safeStudy.title}
        subheadline={safeStudy.summary}
        heroMedia={caseStudy.coverImage}
        publicMediaBaseUrl={chrome.publicMediaBaseUrl}
        canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Our Work', href: '/case-studies' },
          { label: safeStudy.title },
        ]}
        backLabel="All Case Studies"
        backHref="/case-studies"
        tone="dark"
        layoutVariant="hero-overlay-left"
      />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-10">
        {/* EPAM Executive Project Snapshot Strip */}
        <section className="rounded-3xl bg-white dark:bg-[#1C2541] stripe-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x sm:divide-dashed divide-slate-200 dark:divide-[#3A506B]/80 overflow-hidden">
          <div className="p-5 sm:p-6">
            <div className="font-mono text-[0.625rem] font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-200">
              Headline Outcome
            </div>
            <div className="font-bricolage text-xl sm:text-2xl font-extrabold text-[#0A1628] dark:text-white mt-1 leading-none">
              {safeStudy.metricValue || 'Architecture Focus'}
            </div>
            <div className="text-xs text-[#425466] dark:text-slate-300 mt-1 font-medium">
              {safeStudy.metricLabel || 'Representative Delivery Scope'}
            </div>
          </div>

          <div className="p-5 sm:p-6">
            <div className="font-mono text-[0.625rem] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
              Client Profile
            </div>
            <div className="font-bricolage text-base font-bold text-[#0A1628] dark:text-white mt-1">
              {clientName}
            </div>
            <div className="text-xs text-[#425466] dark:text-slate-300 mt-0.5">{industryName}</div>
          </div>

          <div className="p-5 sm:p-6">
            <div className="font-mono text-[0.625rem] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
              Engaged Practice
            </div>
            <div className="font-bricolage text-base font-bold text-[#0A1628] dark:text-white mt-1 leading-snug">
              {services.length > 0
                ? services.map((s) => s.title).join(' · ')
                : 'Enterprise Platform Engineering'}
            </div>
          </div>

          <div className="p-5 sm:p-6">
            <div className="font-mono text-[0.625rem] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
              Engineering Pod Model
            </div>
            <div className="text-xs sm:text-sm font-semibold text-[#0A1628] dark:text-slate-200 mt-1 leading-snug">
              Architect + Full-Stack Squad + Automated QA + SRE
            </div>
          </div>
        </section>

        {safeStudy.summary ? (
          <blockquote className="rounded-3xl bg-[#F8FAFC] dark:bg-[#1C2541] border-l-4 border-[#0052cb] dark:border-[#7CD5C7]/55 p-6 sm:p-8 font-editorial italic text-lg sm:text-xl text-[#0A1628] dark:text-slate-100 leading-relaxed">
            &ldquo;{safeStudy.summary}&rdquo;
          </blockquote>
        ) : null}

        {caseStudy.challenge ? (
          <section className="rounded-3xl bg-white dark:bg-[#1C2541] stripe-card p-6 sm:p-10 space-y-4">
            <SectionEyebrow number="01" label="The Business Challenge" />
            <LexicalRenderer content={caseStudy.challenge} />
          </section>
        ) : null}

        {caseStudy.architecture ? (
          <section className="rounded-3xl bg-white dark:bg-[#1C2541] stripe-card p-6 sm:p-10 space-y-6">
            <SectionEyebrow number="02" label="How CoVision Engineered & Delivered Value" />
            <LexicalRenderer content={caseStudy.architecture} />

            {/* EPAM EngX Execution Stages */}
            <div className="pt-4 border-t border-dashed border-slate-200 dark:border-[#3A506B]/85 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {
                  step: 'Discovery',
                  detail: 'Bottleneck profiling & API contract blueprint',
                  icon: Layers,
                },
                {
                  step: 'Pod Delivery',
                  detail: 'Dedicated engineers building in bi-weekly increments',
                  icon: Users,
                },
                {
                  step: 'Shift-Left QA',
                  detail: 'Automated regression & failover gate verification',
                  icon: ShieldCheck,
                },
                {
                  step: 'Production Telemetry',
                  detail: 'Staged blue/green rollout & live operational monitoring',
                  icon: CheckCircle2,
                },
              ].map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.step}
                    className="rounded-2xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center gap-1.5 text-[0.6875rem] font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-200">
                      <Icon className="size-3.5" aria-hidden="true" />
                      <span>{item.step}</span>
                    </div>
                    <p className="text-xs text-[#425466] dark:text-slate-300 leading-relaxed">{item.detail}</p>
                  </div>
                )
              })}
            </div>
          </section>
        ) : null}

        {(outcomes.length > 0 || techs.length > 0) ? (
          <section className="rounded-3xl bg-white dark:bg-[#1C2541] stripe-card p-6 sm:p-10 space-y-6">
            <SectionEyebrow number="03" label="Measured Impact & Enabling Stack" />
            {outcomes.length > 0 ? (
              <div
                className={`grid ${getBalancedDividerGridClass(outcomes.length, 3)} rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-[#F8FAFC] dark:bg-[#1C2541] divide-y sm:divide-y-0 sm:divide-x sm:divide-dashed divide-slate-200 dark:divide-[#3A506B]/80 overflow-hidden`}
              >
                {outcomes.map((out, idx) => (
                  <div
                    key={`${out.label}-${idx}`}
                    className="p-5"
                  >
                    <div className="font-mono text-[0.6875rem] font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-200">
                      {sanitizePublicClaimText(out.label)}
                    </div>
                    <div className="font-bricolage text-xl font-bold text-[#0A1628] dark:text-white mt-1">
                      {sanitizePublicClaimText(out.metricValue)}
                      {sanitizePublicClaimText(out.unitOrSuffix || '')}
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
            {techs.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="font-mono text-[0.6875rem] uppercase tracking-wider text-slate-500 dark:text-slate-300 mr-1">
                  Technologies Applied:
                </span>
                {techs.map((tech) => (
                  <span
                    key={tech.slug}
                    className="rounded-full bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 px-3 py-1 text-xs font-semibold text-[#0A1628] dark:text-slate-200"
                  >
                    {tech.name}
                  </span>
                ))}
              </div>
            ) : null}
          </section>
        ) : null}

        {/* Explore Related Customer Transformations */}
        {relatedStudies.length > 0 ? (
          <section className="space-y-5 pt-2">
            <SectionEyebrow as="h2" number="04" label="Explore More Customer Transformations" />
            <div
              className={`grid ${getBalancedGridClass(relatedStudies.length, 2)} ${
                relatedStudies.length === 1 ? 'max-w-2xl' : ''
              } gap-6`}
            >
              {relatedStudies.map((rel) => {
                const safeRel = anonymizePendingCaseStudy(rel)
                return (
                  <SmartLink
                    key={rel.slug}
                    href={`/case-studies/${rel.slug}`}
                    className="group rounded-2xl bg-white dark:bg-[#1C2541] stripe-card overflow-hidden flex flex-col justify-between"
                  >
                    <div className="relative h-44 bg-[#0A1628] overflow-hidden">
                      <SafeMediaImage
                        media={rel.coverImage}
                        publicMediaBaseUrl={chrome.publicMediaBaseUrl}
                        fallbackAlt={safeRel.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      {safeRel.metricValue ? (
                        <div className="absolute top-3 right-3 rounded-xl bg-[#0A1628]/90 border border-white/15 px-3 py-1 text-right text-white">
                          <div className="font-bricolage text-sm font-extrabold text-[#7CD5C7] leading-none">
                            {safeRel.metricValue}
                          </div>
                          {safeRel.metricLabel ? (
                            <div className="text-[0.5625rem] text-slate-200 mt-0.5 max-w-[130px] truncate">
                              {safeRel.metricLabel}
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                    <div className="p-6 space-y-2">
                      <div className="text-[0.6875rem] font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-200">
                        {safeRel.clientName} • {safeRel.industryLabel}
                      </div>
                      <h3 className="font-bricolage text-lg font-bold text-[#0A1628] dark:text-white group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors leading-snug">
                        {safeRel.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#425466] dark:text-slate-300 line-clamp-2">
                        {safeRel.summary}
                      </p>
                      <div className="pt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-slate-200">
                        <span>Read Case Story</span>
                        <HoverArrow />
                      </div>
                    </div>
                  </SmartLink>
                )
              })}
            </div>
          </section>
        ) : null}

        <div className="rounded-3xl bg-[#1C2541] border border-white/10 text-white p-7 sm:p-9 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-1">
              <div className="font-mono text-[0.6875rem] uppercase tracking-[0.18em] text-zinc-300">
                Start Your Transformation
              </div>
              <h2 className="font-bricolage text-xl sm:text-2xl font-bold">
                Planning a similar modernization initiative?
              </h2>
            </div>
            <CtaPill href={`/contact?service=${encodeURIComponent(safeStudy.title)}`} variant="brand">
              Speak With Our Team
            </CtaPill>
          </div>
          <p className="pt-4 border-t border-white/10 text-[0.71875rem] font-mono text-slate-400">
            {safeStudy.scopeDisclaimer}
          </p>
        </div>
      </div>
    </div>
  )
}
