import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { ArchitecturalContactSection } from '../components/contact/ArchitecturalContactSection'
import { normalizeLeadIntent } from '../components/contact/EnterpriseLeadForm'
import { NewsletterSignupCard } from '../components/contact/NewsletterSignupCard'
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
  const { chrome, page, services, products, cmsUnavailable } = Route.useLoaderData()
  const search = Route.useSearch()
  const resolvedIntent = normalizeLeadIntent(search.intent)

  return (
    <div className="w-full overflow-x-clip bg-[#F8FAFC] text-ink">
      {cmsUnavailable ? (
        <div className="mx-auto max-w-7xl px-4 pt-24">
          <CmsErrorBanner />
        </div>
      ) : null}

      {/* Compact Executive Contact Header (Puts the workspace immediately above/near the fold) */}
      <section className="relative bg-[#0A1628] text-white pt-28 pb-12 sm:pt-32 sm:pb-14 border-b border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-5">
          <Breadcrumbs
            items={[{ label: 'Home', href: '/' }, { label: 'Contact' }]}
            tone="dark"
          />

          <div className="max-w-3xl space-y-3">
            <h1 className="font-bricolage text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] text-white leading-[1.08]">
              Contact CoVision Infotech
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              {page?.summary ||
                'Connect directly with our engineering and product teams to scope a software initiative, request a product demo, review security posture, or explore partnerships.'}
            </p>
          </div>
        </div>
      </section>

      <ArchitecturalContactSection
        key={`${resolvedIntent}-${search.product || ''}-${search.service || ''}-${search.email || ''}`}
        companyInfo={chrome.companyInfo}
        services={services}
        products={products}
        defaultIntent={resolvedIntent}
        defaultProduct={search.product || ''}
        defaultService={search.service || ''}
        defaultEmail={search.email || ''}
        sectionNumber="01"
        compactHeader
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16">
        <NewsletterSignupCard tone="dark" />
      </div>
    </div>
  )
}
