import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { isPubliclyRenderable } from '@covision/shared'
import { ArchitecturalContactSection } from '../components/contact/ArchitecturalContactSection'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { CaseStudiesSection } from '../components/shared/CaseStudiesSection'
import { EngineeringCapabilitiesBand } from '../components/shared/EngineeringCapabilitiesBand'
import { EnterpriseCredibilityBand } from '../components/shared/EnterpriseCredibilityBand'
import { PillarClientsSection } from '../components/shared/PillarClientsSection'
import { TestimonialsAndProofSection } from '../components/shared/TestimonialsAndProofSection'
import { CmsEmptyState, CmsErrorBanner } from '../components/ui/CmsStates'
import { CtaPill } from '../components/ui/CtaPill'
import { buildHeadMeta } from '../lib/seo'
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
      title: 'Verified Enterprise Case Studies & Deployments',
      description:
        'Enterprise client ecosystem, production deployments, and architecture case studies managed via verified CMS records.',
      pathname: '/clients',
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: chrome?.publicMediaBaseUrl || 'http://localhost:8081',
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

  return (
    <div className="w-full overflow-x-clip bg-paper text-ink">
      {cmsUnavailable ? (
        <div className="mx-auto max-w-7xl px-4 pt-24">
          <CmsErrorBanner />
        </div>
      ) : null}

      <PageHeroBanner
        eyebrow="Global Clients & Impact"
        headline="Verified Enterprise Case Studies & Deployments"
        subheadline="Proven AI-assisted modernization, digital product launches, and trusted outcomes across retail, financial services, and global cloud operations."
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
