import { createFileRoute, notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { setResponseStatus } from '@tanstack/react-start/server'
import { ArrowRight, CheckCircle2, FileText, Mail, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { PageBuilderRenderer } from '../components/blocks/PageBuilderRenderer'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { CmsEmptyState } from '../components/ui/CmsStates'
import { SmartLink } from '../components/ui/SmartLink'
import { openCookiePreferences } from '../lib/cookie-consent'
import { sanitizePublicClaimText } from '../lib/credibility-governance'
import {
  getLegalPolicyTemplate,
  LEGAL_POLICY_LINKS,
  resolveCanonicalLegalSlug,
} from '../lib/legal-policies'
import { resolvePublicMediaBaseUrl } from '../lib/media-url'
import { buildHeadMeta } from '../lib/seo'
import {
  fetchPublishedPageBySlug,
  fetchSiteChromeGlobals,
} from '../server/cms/content-api'

const getLegalPageFn = createServerFn({ method: 'GET' })
  .validator((input: { slug: string }) => input)
  .handler(async ({ data }) => {
    const clean = data.slug.trim().toLowerCase()
    const canonicalSlug = resolveCanonicalLegalSlug(clean)

    const [chrome, directRes, prefixedRes, canonicalRes] = await Promise.all([
      fetchSiteChromeGlobals(),
      fetchPublishedPageBySlug(clean),
      fetchPublishedPageBySlug(`legal-${clean}`),
      canonicalSlug && canonicalSlug !== clean
        ? fetchPublishedPageBySlug(canonicalSlug)
        : Promise.resolve({ page: null, cmsUnavailable: false }),
    ])

    const page = directRes.page || prefixedRes.page || canonicalRes.page
    const fallbackPolicy = getLegalPolicyTemplate(clean, chrome.companyInfo)

    if (!page && !fallbackPolicy && !chrome.cmsUnavailable) {
      setResponseStatus(404, 'Not Found')
    }

    return {
      chrome,
      page,
      fallbackPolicy,
      cmsUnavailable: chrome.cmsUnavailable,
    }
  })

export const Route = createFileRoute('/legal/$slug')({
  loader: async ({ params }) => {
    const data = await getLegalPageFn({ data: { slug: params.slug } })
    if (!data.page && !data.fallbackPolicy && !data.cmsUnavailable) {
      throw notFound()
    }
    return data
  },
  head: ({ loaderData, params }) => {
    const page = loaderData?.page
    const fallbackPolicy = loaderData?.fallbackPolicy
    const chrome = loaderData?.chrome
    const resolvedTitle = page?.seo?.metaTitle || page?.title || fallbackPolicy?.title || 'Legal Policy'
    const resolvedDescription =
      page?.seo?.metaDescription ||
      page?.summary ||
      fallbackPolicy?.summary ||
      'CoVision Infotech legal governance policy.'
    const seo = buildHeadMeta({
      title: resolvedTitle,
      description: resolvedDescription,
      pathname: fallbackPolicy ? `/legal/${fallbackPolicy.slug}` : `/legal/${params.slug}`,
      seo: page?.seo,
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
      forceNoIndex: !page,
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: LegalPage,
})

function LegalPage() {
  const { chrome, page, fallbackPolicy } = Route.useLoaderData()
  const publicMediaBaseUrl = resolvePublicMediaBaseUrl(chrome.publicMediaBaseUrl)
  const canonicalBaseUrl = chrome.globalSeo?.canonicalBaseUrl || undefined
  const contactEmail = chrome.companyInfo?.primaryContactEmail?.trim() || 'contact@covisioninfotech.com'

  if (!page && !fallbackPolicy) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <CmsEmptyState
          title="Legal Document Pending Owner Approval"
          description="Published legal terms appear here once reviewed and approved for publication."
        />
      </div>
    )
  }

  if (page) {
    return (
      <div className="w-full overflow-x-clip bg-white dark:bg-[#0B132B] text-[#0A1628] dark:text-slate-100">
        <PageHeroBanner
          eyebrow="Legal & Governance"
          headline={sanitizePublicClaimText(page.title)}
          subheadline={page.summary ? sanitizePublicClaimText(page.summary) : undefined}
          publicMediaBaseUrl={publicMediaBaseUrl}
          canonicalBaseUrl={canonicalBaseUrl}
          breadcrumbs={[
            { label: 'Home', href: '/' },
            { label: 'Security & Trust', href: '/security' },
            { label: sanitizePublicClaimText(page.title) },
          ]}
          tone="dark"
          layoutVariant="hero-overlay-left"
          hideScrollPrompt
        />
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12">
          <PageBuilderRenderer blocks={page.sections} publicMediaBaseUrl={publicMediaBaseUrl} />
        </div>
      </div>
    )
  }

  if (!fallbackPolicy) return null

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-slate-50 dark:bg-[#0B132B] text-[#0A1628] dark:text-slate-100">
      <PageHeroBanner
        eyebrow={fallbackPolicy.eyebrow}
        headline={fallbackPolicy.headline}
        subheadline={fallbackPolicy.summary}
        publicMediaBaseUrl={publicMediaBaseUrl}
        canonicalBaseUrl={canonicalBaseUrl}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Security & Trust', href: '/security' },
          { label: fallbackPolicy.title },
        ]}
        backLabel="Security & Trust"
        backHref="/security"
        tone="dark"
        layoutVariant="hero-overlay-left"
        hideScrollPrompt
      />

      <div className="mx-auto max-w-7xl px-6 md:px-12 py-12 md:py-16">
        <div className="rounded-2xl border border-amber-200 dark:border-amber-700/60 bg-amber-50/80 dark:bg-amber-950/35 p-5 md:p-6 mb-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono uppercase tracking-wider text-amber-800 dark:text-amber-300 font-bold">
              <span>Working Policy Notice</span>
              <span className="text-amber-700 dark:text-amber-200 font-medium">
                Last Reviewed: {fallbackPolicy.lastReviewedLabel}
              </span>
            </div>
            <p className="text-sm text-slate-700 dark:text-amber-100/90 leading-relaxed">{fallbackPolicy.reviewNotice}</p>
          </div>
          <SmartLink
            href="/about#company-facts"
            className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-white dark:bg-[#1C2541] border border-amber-300 dark:border-amber-500/40 px-4 py-2 text-xs font-semibold text-[#0A1628] dark:text-white hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors"
          >
            <span>Company Identity</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </SmartLink>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <article className="lg:col-span-8 space-y-6">
            {fallbackPolicy.sections.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-6 md:p-8 shadow-xs"
              >
                <h2 className="font-bricolage text-xl md:text-2xl font-bold text-[#0A1628] dark:text-white">
                  {section.heading}
                </h2>
                <div className="mt-4 space-y-3 text-sm md:text-[0.9375rem] text-slate-600 dark:text-slate-300 leading-relaxed">
                  {section.paragraphs.map((para, pIdx) => (
                    <p key={`${section.id}-p-${pIdx}`}>{para}</p>
                  ))}
                </div>
                {section.bullets && section.bullets.length > 0 ? (
                  <ul className="mt-4 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                    {section.bullets.map((bullet, bIdx) => (
                      <li key={`${section.id}-b-${bIdx}`} className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-[#0052cb] dark:text-slate-200 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {section.showCookiePreferencesButton ? (
                  <div className="mt-6">
                    <button
                      type="button"
                      onClick={openCookiePreferences}
                      className="inline-flex items-center gap-2 rounded-full bg-[#0052cb] dark:bg-[#7CD5C7] px-5 py-2.5 text-xs font-semibold text-white dark:text-[#0B132B] hover:bg-[#0044aa] dark:hover:bg-[#91DFD3] transition-colors cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Manage Cookie Preferences</span>
                    </button>
                  </div>
                ) : null}
              </section>
            ))}
          </article>

          <aside className="lg:col-span-4 space-y-6">
            <div className="rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-6">
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                Published Legal Notices
              </div>
              <nav aria-label="Legal policy navigation" className="mt-4 space-y-2">
                {LEGAL_POLICY_LINKS.map((item) => {
                  const isActive = item.slug === fallbackPolicy.slug
                  return (
                    <SmartLink
                      key={item.slug}
                      href={item.href}
                      className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-blue-50 dark:bg-[#3A506B]/45 text-[#0052cb] dark:text-slate-300 font-semibold border border-blue-200 dark:border-[#3A506B]/85'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1C2541] border border-transparent'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </SmartLink>
                  )
                })}
              </nav>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-6 space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-200">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Trust &amp; Governance Links</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Questions about privacy requests, procurement paperwork, or security practices can be directed to our engineering team.
              </p>
              <div className="pt-2 space-y-2 text-xs font-semibold">
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Mail className="w-3.5 h-3.5 text-[#0052cb] dark:text-slate-200" aria-hidden="true" />
                  <a href={`mailto:${contactEmail}`} className="text-[#0052cb] dark:text-slate-200 hover:underline">
                    {contactEmail}
                  </a>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <SmartLink
                    href="/security"
                    className="inline-flex items-center gap-1 rounded-full bg-[#0A1628] dark:bg-[#7CD5C7] px-4 py-2 text-white dark:text-[#0B132B] hover:bg-[#0052cb] dark:hover:bg-[#91DFD3] transition-colors"
                  >
                    <span>Security Overview</span>
                  </SmartLink>
                  <SmartLink
                    href="/contact?intent=technical"
                    className="inline-flex items-center gap-1 rounded-full border border-slate-300 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] px-4 py-2 text-[#0A1628] dark:text-white hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors"
                  >
                    <span>Contact Team</span>
                  </SmartLink>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
