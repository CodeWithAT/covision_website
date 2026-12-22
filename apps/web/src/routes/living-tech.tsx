import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { PageBuilderBlockSchema, serializeJsonLdSafe } from '@covision/shared'
import { ArchitecturalContactSection } from '../components/contact/ArchitecturalContactSection'
import { EngineeringSynergySection } from '../components/home/EngineeringSynergySection'
import { LivingTechnologySection } from '../components/home/LivingTechnologySection'
import { WhyChooseUsSection } from '../components/home/WhyChooseUsSection'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { DigitalInnovationStudiosSection } from '../components/shared/DigitalInnovationStudiosSection'
import { EngineeringCapabilitiesBand } from '../components/shared/EngineeringCapabilitiesBand'
import { IndustryFootprintSection } from '../components/shared/IndustryFootprintSection'
import { TechStackMatrixSection } from '../components/shared/TechStackMatrixSection'
import { CmsErrorBanner } from '../components/ui/CmsStates'
import {
  parseLivingTechFromSections,
  parseSynergyFromSections,
  parseWhyChooseUsFromSections,
} from '../lib/cms-section-adapters'
import { resolvePublicMediaBaseUrl } from '../lib/media-url'
import { buildHeadMeta, buildWebPageSchema, resolveCanonicalBaseUrl } from '../lib/seo'
import {
  fetchPublishedHomepageGlobal,
  fetchPublishedIndustries,
  fetchPublishedPageBySlug,
  fetchPublishedServices,
  fetchPublishedTechnologies,
  fetchSiteChromeGlobals,
} from '../server/cms/content-api'

const getLivingTechFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [chrome, pageRes, industriesRes, techRes, homepageRes, servicesRes] = await Promise.all([
    fetchSiteChromeGlobals(),
    fetchPublishedPageBySlug('living-tech'),
    fetchPublishedIndustries(),
    fetchPublishedTechnologies(),
    fetchPublishedHomepageGlobal(),
    fetchPublishedServices(),
  ])
  return {
    chrome,
    page: pageRes.page,
    industries: industriesRes.industries,
    technologies: techRes.technologies,
    homepage: homepageRes.homepage,
    services: servicesRes.services,
    cmsUnavailable: chrome.cmsUnavailable || pageRes.cmsUnavailable || industriesRes.cmsUnavailable,
  }
})

export const Route = createFileRoute('/living-tech')({
  loader: () => getLivingTechFn(),
  head: ({ loaderData }) => {
    const page = loaderData?.page
    const chrome = loaderData?.chrome
    const seo = buildHeadMeta({
      title: page?.seo?.metaTitle || page?.title || 'Living Technology Philosophy',
      description: page?.seo?.metaDescription || page?.summary,
      pathname: '/living-tech',
      seo: page?.seo,
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: LivingTechPage,
})

function LivingTechPage() {
  const { chrome, page, industries, technologies, homepage, services, cmsUnavailable } =
    Route.useLoaderData()
  const publicMediaBaseUrl = chrome.publicMediaBaseUrl

  const firstHeroParsed =
    Array.isArray(page?.sections) && page.sections[0]
      ? PageBuilderBlockSchema.safeParse(page.sections[0])
      : null
  const heroBlock =
    firstHeroParsed?.success && firstHeroParsed.data.blockType === 'hero'
      ? firstHeroParsed.data
      : null

  const livingTechData = parseLivingTechFromSections(page?.sections)
  const synergyData = parseSynergyFromSections(homepage?.sections)
  const whyChooseUsData = parseWhyChooseUsFromSections(homepage?.sections)

  const livingTechJsonLd = buildWebPageSchema({
    name: page?.title || 'Living Technology Philosophy',
    description: page?.summary || 'Adaptive software architecture and engineering lifecycle by CoVision Infotech.',
    pathname: '/living-tech',
    canonicalBaseUrl: resolveCanonicalBaseUrl(chrome.globalSeo),
    dateModified: page?.updatedAt,
  })

  return (
    <div className="w-full overflow-x-clip bg-paper text-ink font-inter-tight">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(livingTechJsonLd) }}
      />
      {cmsUnavailable ? (
        <div className="mx-auto max-w-7xl px-4 pt-24">
          <CmsErrorBanner />
        </div>
      ) : null}

      <PageHeroBanner
        eyebrow={heroBlock?.eyebrow || 'Living Technology Philosophy'}
        headline={
          heroBlock?.headline || page?.title || 'Living Technology: Architecture & Delivery Framework'
        }
        subheadline={heroBlock?.subheadline || page?.summary}
        heroMedia={heroBlock?.media}
        publicMediaBaseUrl={publicMediaBaseUrl}
        canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Our Work', href: '/case-studies' },
          { label: 'Living Technology' },
        ]}
        tone="dark"
        layoutVariant="hero-overlay-left"
      />

      {/* Original Two-Column Manifesto & Convergence Trio */}
      <LivingTechnologySection data={livingTechData} showLink={false} variant="light" />

      {/* Globant-Inspired Digital Innovation Studios & Responsible AI Hub */}
      <DigitalInnovationStudiosSection
        sectionNumber="02"
        defaultMode="studios"
        contextLabel="Living Innovation Engine"
      />

      {/* AI-Accelerated Delivery Lifecycle */}
      <EngineeringSynergySection
        data={synergyData}
        publicMediaBaseUrl={publicMediaBaseUrl}
      />

      {/* Original Dark Obsidian Vertical-Tab Industry Architecture */}
      <IndustryFootprintSection industries={industries} sectionNumber="03" />

      {/* EPAM-Style Engineering Capabilities & Automated Quality Gates */}
      <EngineeringCapabilitiesBand
        services={services}
        technologies={technologies}
        sectionNumber="04"
        contextLabel="EngX Standards & Automated Quality"
      />

      {/* Why Choose Us Marquee Edge */}
      <WhyChooseUsSection data={whyChooseUsData} sectionNumber="05" />

      {/* Verified Production Ecosystem Matrix */}
      <TechStackMatrixSection technologies={technologies} sectionNumber="06" />

      {/* Consultation & Global Delivery Section */}
      <ArchitecturalContactSection
        companyInfo={chrome.companyInfo}
        services={services}
        sectionNumber="07"
      />
    </div>
  )
}
