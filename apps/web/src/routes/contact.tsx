import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { PageBuilderBlockSchema } from '@covision/shared'
import { ArchitecturalContactSection } from '../components/contact/ArchitecturalContactSection'
import { normalizeLeadIntent } from '../components/contact/EnterpriseLeadForm'
import { GetInTouchBanner } from '../components/contact/GetInTouchBanner'
import { NewsletterSignupCard } from '../components/contact/NewsletterSignupCard'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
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
  const publicMediaBaseUrl = chrome.publicMediaBaseUrl

  const firstHeroParsed =
    Array.isArray(page?.sections) && page.sections[0]
      ? PageBuilderBlockSchema.safeParse(page.sections[0])
      : null
  const heroBlock =
    firstHeroParsed?.success && firstHeroParsed.data.blockType === 'hero'
      ? firstHeroParsed.data
      : null

  return (
    <div className="w-full overflow-x-clip bg-paper text-ink">
      {cmsUnavailable ? (
        <div className="mx-auto max-w-7xl px-4 pt-24">
          <CmsErrorBanner />
        </div>
      ) : null}

      <PageHeroBanner
        eyebrow={heroBlock?.eyebrow || 'Start Your Digital Innovation Initiative'}
        headline={heroBlock?.headline || 'Scope Your AI, Cloud or Software Initiative'}
        subheadline={
          heroBlock?.subheadline ||
          page?.summary ||
          'Connect directly with senior engineers and innovation studio leads for a clear scope, delivery pod structure, and milestone roadmap.'
        }
        heroMedia={heroBlock?.media}
        publicMediaBaseUrl={publicMediaBaseUrl}
        canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Contact' }]}
        tone="dark"
        layoutVariant="hero-overlay-left"
      />

      <GetInTouchBanner />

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
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16">
        <NewsletterSignupCard tone="dark" />
      </div>
    </div>
  )
}
