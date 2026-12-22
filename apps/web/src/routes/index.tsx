import { createFileRoute } from '@tanstack/react-router'
import { isPubliclyRenderable, serializeJsonLdSafe } from '@covision/shared'
import { ArchitecturalContactSection } from '../components/contact/ArchitecturalContactSection'
import { EngineeringSynergySection } from '../components/home/EngineeringSynergySection'
import { HeroEditorialLight } from '../components/home/HeroEditorialLight'
import { HomeInsightsSection } from '../components/home/HomeInsightsSection'
import { LivingTechnologySection } from '../components/home/LivingTechnologySection'
import { OurWorkSpotlightSection } from '../components/home/OurWorkSpotlightSection'
import { PracticePortfoliosSection } from '../components/home/PracticePortfoliosSection'
import { WhyChooseUsSection } from '../components/home/WhyChooseUsSection'
import { SaaSProductShowcaseSection } from '../components/shared/SaaSProductShowcaseSection'
import { CmsErrorBanner } from '../components/ui/CmsStates'
import {
  parseLivingTechFromSections,
  parseSynergyFromSections,
  parseWhyChooseUsFromSections,
} from '../lib/cms-section-adapters'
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
  const synergyData = parseSynergyFromSections(homeSections)
  const whyChooseUsData = parseWhyChooseUsFromSections(homeSections)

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

      {/* 2 & 3. Hero (Plain-Language Positioning + 5 Buyer Paths) & Trust Strip */}
      <HeroEditorialLight
        homepage={homepage}
        heroMedia={heroMedia}
        publicMediaBaseUrl={publicMediaBaseUrl}
        services={featuredServices}
        verifiedStats={verifiedStats}
      />

      {/* 4. What We Do — Core Outcome-Focused Service Lines */}
      <PracticePortfoliosSection
        services={featuredServices}
        publicMediaBaseUrl={publicMediaBaseUrl}
        sectionNumber="01"
      />

      {/* 5. Featured Products — Interactive SaaS Workbench with Maturity Statuses */}
      <SaaSProductShowcaseSection
        products={products}
        publicMediaBaseUrl={publicMediaBaseUrl}
        sectionNumber="02"
        compactOnHome
      />

      {/* 6. How We Deliver — Living Technology Philosophy, 6-Stage Lifecycle & AI Studios */}
      <LivingTechnologySection data={livingTechData} />

      <EngineeringSynergySection
        data={synergyData}
        publicMediaBaseUrl={publicMediaBaseUrl}
      />

      {/* 7. Selected Work — Representative Case Studies (Anonymised Under NDA) */}
      <OurWorkSpotlightSection
        caseStudies={caseStudies}
        publicMediaBaseUrl={publicMediaBaseUrl}
      />

      {/* 8. Why CoVision — Calm Differentiators */}
      <WhyChooseUsSection data={whyChooseUsData} sectionNumber="03" />

      {/* 9. Insights — Published Articles & Practical Engineering Resources */}
      <HomeInsightsSection
        posts={recentPosts}
        publicMediaBaseUrl={publicMediaBaseUrl}
        sectionNumber="04"
      />

      {/* 10. Final CTA & Global Consultation Section */}
      <ArchitecturalContactSection
        companyInfo={chrome.companyInfo}
        services={services}
        sectionNumber="05"
      />
    </div>
  )
}
