import { createServerFn } from '@tanstack/react-start'
import {
  fetchPublishedBlogPosts,
  fetchPublishedCaseStudies,
  fetchPublishedClients,
  fetchPublishedFaqs,
  fetchPublishedHomepageGlobal,
  fetchPublishedPageBySlug,
  fetchPublishedSaaSProducts,
  fetchPublishedServices,
  fetchPublishedStatistics,
  fetchPublishedTestimonials,
  fetchSiteChromeGlobals,
} from './content-api'

export const getSiteChromeFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [chrome, productsRes] = await Promise.all([
    fetchSiteChromeGlobals(),
    fetchPublishedSaaSProducts(),
  ])
  return {
    ...chrome,
    saasProducts: productsRes.products,
  }
})

export const getHomepageBundleFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [
    chrome,
    homeGlobalRes,
    homePageRes,
    servicesRes,
    productsRes,
    caseStudiesRes,
    statsRes,
    clientsRes,
    testimonialsRes,
    faqsRes,
    postsRes,
  ] = await Promise.all([
    fetchSiteChromeGlobals(),
    fetchPublishedHomepageGlobal(),
    fetchPublishedPageBySlug('home'),
    fetchPublishedServices(),
    fetchPublishedSaaSProducts(),
    fetchPublishedCaseStudies(),
    fetchPublishedStatistics(),
    fetchPublishedClients(),
    fetchPublishedTestimonials(),
    fetchPublishedFaqs(),
    fetchPublishedBlogPosts({ limit: 3 }),
  ])

  const heroMedia =
    homeGlobalRes.homepage &&
    typeof homeGlobalRes.homepage === 'object' &&
    'heroMedia' in homeGlobalRes.homepage
      ? homeGlobalRes.homepage.heroMedia
      : chrome.websiteSettings?.brandLogo ?? null

  return {
    chrome,
    homepage: homeGlobalRes.homepage,
    homePageDoc: homePageRes.page,
    heroMedia,
    services: servicesRes.services,
    products: productsRes.products,
    caseStudies: caseStudiesRes.caseStudies,
    statistics: statsRes.statistics,
    clients: clientsRes.clients,
    testimonials: testimonialsRes.testimonials,
    faqs: faqsRes.faqs,
    recentPosts: postsRes.posts.slice(0, 3),
    cmsUnavailable:
      chrome.cmsUnavailable ||
      homeGlobalRes.cmsUnavailable ||
      servicesRes.cmsUnavailable,
  }
})
