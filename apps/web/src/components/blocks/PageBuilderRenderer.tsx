import React from 'react'
import { ArrowUpRight, CheckCircle2, Play, Sparkles } from 'lucide-react'
import {
  extractAllowedVideoEmbedUrl,
  isPubliclyRenderable,
  PageBuilderBlockSchema,
  type PageBuilderBlock,
} from '@covision/shared'
import { LexicalRenderer } from '../LexicalRenderer'
import { CmsEmptyState } from '../ui/CmsStates'
import { CtaPill } from '../ui/CtaPill'
import { SafeMediaImage } from '../ui/SafeMediaImage'
import { SectionEyebrow } from '../ui/SectionEyebrow'
import { SmartLink } from '../ui/SmartLink'

interface PageBuilderRendererProps {
  blocks?: unknown[] | null
  publicMediaBaseUrl: string
  previewBypass?: boolean
  fallbackServices?: Record<string, unknown>[]
  fallbackStatistics?: Record<string, unknown>[]
  fallbackFaqs?: Record<string, unknown>[]
}

function asObjList(raw: unknown[] | null | undefined, previewBypass = false) {
  if (!Array.isArray(raw)) return []
  return raw.filter(
    (item): item is Record<string, unknown> =>
      Boolean(item) &&
      typeof item === 'object' &&
      isPubliclyRenderable(item as Record<string, unknown>, { previewBypass }),
  )
}

export const PageBuilderRenderer: React.FC<PageBuilderRendererProps> = ({
  blocks,
  publicMediaBaseUrl,
  previewBypass = false,
  fallbackServices = [],
  fallbackStatistics = [],
  fallbackFaqs = [],
}) => {
  if (!Array.isArray(blocks) || blocks.length === 0) {
    return null
  }

  return (
    <div className="space-y-12 md:space-y-20">
      {blocks.map((rawBlock, idx) => {
        const parsed = PageBuilderBlockSchema.safeParse(rawBlock)
        if (!parsed.success) return null
        const block: PageBuilderBlock = parsed.data
        const key = String(block.id || `${block.blockType}-${idx}`)

        switch (block.blockType) {
          case 'hero': {
            return (
              <section
                key={key}
                className="relative overflow-hidden rounded-3xl bg-white dark:bg-[#1C2541] border border-neutral-200/80 dark:border-[#3A506B]/85 shadow-sm p-6 sm:p-10 md:p-14"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-7 space-y-5">
                    {block.eyebrow ? <SectionEyebrow label={block.eyebrow} /> : null}
                    <h2 className="font-bricolage text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-ink">
                      {block.headline}
                    </h2>
                    {block.subheadline ? (
                      <p className="font-inter-tight text-base md:text-lg text-neutral-600 dark:text-slate-300 leading-relaxed">
                        {block.subheadline}
                      </p>
                    ) : null}
                    {(block.primaryCtaLabel || block.secondaryCtaLabel) ? (
                      <div className="flex flex-wrap gap-3 pt-2">
                        {block.primaryCtaLabel && block.primaryCtaHref ? (
                          <CtaPill href={block.primaryCtaHref} variant="brand">
                            {block.primaryCtaLabel}
                          </CtaPill>
                        ) : null}
                        {block.secondaryCtaLabel && block.secondaryCtaHref ? (
                          <CtaPill href={block.secondaryCtaHref} variant="light">
                            {block.secondaryCtaLabel}
                          </CtaPill>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                  {block.media ? (
                    <div className="lg:col-span-5 overflow-hidden rounded-2xl border border-neutral-200 aspect-[16/10]">
                      <SafeMediaImage
                        media={block.media}
                        publicMediaBaseUrl={publicMediaBaseUrl}
                        fallbackAlt={block.headline}
                      />
                    </div>
                  ) : null}
                </div>
              </section>
            )
          }

          case 'rich-text': {
            return (
              <section
                key={key}
                id={block.sectionId || undefined}
                className="rounded-3xl bg-white dark:bg-[#1C2541] border border-neutral-200/80 dark:border-[#3A506B]/85 p-6 sm:p-10 md:p-12 shadow-xs space-y-5"
              >
                {block.heading ? (
                  <h2 className="font-bricolage text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-ink">
                    {block.heading}
                  </h2>
                ) : null}
                <LexicalRenderer content={block.body} />
              </section>
            )
          }

          case 'image-and-text': {
            const mediaFirst = block.mediaPosition === 'left'
            return (
              <section
                key={key}
                className="rounded-3xl bg-white dark:bg-[#1C2541] border border-neutral-200/80 dark:border-[#3A506B]/85 p-6 sm:p-10 shadow-xs"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div
                    className={`lg:col-span-7 space-y-5 ${
                      mediaFirst ? 'lg:order-2' : 'lg:order-1'
                    }`}
                  >
                    <h2 className="font-bricolage text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
                      {block.heading}
                    </h2>
                    <LexicalRenderer content={block.body} />
                    {block.ctaLabel && block.ctaHref ? (
                      <div className="pt-2">
                        <CtaPill href={block.ctaHref} variant="dark">
                          {block.ctaLabel}
                        </CtaPill>
                      </div>
                    ) : null}
                  </div>
                  <div
                    className={`lg:col-span-5 ${
                      mediaFirst ? 'lg:order-1' : 'lg:order-2'
                    }`}
                  >
                    <div className="overflow-hidden rounded-2xl border border-neutral-200 dark:border-[#3A506B]/85 aspect-[4/3] bg-[#F8FAFC] dark:bg-[#1C2541]">
                      <SafeMediaImage
                        media={block.image}
                        publicMediaBaseUrl={publicMediaBaseUrl}
                        fallbackAlt={block.heading}
                      />
                    </div>
                  </div>
                </div>
              </section>
            )
          }

          case 'cta': {
            return (
              <section
                key={key}
                className="relative overflow-hidden rounded-3xl bg-[#0B132B] text-white p-8 sm:p-12 md:p-14 border border-white/10"
              >
                <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
                  <div className="max-w-2xl space-y-3">
                    <div className="inline-flex items-center gap-2 font-mono text-[0.6875rem] uppercase tracking-[0.2em] text-blue-300 dark:text-[#7CD5C7]">
                      <Sparkles className="size-3.5" aria-hidden="true" />
                      <span>Enterprise Architecture Consultation</span>
                    </div>
                    <h2 className="font-bricolage text-2xl sm:text-4xl font-extrabold tracking-tight">
                      {block.headline}
                    </h2>
                    {block.description ? (
                      <p className="font-inter-tight text-sm sm:text-base text-neutral-300 leading-relaxed">
                        {block.description}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-3 shrink-0">
                    <CtaPill href={block.primaryHref} variant="brand">
                      {block.primaryLabel}
                    </CtaPill>
                    {block.secondaryLabel && block.secondaryHref ? (
                      <CtaPill href={block.secondaryHref} variant="glass">
                        {block.secondaryLabel}
                      </CtaPill>
                    ) : null}
                  </div>
                </div>
              </section>
            )
          }

          case 'video': {
            const videoPost =
              block.videoPost && typeof block.videoPost === 'object' ? block.videoPost : null
            const rawVideoUrl = videoPost?.videoUrl || block.fallbackVideoUrl
            const embedUrl = extractAllowedVideoEmbedUrl(rawVideoUrl)
            const poster = videoPost?.thumbnail || block.posterImage
            return (
              <section
                key={key}
                className="rounded-3xl bg-white dark:bg-[#1C2541] border border-neutral-200/80 dark:border-[#3A506B]/85 p-6 sm:p-10 space-y-5 shadow-xs"
              >
                {block.heading ? (
                  <h2 className="font-bricolage text-2xl sm:text-3xl font-extrabold text-ink">
                    {block.heading}
                  </h2>
                ) : null}
                {embedUrl ? (
                  <div className="overflow-hidden rounded-2xl border border-neutral-200 aspect-video bg-black">
                    <iframe
                      src={embedUrl}
                      title={block.heading || videoPost?.title || 'CoVision engineering video'}
                      loading="lazy"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-neutral-200 aspect-video bg-[#0B132B] relative flex items-center justify-center">
                    <SafeMediaImage
                      media={poster}
                      publicMediaBaseUrl={publicMediaBaseUrl}
                      fallbackAlt={block.heading || 'Video preview'}
                      className="w-full h-full object-cover opacity-50"
                    />
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-6 text-center">
                      <Play className="size-10 text-blue-400 dark:text-[#7CD5C7] mb-2" aria-hidden="true" />
                      <p className="font-inter-tight text-sm text-neutral-200">
                        {block.caption || 'Video stream preview unavailable'}
                      </p>
                    </div>
                  </div>
                )}
                {block.caption ? (
                  <p className="text-xs font-mono text-neutral-500">{block.caption}</p>
                ) : null}
              </section>
            )
          }

          case 'services-grid': {
            const linked = asObjList(block.services, previewBypass)
            const servicesList = linked.length > 0 ? linked : fallbackServices
            return (
              <section key={key} className="space-y-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div className="space-y-2 max-w-2xl">
                    <h2 className="font-bricolage text-2xl sm:text-4xl font-extrabold tracking-tight text-ink">
                      {block.heading}
                    </h2>
                    {block.intro ? (
                      <p className="font-inter-tight text-sm sm:text-base text-neutral-600 dark:text-slate-300">
                        {block.intro}
                      </p>
                    ) : null}
                  </div>
                  <SmartLink
                    href="/services"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0052cb] dark:text-slate-200 hover:underline shrink-0"
                  >
                    <span>Explore All Practices</span>
                    <ArrowUpRight className="size-4" />
                  </SmartLink>
                </div>
                {servicesList.length === 0 ? (
                  <CmsEmptyState
                    title="Engineering Services Pending"
                    description="No published service items are currently active in CMS."
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {servicesList.map((srv, sIdx) => {
                      const slug = String(srv.slug || sIdx)
                      return (
                        <SmartLink
                          key={slug}
                          href={`/services/${slug}`}
                          className="group rounded-3xl bg-white dark:bg-[#1C2541] border border-neutral-200/90 dark:border-[#3A506B]/85 p-6 shadow-xs hover:shadow-md hover:border-[#0052cb]/40 dark:hover:border-[#7CD5C7]/70 transition-all flex flex-col justify-between gap-5"
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between text-xs font-mono text-neutral-500 dark:text-slate-300">
                              <span className="text-[#0052cb] dark:text-slate-200 font-bold">
                                {String(srv.serviceNumber || `0${sIdx + 1}`)}
                              </span>
                              <ArrowUpRight
                                className="size-4 text-neutral-400 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors"
                                aria-hidden="true"
                              />
                            </div>
                            <h3 className="font-bricolage text-xl font-bold text-ink group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors">
                              {String(srv.title || '')}
                            </h3>
                            <p className="font-inter-tight text-sm text-neutral-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                              {String(srv.summary || '')}
                            </p>
                          </div>
                          {srv.tagline ? (
                            <p className="pt-3 border-t border-neutral-100 dark:border-[#3A506B]/65 text-xs font-medium text-neutral-500 dark:text-slate-300 line-clamp-1">
                              {String(srv.tagline)}
                            </p>
                          ) : null}
                        </SmartLink>
                      )
                    })}
                  </div>
                )}
              </section>
            )
          }

          case 'product-grid': {
            const products = asObjList(block.products, previewBypass).filter((p) =>
              isPubliclyRenderable(p, { requireVerified: true, previewBypass }),
            )
            return (
              <section key={key} className="space-y-6">
                <div className="space-y-2 max-w-2xl">
                  <h2 className="font-bricolage text-2xl sm:text-4xl font-extrabold text-ink">
                    {block.heading}
                  </h2>
                  {block.intro ? (
                    <p className="font-inter-tight text-sm sm:text-base text-neutral-600 dark:text-slate-300">
                      {block.intro}
                    </p>
                  ) : null}
                </div>
                {products.length === 0 ? (
                  <CmsEmptyState
                    title="SaaS Platform Showcase Pending Verification"
                    description="CoVision SaaS platforms are currently undergoing verification and domain readiness checks before public release."
                    action={
                      <SmartLink
                        href="/contact"
                        className="text-sm font-semibold text-[#0052cb] dark:text-slate-200 hover:underline"
                      >
                        Request Private Architecture Briefing
                      </SmartLink>
                    }
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {products.map((prod, pIdx) => (
                      <SmartLink
                        key={String(prod.slug || pIdx)}
                        href={`/saas/${String(prod.slug)}`}
                        className="rounded-3xl bg-white dark:bg-[#1C2541] border border-neutral-200 dark:border-[#3A506B]/85 p-6 hover:border-[#0052cb]/40 dark:hover:border-[#7CD5C7]/70 transition-all space-y-3"
                      >
                        {prod.badge ? (
                          <span className="inline-block rounded-full bg-blue-50 dark:bg-[#3A506B]/45 text-[#0052cb] dark:text-slate-300 px-3 py-1 text-[0.6875rem] font-mono font-semibold">
                            {String(prod.badge)}
                          </span>
                        ) : null}
                        <h3 className="font-bricolage text-xl font-bold text-ink">
                          {String(prod.name)}
                        </h3>
                        <p className="text-sm text-neutral-600 dark:text-slate-300 line-clamp-3">
                          {String(prod.summary)}
                        </p>
                      </SmartLink>
                    ))}
                  </div>
                )}
              </section>
            )
          }

          case 'statistics': {
            const items = asObjList(block.items, previewBypass).filter((st) =>
              isPubliclyRenderable(st, { requireVerified: true, previewBypass }),
            )
            const activeStats = items.length > 0 ? items : fallbackStatistics
            return (
              <section
                key={key}
                className="rounded-3xl bg-white dark:bg-[#1C2541] border border-neutral-200/80 dark:border-[#3A506B]/85 p-6 sm:p-10 space-y-6 shadow-xs"
              >
                {block.heading ? (
                  <h2 className="font-bricolage text-2xl sm:text-3xl font-extrabold text-ink">
                    {block.heading}
                  </h2>
                ) : null}
                {activeStats.length === 0 ? (
                  <CmsEmptyState
                    title="Verified Metrics Pending"
                    description="Quantitative benchmarks appear here only after formal verification approval."
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {activeStats.map((stat, stIdx) => (
                      <div
                        key={String(stat.id || stIdx)}
                        className="rounded-2xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-neutral-200/80 dark:border-[#3A506B]/85 p-5 space-y-2"
                      >
                        <div className="font-bricolage text-3xl font-extrabold text-[#0052cb] dark:text-slate-200 tabular-nums">
                          {String(stat.metricValue)}{' '}
                          {stat.unitOrSuffix ? (
                            <span className="text-lg font-bold text-ink">
                              {String(stat.unitOrSuffix)}
                            </span>
                          ) : null}
                        </div>
                        <div className="font-bricolage text-sm font-bold text-ink">
                          {String(stat.label)}
                        </div>
                        {stat.context ? (
                          <p className="text-xs text-neutral-600 dark:text-slate-300 leading-relaxed">
                            {String(stat.context)}
                          </p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )
          }

          case 'client-logos': {
            const clients = asObjList(block.clients, previewBypass).filter((c) =>
              isPubliclyRenderable(c, { requireVerified: true, previewBypass }),
            )
            return (
              <section key={key} className="space-y-5">
                {block.heading ? (
                  <h2 className="font-bricolage text-2xl font-bold text-ink">{block.heading}</h2>
                ) : null}
                {clients.length === 0 ? (
                  <CmsEmptyState
                    title="Client Logos Pending Publication Approval"
                    description="Verified client partner logos appear here upon formal brand confirmation."
                  />
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                    {clients.map((client, cIdx) => (
                      <div
                        key={String(client.slug || cIdx)}
                        className="rounded-2xl bg-white dark:bg-[#1C2541] border border-neutral-200 dark:border-[#3A506B]/85 p-4 flex items-center justify-center text-center font-bricolage text-sm font-semibold text-ink"
                      >
                        {String(client.name)}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )
          }

          case 'case-studies': {
            const studies = asObjList(block.caseStudies, previewBypass).filter((cs) =>
              isPubliclyRenderable(cs, { requireVerified: true, previewBypass }),
            )
            return (
              <section key={key} className="space-y-6">
                <div className="space-y-2 max-w-2xl">
                  <h2 className="font-bricolage text-2xl sm:text-4xl font-extrabold text-ink">
                    {block.heading}
                  </h2>
                  {block.intro ? <p className="text-neutral-600 dark:text-slate-300">{block.intro}</p> : null}
                </div>
                {studies.length === 0 ? (
                  <CmsEmptyState
                    title="Enterprise Case Studies Pending Publication"
                    description="Verified production architecture case studies will appear automatically once approved in CMS."
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {studies.map((cs, csIdx) => (
                      <SmartLink
                        key={String(cs.slug || csIdx)}
                        href={`/case-studies/${String(cs.slug)}`}
                        className="rounded-3xl bg-white dark:bg-[#1C2541] border border-neutral-200 dark:border-[#3A506B]/85 p-6 hover:border-[#0052cb]/40 dark:hover:border-[#7CD5C7]/70 transition-all space-y-3"
                      >
                        {cs.metricValue ? (
                          <div className="font-bricolage text-2xl font-extrabold text-[#0052cb] dark:text-slate-200">
                            {String(cs.metricValue)}
                          </div>
                        ) : null}
                        <h3 className="font-bricolage text-lg font-bold text-ink">
                          {String(cs.title)}
                        </h3>
                        <p className="text-sm text-neutral-600 dark:text-slate-300 line-clamp-3">
                          {String(cs.summary)}
                        </p>
                      </SmartLink>
                    ))}
                  </div>
                )}
              </section>
            )
          }

          case 'testimonials': {
            const quotes = asObjList(block.testimonials, previewBypass).filter((t) =>
              isPubliclyRenderable(t, { requireVerified: true, previewBypass }),
            )
            return (
              <section key={key} className="space-y-6">
                {block.heading ? (
                  <h2 className="font-bricolage text-2xl sm:text-3xl font-extrabold text-ink">
                    {block.heading}
                  </h2>
                ) : null}
                {quotes.length === 0 ? (
                  <CmsEmptyState
                    title="Partner Endorsements Pending Verification"
                    description="Client quotes are published solely after signed stakeholder confirmation."
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {quotes.map((t, tIdx) => (
                      <blockquote
                        key={String(t.id || tIdx)}
                        className="rounded-3xl bg-white dark:bg-[#1C2541] border border-neutral-200 dark:border-[#3A506B]/85 p-6 space-y-4"
                      >
                        <p className="text-sm md:text-base text-neutral-700 dark:text-slate-300 leading-relaxed">
                          “{String(t.quote)}”
                        </p>
                        <cite className="block not-italic text-xs font-inter-tight text-neutral-500 dark:text-slate-300">
                          <span className="font-semibold text-ink">{String(t.authorName)}</span>
                          {t.companyName ? ` • ${String(t.companyName)}` : ''}
                        </cite>
                      </blockquote>
                    ))}
                  </div>
                )}
              </section>
            )
          }

          case 'faqs': {
            const blockFaqs = asObjList(block.faqs, previewBypass)
            const faqsList = blockFaqs.length > 0 ? blockFaqs : fallbackFaqs
            return (
              <section key={key} className="space-y-6">
                <h2 className="font-bricolage text-2xl sm:text-3xl font-extrabold text-ink">
                  {block.heading}
                </h2>
                {faqsList.length === 0 ? (
                  <CmsEmptyState
                    title="FAQs Not Yet Published"
                    description="Frequently asked architecture and engagement questions will appear here once published."
                  />
                ) : (
                  <div className="space-y-3">
                    {faqsList.map((faq, fIdx) => (
                      <details
                        key={String(faq.id || fIdx)}
                        className="group rounded-2xl bg-white dark:bg-[#1C2541] border border-neutral-200/90 dark:border-[#3A506B]/85 p-5 open:shadow-sm transition-shadow"
                      >
                        <summary className="font-bricolage text-base md:text-lg font-bold text-ink cursor-pointer list-none flex items-center justify-between gap-4">
                          <span>{String(faq.question)}</span>
                          <CheckCircle2
                            className="size-4 text-[#0052cb] dark:text-slate-200 shrink-0 opacity-70 group-open:opacity-100"
                            aria-hidden="true"
                          />
                        </summary>
                        <div className="pt-4 border-t border-neutral-100 dark:border-[#3A506B]/65 mt-4">
                          <LexicalRenderer
                            content={faq.answer as Parameters<typeof LexicalRenderer>[0]['content']}
                          />
                        </div>
                      </details>
                    ))}
                  </div>
                )}
              </section>
            )
          }

          case 'resource-listing': {
            const resources = asObjList(block.resources, previewBypass)
            return (
              <section key={key} className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-bricolage text-2xl sm:text-3xl font-extrabold text-ink">
                      {block.heading}
                    </h2>
                    {block.intro ? (
                      <p className="text-sm text-neutral-600 dark:text-slate-300 mt-1">{block.intro}</p>
                    ) : null}
                  </div>
                  {block.viewAllHref ? (
                    <SmartLink
                      href={block.viewAllHref}
                      className="text-sm font-semibold text-[#0052cb] dark:text-slate-200 hover:underline"
                    >
                      View All Resources
                    </SmartLink>
                  ) : null}
                </div>
                {resources.length === 0 ? (
                  <CmsEmptyState
                    title="Technical Resources Coming Soon"
                    description="Published whitepapers, security checklists, and guides managed in CMS will appear here."
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {resources.map((res, rIdx) => (
                      <SmartLink
                        key={String(res.slug || rIdx)}
                        href={`/resources/${String(res.slug)}`}
                        className="rounded-3xl bg-white dark:bg-[#1C2541] border border-neutral-200 dark:border-[#3A506B]/85 p-6 hover:border-[#0052cb]/40 dark:hover:border-[#7CD5C7]/70 transition-all space-y-2"
                      >
                        <span className="inline-block rounded-full bg-neutral-100 dark:bg-[#1C2541] px-2.5 py-0.5 text-[0.6875rem] font-mono uppercase text-neutral-600 dark:text-slate-300">
                          {String(res.resourceType || 'guide')}
                        </span>
                        <h3 className="font-bricolage text-lg font-bold text-ink">
                          {String(res.title)}
                        </h3>
                        <p className="text-sm text-neutral-600 dark:text-slate-300 line-clamp-3">
                          {String(res.summary)}
                        </p>
                      </SmartLink>
                    ))}
                  </div>
                )}
              </section>
            )
          }

          default:
            return null
        }
      })}
    </div>
  )
}
