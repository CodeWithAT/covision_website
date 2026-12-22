import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { ArchitecturalContactSection } from '../components/contact/ArchitecturalContactSection'
import { normalizeLeadIntent } from '../components/contact/EnterpriseLeadForm'
import { Breadcrumbs } from '../components/ui/Breadcrumbs'
import { CmsErrorBanner } from '../components/ui/CmsStates'
import { serializeJsonLdSafe } from '../lib/security'
import { resolvePublicMediaBaseUrl } from '../lib/media-url'
import { buildCanonicalUrl, buildHeadMeta } from '../lib/seo'
import {
  fetchPublishedPageBySlug,
  fetchPublishedSaaSProducts,
  fetchPublishedServices,
  fetchSiteChromeGlobals,
} from '../server/cms/content-api'

const getContactPageFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [chrome, pageRes, servicesRes, productsRes] = await Promise.all([
    fetchSiteChromeGlobals(),
    fetchPublishedPageBySlug('contact'),
    fetchPublishedServices(),
    fetchPublishedSaaSProducts(),
  ])
  return {
    chrome,
    page: pageRes.page,
    services: servicesRes.services,
    products: productsRes.products,
    cmsUnavailable: chrome.cmsUnavailable || pageRes.cmsUnavailable,
  }
})

export const Route = createFileRoute('/contact')({
  validateSearch: (
    search: Record<string, unknown>,
  ): { intent?: string; product?: string; service?: string; email?: string } => ({
    intent: typeof search.intent === 'string' ? search.intent : undefined,
    product: typeof search.product === 'string' ? search.product : undefined,
    service: typeof search.service === 'string' ? search.service : undefined,
    email: typeof search.email === 'string' ? search.email : undefined,
  }),
  loader: () => getContactPageFn(),
  head: ({ loaderData }) => {
    const page = loaderData?.page
    const chrome = loaderData?.chrome
    const seo = buildHeadMeta({
      title: page?.seo?.metaTitle || page?.title || 'Contact & Enterprise Consultation',
      description: page?.seo?.metaDescription || page?.summary,
      pathname: '/contact',
      seo: page?.seo,
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: ContactPage,
})

function ContactPage() {
  const { chrome, services, products, cmsUnavailable } = Route.useLoaderData()
  const search = Route.useSearch()
  const resolvedIntent = normalizeLeadIntent(search.intent)

  const contactJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Contact CoVision Infotech',
    description:
      'Discuss a software or AI project, request a product demo, book a technical review, explore partnerships, or get customer support.',
    url: buildCanonicalUrl('/contact', chrome.globalSeo?.canonicalBaseUrl) || 'https://covisioninfotech.com/contact',
    mainEntity: {
      '@type': 'Organization',
      name: chrome.websiteSettings?.siteName || 'CoVision Infotech Private Limited',
      email: chrome.companyInfo?.primaryContactEmail || 'contact@covisioninfotech.com',
    },
  }

  return (
    <div className="w-full overflow-x-clip bg-[#F9FAFB] dark:bg-[#0B132B] text-ink pt-20 sm:pt-24 pb-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(contactJsonLd) }}
      />
      {cmsUnavailable ? (
        <div className="mx-auto max-w-7xl px-4 pb-4">
          <CmsErrorBanner />
        </div>
      ) : null}

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-1">
        <Breadcrumbs
          items={[{ label: 'Home', href: '/' }, { label: 'Contact' }]}
          canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
          tone="light"
        />
      </div>

      <ArchitecturalContactSection
        key={`${resolvedIntent}-${search.product || ''}-${search.service || ''}-${search.email || ''}`}
        companyInfo={chrome.companyInfo}
        services={services}
        products={products}
        defaultIntent={resolvedIntent}
        defaultProduct={search.product || ''}
        defaultService={search.service || ''}
        defaultEmail={search.email || ''}
        compactHeader
      />
    </div>
  )
}
