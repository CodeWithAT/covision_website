import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { isPubliclyRenderable, serializeJsonLdSafe } from '@covision/shared'
import { ArchitecturalContactSection } from '../components/contact/ArchitecturalContactSection'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { CaseStudiesSection } from '../components/shared/CaseStudiesSection'
import { EngineeringCapabilitiesBand } from '../components/shared/EngineeringCapabilitiesBand'
import { EnterpriseCredibilityBand } from '../components/shared/EnterpriseCredibilityBand'
import { PillarClientsSection } from '../components/shared/PillarClientsSection'
import { TestimonialsAndProofSection } from '../components/shared/TestimonialsAndProofSection'
import { CmsEmptyState, CmsErrorBanner } from '../components/ui/CmsStates'
import { CtaPill } from '../components/ui/CtaPill'
import { resolvePublicMediaBaseUrl } from '../lib/media-url'
import { buildHeadMeta, buildWebPageSchema, resolveCanonicalBaseUrl } from '../lib/seo'
import {
  fetchMediaAssetByFilename,
  fetchPublishedCaseStudies,
  fetchPublishedClients,
  fetchPublishedServices,
  fetchPublishedStatistics,
  fetchPublishedTechnologies,
  fetchPublishedTestimonials,
  fetchSiteChromeGlobals,
} from '../server/cms/content-api'

const getClientsPageFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [
    chrome,
    clientsRes,
    studiesRes,
    testimonialsRes,
    statsRes,
    servicesRes,
    techRes,
    bannerAsset,
  ] = await Promise.all([
    fetchSiteChromeGlobals(),
    fetchPublishedClients(),
    fetchPublishedCaseStudies(),
    fetchPublishedTestimonials(),
    fetchPublishedStatistics(),
    fetchPublishedServices(),
    fetchPublishedTechnologies(),
    fetchMediaAssetByFilename('images_banners_case_studies_banner_4k.webp'),
  ])
  return {
    chrome,
    clients: clientsRes.clients,
    caseStudies: studiesRes.caseStudies,
    testimonials: testimonialsRes.testimonials,
    statistics: statsRes.statistics,
    services: servicesRes.services,
    technologies: techRes.technologies,
    bannerAsset,
    cmsUnavailable: chrome.cmsUnavailable,
  }
})

export const Route = createFileRoute('/clients')({
  loader: () => getClientsPageFn(),
  head: ({ loaderData }) => {
    const chrome = loaderData?.chrome
    const seo = buildHeadMeta({
      title: 'Client Impact & Representative Case Studies',
      description:
        'Enterprise sector coverage, architecture case studies, and engineering delivery capabilities managed with explicit claim review.',
      pathname: '/clients',
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: ClientsPage,
})

function ClientsPage() {
  const {
    chrome,
    clients,
    caseStudies,
    testimonials,
    statistics,
    services,
    technologies,
    bannerAsset,
    cmsUnavailable,
  } = Route.useLoaderData()
  const publicMediaBaseUrl = chrome.publicMediaBaseUrl

  const verifiedStats = statistics.filter((s) =>
    isPubliclyRenderable(s, { requireVerified: true }),
  )

  const clientsJsonLd = buildWebPageSchema({
    type: 'CollectionPage',
    name: 'Client Impact & Representative Case Studies',
    description: 'Enterprise sector coverage, architecture case studies, and engineering delivery capabilities.',
    pathname: '/clients',
    canonicalBaseUrl: resolveCanonicalBaseUrl(chrome.globalSeo),
  })

  return (
    <div className="w-full overflow-x-clip bg-paper text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(clientsJsonLd) }}
      />
      {cmsUnavailable ? (
        <div className="mx-auto max-w-7xl px-4 pt-24">
          <CmsErrorBanner />
        </div>
      ) : null}

      <PageHeroBanner
        eyebrow="Client Impact & Architecture Proof"
        headline="Representative Case Studies & Engineering Scope"
        subheadline="Representative AI-assisted modernization, digital product launches, and engineering architectures across retail, financial services, and cloud operations (client names anonymised pending written approval)."
        heroMedia={bannerAsset}
        publicMediaBaseUrl={publicMediaBaseUrl}
        canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Our Work', href: '/case-studies' },
          { label: 'Client Impact' },
        ]}
        tone="dark"
        layoutVariant="hero-overlay-left"
      />

      <EnterpriseCredibilityBand verifiedStats={verifiedStats} sectionNumber="01" />

      {clients.length > 0 ? (
        <PillarClientsSection clients={clients} sectionNumber="02" />
      ) : (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-12">
          <CmsEmptyState
            title="Client Logo & Endorsement Registry Under Review"
            description="Enterprise partner marks and stakeholder quotes appear here only when marked VERIFIED and published by the content owner."
          />
        </div>
      )}

      {caseStudies.length > 0 ? (
        <CaseStudiesSection
          caseStudies={caseStudies}
          publicMediaBaseUrl={publicMediaBaseUrl}
          sectionNumber="03"
        />
      ) : (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <CmsEmptyState
            badge="Case Studies in Owner Verification Queue"
            title="Enterprise Case Studies Pending Publication Approval"
            description="Client case studies undergo mutual confidentiality and stakeholder review prior to public release."
            action={
              <CtaPill href="/contact?service=Case+Study+Inquiry" variant="brand">
                Request NDA Architecture Briefing
              </CtaPill>
            }
          />
        </div>
      )}

      <TestimonialsAndProofSection
        testimonials={testimonials}
        publicMediaBaseUrl={publicMediaBaseUrl}
      />

      <EngineeringCapabilitiesBand
        services={services}
        technologies={technologies}
        sectionNumber="04"
        contextLabel="Engineering Rigor Behind Client Outcomes"
      />

      <ArchitecturalContactSection
        companyInfo={chrome.companyInfo}
        services={services}
        sectionNumber="05"
      />
    </div>
  )
}
