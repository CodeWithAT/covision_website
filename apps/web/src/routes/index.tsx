import { createFileRoute } from '@tanstack/react-router'
import { isPubliclyRenderable, serializeJsonLdSafe } from '@covision/shared'
import { HeroEditorialLight } from '../components/home/HeroEditorialLight'
import { HomeInsightsSection } from '../components/home/HomeInsightsSection'
import { LivingTechnologySection } from '../components/home/LivingTechnologySection'
import { OurWorkSpotlightSection } from '../components/home/OurWorkSpotlightSection'
import { PracticePortfoliosSection } from '../components/home/PracticePortfoliosSection'
import { ContinueExploringStrip } from '../components/shared/ContinueExploringStrip'
import { SaaSProductShowcaseSection } from '../components/shared/SaaSProductShowcaseSection'
import { CmsErrorBanner } from '../components/ui/CmsStates'
import { HoverArrow } from '../components/ui/HoverArrow'
import { SmartLink } from '../components/ui/SmartLink'
import { parseLivingTechFromSections } from '../lib/cms-section-adapters'
import { resolveMediaUrl, resolvePublicMediaBaseUrl } from '../lib/media-url'
import {
  buildHeadMeta,
  buildOrganizationSchema,
  buildWebPageSchema,
  buildWebSiteSchema,
  resolveCanonicalBaseUrl,
} from '../lib/seo'
import { getHomepageBundleFn } from '../server/cms/chrome-fn'

export const Route = createFileRoute('/')({
  loader: () => getHomepageBundleFn(),
  head: ({ loaderData }) => {
    const homepage = loaderData?.homepage
    const chrome = loaderData?.chrome
    const seoResult = buildHeadMeta({
      title: homepage?.seo?.metaTitle || homepage?.heroHeadline || 'Living Technology for Modern Enterprises',
      description: homepage?.seo?.metaDescription || homepage?.heroSubheadline,
      pathname: '/',
      seo: homepage?.seo,
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
    })
    return {
      meta: seoResult.meta,
      links: seoResult.links,
    }
  },
  component: HomePage,
})

function HomePage() {
  const data = Route.useLoaderData()
  const {
    homepage,
    homePageDoc,
    heroMedia,
    services,
    products,
    caseStudies,
    statistics,
    recentPosts,
    chrome,
    cmsUnavailable,
  } = data
  const publicMediaBaseUrl = chrome.publicMediaBaseUrl

  const featuredServices =
    Array.isArray(homepage?.featuredServices) && homepage.featuredServices.length > 0
      ? homepage.featuredServices.filter(
          (item): item is (typeof services)[number] =>
            Boolean(item) && typeof item === 'object' && 'slug' in item && isPubliclyRenderable(item),
        )
      : services

  const verifiedStats = statistics.filter((s) =>
    isPubliclyRenderable(s, { requireVerified: true }),
  )

  const homeSections =
    Array.isArray(homepage?.sections) && homepage.sections.length > 0
      ? homepage.sections
      : homePageDoc?.sections || []

  const livingTechData = parseLivingTechFromSections(homeSections)

  const canonicalBase = resolveCanonicalBaseUrl(chrome.globalSeo)
  const logoUrl = resolveMediaUrl(chrome.websiteSettings?.brandLogo, publicMediaBaseUrl)

  const homeJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema({
        siteName: chrome.websiteSettings?.siteName,
        companyInfo: chrome.companyInfo,
        canonicalBaseUrl: canonicalBase,
        logoUrl,
      }),
      buildWebSiteSchema({
        siteName: chrome.websiteSettings?.siteName,
        canonicalBaseUrl: canonicalBase,
        description:
          homepage?.heroSubheadline || chrome.globalSeo?.defaultMetaDescription || undefined,
      }),
      buildWebPageSchema({
        includeContext: false,
        name:
          homepage?.seo?.metaTitle ||
          homepage?.heroHeadline ||
          'CoVision Infotech — Living Technology for Modern Enterprises',
        description:
          homepage?.seo?.metaDescription ||
          homepage?.heroSubheadline ||
          chrome.globalSeo?.defaultMetaDescription,
        pathname: '/',
        canonicalBaseUrl: canonicalBase,
        dateModified: homepage?.updatedAt || homePageDoc?.updatedAt,
      }),
    ],
  }

  return (
    <div className="w-full overflow-x-clip bg-paper text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(homeJsonLd) }}
      />
      {cmsUnavailable ? (
        <div className="mx-auto max-w-7xl px-4 pt-24">
          <CmsErrorBanner />
        </div>
      ) : null}

      {/* 1. Full-Bleed Minimal Editorial Hero */}
      <HeroEditorialLight
        homepage={homepage}
        heroMedia={heroMedia}
        publicMediaBaseUrl={publicMediaBaseUrl}
        services={featuredServices}
        verifiedStats={verifiedStats}
      />

      {/* Minimal Recently Viewed Bar (Zero Icons, High-Trust Continuity) */}
      <ContinueExploringStrip variant="bar" contextTitle="Recently Viewed" />

      {/* 2. Core Capabilities */}
      <PracticePortfoliosSection
        services={featuredServices}
        publicMediaBaseUrl={publicMediaBaseUrl}
      />

      {/* 3. Enterprise Software Platforms */}
      <SaaSProductShowcaseSection
        products={products}
        publicMediaBaseUrl={publicMediaBaseUrl}
        compactOnHome
      />

      {/* 4. How We Work — Delivery & Governance Pillars */}
      <LivingTechnologySection data={livingTechData} />

      {/* 5. Selected Work */}
      <OurWorkSpotlightSection
        caseStudies={caseStudies}
        publicMediaBaseUrl={publicMediaBaseUrl}
      />

      {/* 6. Engineering Insights */}
      <HomeInsightsSection
        posts={recentPosts}
        publicMediaBaseUrl={publicMediaBaseUrl}
      />

      {/* 7. Calm Executive Call-to-Action Band */}
      <section className="section-y bg-[#0B132B] text-white font-inter-tight">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-3">
            <h2 className="font-bricolage text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-white leading-tight">
              Ready to move your next initiative forward?
            </h2>
            <p className="text-base text-slate-300 leading-relaxed">
              Speak directly with our architects and engineering leads about your software, AI, or platform goals.
            </p>
          </div>
          <SmartLink
            href="/contact"
            className="group shrink-0 inline-flex items-center justify-center gap-2.5 rounded-md bg-[#0052cb] hover:bg-[#003da8] dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] px-7 py-3.5 text-sm font-semibold text-white dark:text-[#0B132B] transition-colors self-start lg:self-auto"
          >
            <span>Talk to Us</span>
            <HoverArrow />
          </SmartLink>
        </div>
      </section>
    </div>
  )
}
