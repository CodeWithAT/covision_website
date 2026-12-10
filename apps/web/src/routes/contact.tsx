import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { ArchitecturalContactSection } from '../components/contact/ArchitecturalContactSection'
import { normalizeLeadIntent } from '../components/contact/EnterpriseLeadForm'
import { Breadcrumbs } from '../components/ui/Breadcrumbs'
import { CmsErrorBanner } from '../components/ui/CmsStates'
import { buildHeadMeta } from '../lib/seo'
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
      publicMediaBaseUrl: chrome?.publicMediaBaseUrl || 'http://localhost:8081',
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: ContactPage,
})

function ContactPage() {
  const { chrome, services, products, cmsUnavailable } = Route.useLoaderData()
  const search = Route.useSearch()
  const resolvedIntent = normalizeLeadIntent(search.intent)

  return (
    <div className="w-full overflow-x-clip bg-[#F9FAFB] text-ink pt-24 sm:pt-28 pb-10">
      {cmsUnavailable ? (
        <div className="mx-auto max-w-6xl px-4 pb-6">
          <CmsErrorBanner />
        </div>
      ) : null}

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pb-2">
        <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Contact' }]} tone="light" />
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
