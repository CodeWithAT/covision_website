import { useMemo, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { motion } from 'framer-motion'
import { serializeJsonLdSafe } from '@covision/shared'
import { ArchitecturalContactSection } from '../components/contact/ArchitecturalContactSection'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { CaseStudiesSection } from '../components/shared/CaseStudiesSection'
import { EngineeringCapabilitiesBand } from '../components/shared/EngineeringCapabilitiesBand'
import { CmsEmptyState, CmsErrorBanner } from '../components/ui/CmsStates'
import { CtaPill } from '../components/ui/CtaPill'
import { HoverArrow } from '../components/ui/HoverArrow'
import { SafeMediaImage } from '../components/ui/SafeMediaImage'
import { SectionEyebrow } from '../components/ui/SectionEyebrow'
import { SmartLink } from '../components/ui/SmartLink'
import { anonymizePendingCaseStudy, filterPublicTechnologies } from '../lib/credibility-governance'
import { getBalancedGridClass } from '../lib/layout-grid'
import { resolvePublicMediaBaseUrl } from '../lib/media-url'
import { buildHeadMeta, buildWebPageSchema, resolveCanonicalBaseUrl } from '../lib/seo'
import {
  fetchMediaAssetByFilename,
  fetchPublishedCaseStudies,
  fetchPublishedServices,
  fetchPublishedTechnologies,
  fetchSiteChromeGlobals,
} from '../server/cms/content-api'

const getCaseStudiesIndexFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [chrome, studiesRes, servicesRes, techRes, bannerAsset] = await Promise.all([
    fetchSiteChromeGlobals(),
    fetchPublishedCaseStudies(),
    fetchPublishedServices(),
    fetchPublishedTechnologies(),
    fetchMediaAssetByFilename('images_banners_case_studies_banner_4k.webp'),
  ])
  return {
    chrome,
    caseStudies: studiesRes.caseStudies,
    services: servicesRes.services,
    technologies: techRes.technologies,
    bannerAsset,
    cmsUnavailable: chrome.cmsUnavailable || studiesRes.cmsUnavailable,
  }
})

export const Route = createFileRoute('/case-studies/')({
  loader: () => getCaseStudiesIndexFn(),
  head: ({ loaderData }) => {
    const chrome = loaderData?.chrome
    const seo = buildHeadMeta({
      title: 'Client Case Studies & Business Outcomes — CoVision Infotech',
      description:
        'Explore real business transformations, faster customer experiences, and measurable outcomes delivered by CoVision Infotech.',
      pathname: '/case-studies',
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: CaseStudiesIndexPage,
})

function CaseStudiesIndexPage() {
  const { chrome, caseStudies, services, technologies, bannerAsset, cmsUnavailable } =
    Route.useLoaderData()
  const publicMediaBaseUrl = chrome.publicMediaBaseUrl
  const [activeIndustry, setActiveIndustry] = useState<string>('all')

  const hasFeaturedShowcase = caseStudies.length > 3
  const directorySectionNumber = hasFeaturedShowcase ? '02' : '01'
  const capabilitiesSectionNumber =
    caseStudies.length === 0 ? '01' : hasFeaturedShowcase ? '03' : '02'
  const contactSectionNumber =
    caseStudies.length === 0 ? '02' : hasFeaturedShowcase ? '04' : '03'

  const industries = useMemo(() => {
    const seen = new Set<string>()
    caseStudies.forEach((cs) => {
      const label = anonymizePendingCaseStudy(cs).industryLabel
      if (label) seen.add(label)
    })
    return ['all', ...Array.from(seen)]
  }, [caseStudies])

  const filteredCaseStudies = useMemo(() => {
    if (activeIndustry === 'all') return caseStudies
    return caseStudies.filter((cs) => anonymizePendingCaseStudy(cs).industryLabel === activeIndustry)
  }, [caseStudies, activeIndustry])

  const caseStudiesJsonLd = buildWebPageSchema({
    type: 'CollectionPage',
    name: 'Client Case Studies & Business Outcomes — CoVision Infotech',
    description: 'Explore real business transformations and measurable outcomes delivered by CoVision Infotech.',
    pathname: '/case-studies',
    canonicalBaseUrl: resolveCanonicalBaseUrl(chrome.globalSeo),
  })

  return (
    <div className="w-full overflow-x-clip bg-white dark:bg-[#0B132B] text-[#0A1628] dark:text-slate-100 font-inter-tight">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(caseStudiesJsonLd) }}
      />
      {cmsUnavailable ? (
        <div className="mx-auto max-w-7xl px-4 pt-24">
          <CmsErrorBanner />
        </div>
      ) : null}

      <PageHeroBanner
        eyebrow="Our Work & Client Impact"
        headline="Real Solutions. Measurable Business Impact."
        subheadline="Discover how we help retail, financial, and enterprise organizations modernize core platforms, delight customers, and scale reliably."
        heroMedia={bannerAsset}
        publicMediaBaseUrl={publicMediaBaseUrl}
        canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Our Work' }]}
        tone="dark"
        layoutVariant="hero-overlay-left"
      />

      {/* EPAM-Style Directory Grid + Optional Featured Showcase (avoids duplicating 3 studies back-to-back) */}
      {caseStudies.length > 0 ? (
        <>
          {hasFeaturedShowcase ? (
            <CaseStudiesSection
              caseStudies={caseStudies}
              publicMediaBaseUrl={publicMediaBaseUrl}
              sectionNumber="01"
            />
          ) : null}

          {/* Full Directory Grid for Quick Scanning */}
          <section className="section-y bg-[#F8FAFC] dark:bg-[#0B132B] border-t border-slate-200/80 dark:border-[#3A506B]/85">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div className="max-w-2xl">
                  <SectionEyebrow
                    number={directorySectionNumber}
                    label="All Featured Stories"
                    tone="dark"
                    className="mb-4"
                  />
                  <h2 className="font-bricolage text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#0A1628] dark:text-white">
                    Browse Every Client{' '}
                    <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#7CD5C7]">
                      Transformation
                    </span>
                  </h2>
                  <p className="mt-3 text-base text-[#425466] dark:text-slate-300">
                    Explore the business challenges we solved, how our engineering pods delivered, and the representative outcomes achieved in production.
                  </p>
                </div>

                {/* EPAM Industry Sector Filter Tabs */}
                {industries.length > 2 ? (
                  <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-white dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 shadow-2xs">
                    {industries.map((industry) => {
                      const isSelected = activeIndustry === industry
                      return (
                        <button
                          key={industry}
                          type="button"
                          onClick={() => setActiveIndustry(industry)}
                          className={`relative px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                            isSelected ? 'text-white dark:text-[#0B132B]' : 'text-[#425466] dark:text-slate-300 hover:text-[#0A1628] dark:hover:text-[#7CD5C7]'
                          }`}
                        >
                          {isSelected ? (
                            <motion.span
                              layoutId="cs-hub-industry-pill"
                              className="absolute inset-0 rounded-xl bg-[#0052cb] dark:bg-[#7CD5C7]"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            />
                          ) : null}
                          <span className="relative z-10">
                            {industry === 'all' ? 'All Industries' : industry}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                ) : null}
              </div>

              <div
                className={`grid ${getBalancedGridClass(filteredCaseStudies.length, 3)} ${
                  filteredCaseStudies.length === 1 ? 'max-w-2xl' : ''
                } gap-6`}
              >
                {filteredCaseStudies.map((cs) => {
                  const safeStudy = anonymizePendingCaseStudy(cs)
                  const techNames = filterPublicTechnologies(cs.technologies)
                    .filter((t): t is Exclude<typeof t, string | number> => Boolean(t) && typeof t === 'object' && 'name' in t)
                    .slice(0, 3)
                    .map((t) => t.name)
                  return (
                    <SmartLink
                      key={cs.slug}
                      href={`/case-studies/${cs.slug}`}
                      className="group rounded-2xl bg-white dark:bg-[#1C2541] stripe-card overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative h-52 overflow-hidden bg-[#0A1628]">
                          <SafeMediaImage
                            media={cs.coverImage}
                            publicMediaBaseUrl={publicMediaBaseUrl}
                            fallbackAlt={safeStudy.title}
                            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                          />
                        </div>
                        <div className="p-6 sm:p-7 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[0.6875rem] font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-[#7CD5C7]">
                              {safeStudy.industryLabel}
                            </span>
                            {safeStudy.metricValue ? (
                              <span className="rounded-md bg-blue-50 dark:bg-[#3A506B]/45 border border-blue-100 dark:border-[#3A506B]/85 px-2 py-0.5 text-[0.6875rem] font-semibold text-[#0052cb] dark:text-slate-200">
                                {safeStudy.metricValue}
                              </span>
                            ) : null}
                          </div>
                          <div className="text-[0.6875rem] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-300">
                            {safeStudy.clientName}
                          </div>
                          <h3 className="font-bricolage text-xl font-bold text-[#0A1628] dark:text-white group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors leading-snug">
                            {safeStudy.title}
                          </h3>
                          <p className="text-sm text-[#425466] dark:text-slate-300 line-clamp-3 leading-relaxed">
                            {safeStudy.summary}
                          </p>
                          {techNames.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {techNames.map((name) => (
                                <span
                                  key={name}
                                  className="px-2.5 py-0.5 rounded-md bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 text-[0.6875rem] font-medium text-slate-700 dark:text-slate-200"
                                >
                                  {name}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </div>

                      <div className="px-6 sm:px-7 py-4 border-t border-dashed border-slate-200 dark:border-[#3A506B]/85 flex items-center justify-between text-xs font-semibold text-[#0052cb] dark:text-slate-200">
                        <span>Read Full Story</span>
                        <HoverArrow />
                      </div>
                    </SmartLink>
                  )
                })}
              </div>
            </div>
          </section>
        </>
      ) : (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
          <CmsEmptyState
            badge="Case Studies"
            title="Case Studies Coming Soon"
            description="Request a private walkthrough of relevant projects with our senior team."
            action={
              <CtaPill href="/contact?service=Case+Study+Inquiry" variant="brand">
                Talk to Our Team
              </CtaPill>
            }
          />
        </div>
      )}

      <EngineeringCapabilitiesBand
        services={services}
        technologies={technologies}
        sectionNumber={capabilitiesSectionNumber}
        contextLabel="Engineering Excellence & Delivery Rigor"
      />

      <ArchitecturalContactSection
        companyInfo={chrome.companyInfo}
        services={services}
        defaultService="Case Study & Project Consultation"
        sectionNumber={contactSectionNumber}
      />
    </div>
  )
}
