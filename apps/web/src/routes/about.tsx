import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { motion } from 'framer-motion'
import { ChevronDown, Search } from 'lucide-react'
import { PageBuilderBlockSchema, serializeJsonLdSafe } from '@covision/shared'
import { AboutGovernanceSection } from '../components/about/AboutGovernanceSection'
import { ArchitecturalContactSection } from '../components/contact/ArchitecturalContactSection'
import { LexicalRenderer } from '../components/LexicalRenderer'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { CmsErrorBanner } from '../components/ui/CmsStates'
import { HoverArrow } from '../components/ui/HoverArrow'
import { SectionEyebrow } from '../components/ui/SectionEyebrow'
import { SmartLink } from '../components/ui/SmartLink'
import {
  extractPlainTextFromLexicalNode,
  parseAboutVisionMissionValues,
} from '../lib/cms-section-adapters'
import { sanitizePublicClaimText } from '../lib/credibility-governance'
import { resolvePublicMediaBaseUrl } from '../lib/media-url'
import { buildHeadMeta } from '../lib/seo'
import {
  fetchPublishedCaseStudies,
  fetchPublishedFaqs,
  fetchPublishedHomepageGlobal,
  fetchPublishedPageBySlug,
  fetchPublishedServices,
  fetchPublishedStatistics,
  fetchSiteChromeGlobals,
} from '../server/cms/content-api'

const getAboutPageFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [chrome, pageRes, faqsRes, homepageRes, servicesRes, caseStudiesRes, statsRes] = await Promise.all([
    fetchSiteChromeGlobals(),
    fetchPublishedPageBySlug('about'),
    fetchPublishedFaqs(),
    fetchPublishedHomepageGlobal(),
    fetchPublishedServices(),
    fetchPublishedCaseStudies(),
    fetchPublishedStatistics(),
  ])
  return {
    chrome,
    page: pageRes.page,
    faqs: faqsRes.faqs,
    homepage: homepageRes.homepage,
    services: servicesRes.services,
    caseStudies: caseStudiesRes.caseStudies,
    statistics: statsRes.statistics,
    cmsUnavailable: chrome.cmsUnavailable || pageRes.cmsUnavailable,
  }
})

export const Route = createFileRoute('/about')({
  loader: () => getAboutPageFn(),
  head: ({ loaderData }) => {
    const page = loaderData?.page
    const chrome = loaderData?.chrome
    const seo = buildHeadMeta({
      title: page?.seo?.metaTitle || page?.title || 'About CoVision Infotech',
      description: page?.seo?.metaDescription || page?.summary,
      pathname: '/about',
      seo: page?.seo,
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: AboutPage,
})

function AboutPage() {
  const { chrome, page, faqs, services, cmsUnavailable } = Route.useLoaderData()
  const [faqQuery, setFaqQuery] = useState('')
  const [faqCategory, setFaqCategory] = useState<string>('all')
  const [openFaqId, setOpenFaqId] = useState<string | number | null>(faqs[0]?.id ?? null)
  const publicMediaBaseUrl = chrome.publicMediaBaseUrl

  const firstHeroParsed =
    Array.isArray(page?.sections) && page.sections[0]
      ? PageBuilderBlockSchema.safeParse(page.sections[0])
      : null
  const heroBlock =
    firstHeroParsed?.success && firstHeroParsed.data.blockType === 'hero'
      ? firstHeroParsed.data
      : null

  const aboutData = parseAboutVisionMissionValues(page?.sections)

  const faqJsonLd =
    faqs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: extractPlainTextFromLexicalNode(f.answer?.root) || f.question,
            },
          })),
        }
      : null

  const filteredFaqs = faqs.filter((f) => {
    const matchesCat = faqCategory === 'all' || f.category === faqCategory
    const plainAns = extractPlainTextFromLexicalNode(f.answer?.root).toLowerCase()
    const matchesQuery =
      !faqQuery.trim() ||
      f.question.toLowerCase().includes(faqQuery.toLowerCase()) ||
      plainAns.includes(faqQuery.toLowerCase())
    return matchesCat && matchesQuery
  })

  return (
    <div className="w-full overflow-x-clip bg-paper text-ink font-inter-tight">
      {cmsUnavailable ? (
        <div className="mx-auto max-w-7xl px-4 pt-24">
          <CmsErrorBanner />
        </div>
      ) : null}
      {faqJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(faqJsonLd) }}
        />
      ) : null}

      <PageHeroBanner
        eyebrow={heroBlock?.eyebrow || 'About CoVision Infotech'}
        headline={
          heroBlock?.headline || page?.title || 'Engineering Living Technology. Where AI Converges.'
        }
        subheadline={heroBlock?.subheadline || page?.summary}
        heroMedia={heroBlock?.media}
        publicMediaBaseUrl={publicMediaBaseUrl}
        canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Company' }]}
        tone="dark"
        layoutVariant="hero-overlay-left"
      />

      {/* Corporate Identity, Elevated Vision/Mission & 6 Core Values */}
      <section id="about-us" className="py-20 md:py-28 bg-paper-deep border-b border-ink-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-14">
            <SectionEyebrow number="01" label="Corporate Identity & Leadership" tone="dark" className="mb-6" />
            <h2 className="font-bricolage text-4xl sm:text-6xl font-semibold text-ink tracking-[-0.03em] leading-[1.02]">
              About{' '}
              <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#7CD5C7]">
                CoVision Infotech.
              </span>
            </h2>
            <p className="mt-4 text-base sm:text-lg text-neutral-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              {sanitizePublicClaimText(page?.summary) ||
                'Full-cycle software engineering, modern cloud foundations and practical AI platforms built to deliver measurable business value.'}
            </p>
          </div>

          {aboutData ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <motion.article
                  initial={{ opacity: 0, x: -24 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.08 }}
                  transition={{ duration: 0.5 }}
                  className="bg-white dark:bg-[#1C2541] rounded-3xl p-8 sm:p-10 stripe-card"
                >
                  <div className="text-xs font-mono font-bold uppercase tracking-[0.16em] text-[#0052cb] dark:text-[#7CD5C7]">
                    Our Vision
                  </div>
                  <h3 className="font-bricolage text-2xl font-bold text-slate-900 dark:text-white mt-1">
                    {sanitizePublicClaimText(aboutData.visionTitle).replace(/^Our Vision\s*[—–-]\s*/i, '')}
                  </h3>
                  <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                    {sanitizePublicClaimText(aboutData.visionBody)}
                  </p>
                  <div className="mt-5 pt-4 border-t border-slate-100 dark:border-[#3A506B]/65 font-editorial italic text-sm text-slate-600 dark:text-slate-300">
                    &ldquo;Sustainable, socially responsible, and commercially enduring enterprise transformation.&rdquo;
                  </div>
                </motion.article>

                <motion.article
                  initial={{ opacity: 0, x: 24 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.08 }}
                  transition={{ duration: 0.5 }}
                  className="bg-white dark:bg-[#1C2541] rounded-3xl p-8 sm:p-10 stripe-card"
                >
                  <div className="text-xs font-mono font-bold uppercase tracking-[0.16em] text-[#0052cb] dark:text-[#7CD5C7]">
                    Our Mission
                  </div>
                  <h3 className="font-bricolage text-2xl font-bold text-slate-900 dark:text-white mt-1">
                    {sanitizePublicClaimText(aboutData.missionTitle).replace(/^Our Mission\s*[—–-]\s*/i, '')}
                  </h3>
                  <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                    {sanitizePublicClaimText(aboutData.missionBody)}
                  </p>
                  <div className="mt-5 pt-4 border-t border-slate-100 dark:border-[#3A506B]/65 font-editorial italic text-sm text-slate-600 dark:text-slate-300">
                    &ldquo;Technology and creativity should act as agile catalysts — never operational friction.&rdquo;
                  </div>
                </motion.article>
              </div>

              {aboutData.values.length > 0 ? (
                <div className="mt-16">
                  <div className="text-center max-w-xl mx-auto mb-10">
                    <h3 className="font-bricolage text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                      {sanitizePublicClaimText(aboutData.valuesHeading)}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-300 mt-1">
                      Principles guiding every architecture review, sprint cadence, and deployment.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {aboutData.values.map((val, idx) => (
                      <motion.article
                        key={`${sanitizePublicClaimText(val.title)}-${idx}`}
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.08 }}
                        transition={{ duration: 0.45, delay: idx * 0.06 }}
                        className="bg-white dark:bg-[#1C2541] p-6 sm:p-7 rounded-3xl stripe-card"
                      >
                        <span className="block font-mono text-[0.6875rem] font-semibold tracking-wider text-[#0052cb] dark:text-[#7CD5C7] mb-3">
                          0{idx + 1}
                        </span>
                        <h4 className="font-bricolage text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                          {sanitizePublicClaimText(val.title)}
                        </h4>
                        <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {sanitizePublicClaimText(val.desc)}
                        </p>
                      </motion.article>
                    ))}
                  </div>

                  <div className="mt-12 text-center">
                    <SmartLink
                      href="/contact"
                      className="group inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#0052cb] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B] font-semibold text-xs sm:text-sm shadow-md hover:bg-[#003da8] dark:hover:bg-[#91DFD3] transition-all"
                    >
                      <span>Speak With Our Leadership Team</span>
                      <HoverArrow />
                    </SmartLink>
                  </div>
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      </section>

      {/* Searchable & Filterable FAQ Accordion matching Original FaqSection */}
      {faqs.length > 0 ? (
        <section id="faq" className="scroll-mt-24 py-20 md:py-24 bg-white dark:bg-[#1C2541] border-b border-ink-line">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <div className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#0052cb] dark:text-[#7CD5C7] mb-3">
                Clear Answers for Decision Makers
              </div>
              <h2 className="font-bricolage text-3xl sm:text-5xl font-bold text-slate-900 dark:text-white tracking-[-0.03em]">
                Frequently Asked{' '}
                <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#7CD5C7]">
                  Questions
                </span>
              </h2>
              <p className="mt-4 text-base text-slate-600 dark:text-slate-300">
                Straightforward answers covering how we partner, protect your intellectual property,
                and deliver lasting value.
              </p>

              <div className="mt-8 relative max-w-xl mx-auto">
                <Search
                  className="w-5 h-5 text-slate-500 dark:text-slate-300 absolute left-4 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={faqQuery}
                  onChange={(e) => setFaqQuery(e.target.value)}
                  aria-label="Search frequently asked questions"
                  placeholder="Search questions by keyword..."
                  className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-slate-50 dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 text-base sm:text-sm text-slate-800 dark:text-white placeholder-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0052cb] dark:focus:ring-[#7CD5C7]/45 focus:bg-white dark:focus:bg-[#3A506B] transition-all"
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                {(['all', ...Array.from(new Set(faqs.map((f) => f.category || 'general')))] as const).map(
                  (cat) => {
                    const catLabel =
                      cat === 'all'
                        ? 'All'
                        : cat === 'general'
                          ? 'General'
                          : cat === 'services'
                            ? 'Services'
                            : cat === 'products'
                              ? 'SaaS Products'
                              : cat === 'security'
                                ? 'Security & Privacy'
                                : cat === 'pricing'
                                  ? 'Commercial & Process'
                                  : cat
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setFaqCategory(cat)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          faqCategory === cat
                            ? 'bg-[#0052cb] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B] shadow-sm dark:shadow-none'
                            : 'bg-slate-100 dark:bg-[#1C2541] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#3A506B]'
                        }`}
                      >
                        {catLabel}
                      </button>
                    )
                  },
                )}
              </div>
            </div>

            <div className="mt-10 space-y-4">
              {filteredFaqs.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-slate-50 dark:bg-[#0B132B]/70 p-8 text-center space-y-3">
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    No frequently asked questions match your current search or category filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setFaqCategory('all')
                      setFaqQuery('')
                    }}
                    className="inline-flex items-center justify-center rounded-lg bg-[#0052cb] dark:bg-[#7CD5C7] px-4 py-2 text-xs font-semibold text-white dark:text-[#0B132B] hover:bg-[#003da8] dark:hover:bg-[#91DFD3] transition-colors cursor-pointer"
                  >
                    Show All Questions
                  </button>
                </div>
              ) : null}
              {filteredFaqs.map((faq) => {
                const isOpen = openFaqId === faq.id
                return (
                  <div
                    key={String(faq.id)}
                    className="rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 overflow-hidden bg-white dark:bg-[#1C2541] shadow-xs"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="w-full p-5 sm:p-6 text-left flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-[#3A506B] transition-colors cursor-pointer"
                    >
                      <span className="font-bricolage text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                        {faq.question}
                      </span>
                      <div
                        className={`p-1.5 rounded-full transition-transform duration-200 shrink-0 ${
                          isOpen
                            ? 'rotate-180 bg-blue-50 dark:bg-white/[0.08] text-[#0052cb] dark:text-slate-200'
                            : 'bg-slate-100 dark:bg-[#3A506B]/50 text-slate-500 dark:text-slate-300'
                        }`}
                      >
                        <ChevronDown className="w-4 h-4" aria-hidden="true" />
                      </div>
                    </button>

                    {isOpen && faq.answer ? (
                      <div className="px-5 sm:px-6 pb-6 border-t border-slate-100 dark:border-[#3A506B]/65 pt-4 text-sm text-neutral-600 dark:text-slate-300">
                        <LexicalRenderer content={faq.answer} />
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      ) : null}

      <AboutGovernanceSection companyInfo={chrome.companyInfo} />

      <ArchitecturalContactSection
        companyInfo={chrome.companyInfo}
        services={services}
        sectionNumber="05"
      />
    </div>
  )
}
