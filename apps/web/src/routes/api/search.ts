import { createFileRoute } from '@tanstack/react-router'
import {
  anonymizePendingCaseStudy,
  getProductMaturity,
  sanitizePublicClaimText,
} from '../../lib/credibility-governance'
import { extractPlainTextFromLexicalNode } from '../../lib/cms-section-adapters'
import type { SearchIndexItem } from '../../lib/global-search'
import { getSaasProductDossier } from '../../lib/saas-product-dossiers'
import {
  fetchPublishedBlogPosts,
  fetchPublishedCaseStudies,
  fetchPublishedFaqs,
  fetchPublishedIndustries,
  fetchPublishedResources,
  fetchPublishedSaaSProducts,
  fetchPublishedServices,
  fetchPublishedVideos,
} from '../../server/cms/content-api'

export type { SearchIndexItem }

const PRIMARY_STATIC_ITEMS: SearchIndexItem[] = [
  {
    id: 'static-ai-hub',
    title: 'AI & Automation Practice',
    description:
      'Private enterprise knowledge search, supervised workflow automation, human-in-the-loop AI agents, and governance.',
    href: '/ai',
    category: 'Services',
    badge: 'Core Practice',
    keywords: ['ai', 'automation', 'agents', 'rag', 'llm', 'machine learning', 'workflows'],
  },
  {
    id: 'static-compare',
    title: 'Compare All SaaS Products',
    description:
      'Side-by-side matrix comparing maturity status, intended users, native vs. custom integrations, and deployment options.',
    href: '/saas#compare',
    category: 'Products',
    badge: 'Comparison',
    keywords: ['compare', 'comparison', 'matrix', 'saas', 'products', 'maturity', 'integrations'],
  },
  {
    id: 'static-industries',
    title: 'Industries We Serve',
    description:
      'Sector-focused software engineering, AI, and cloud blueprints across retail, FinTech, healthcare, logistics, media, and IoT.',
    href: '/industries',
    category: 'Industries',
    badge: '6 Sectors',
    keywords: ['industries', 'sectors', 'retail', 'fintech', 'healthcare', 'logistics', 'manufacturing'],
  },
  {
    id: 'static-living-tech',
    title: 'Living Technology Philosophy',
    description:
      'How CoVision engineers adaptable software, cloud modernization, and supervised delivery pods.',
    href: '/living-tech',
    category: 'Work',
    badge: 'Methodology',
    keywords: ['living technology', 'delivery', 'methodology', 'engineering', 'pods'],
  },
]

const SECONDARY_STATIC_ITEMS: SearchIndexItem[] = [
  {
    id: 'static-demo',
    title: 'Request a Guided Product Demo',
    description:
      'Schedule a tailored walkthrough of Multi-Tenant CRM, Enterprise HRMS & ATS, or Wealthfound FinTech Engine.',
    href: '/contact?intent=demo',
    category: 'Products',
    badge: 'Contact',
    keywords: ['demo', 'walkthrough', 'schedule', 'meeting', 'product', 'crm', 'hrms', 'wealthfound'],
  },
  {
    id: 'static-about',
    title: 'About CoVision Infotech',
    description: 'Company overview, delivery principles, values, and pre-sales FAQ knowledge centre.',
    href: '/about',
    category: 'FAQs',
    badge: 'Company',
    keywords: ['about', 'company', 'values', 'leadership', 'governance', 'faq'],
  },
  {
    id: 'static-partners',
    title: 'Partnerships, Co-Delivery & Co-Selling',
    description:
      'Technology, consulting agency, and channel partnership tracks for co-delivery, integrations, and enterprise reselling.',
    href: '/partners',
    category: 'Services',
    badge: 'Partnerships',
    keywords: ['partners', 'partnership', 'co-delivery', 'co-selling', 'agency', 'reseller', 'integration', 'alliance'],
  },
  {
    id: 'static-careers',
    title: 'Careers at CoVision Infotech',
    description: 'Open roles across software engineering, AI & data, cloud & DevOps, and product design.',
    href: '/careers',
    category: 'FAQs',
    badge: 'Hiring',
    keywords: ['careers', 'jobs', 'hiring', 'engineering', 'open positions'],
  },
  {
    id: 'static-security-center',
    title: 'Security & Trust Overview',
    description: 'Engineering security controls, data handling, privacy controls, and responsible disclosure channel.',
    href: '/security',
    category: 'FAQs',
    badge: 'Trust Center',
    keywords: ['security', 'trust', 'disclosure', 'subprocessor', 'data handling', 'privacy'],
  },
  {
    id: 'static-security-info',
    title: 'Request Technical & Security Information',
    description: 'Request architecture briefs, mutual NDA packs, data handling documentation, or technical Q&A.',
    href: '/contact?intent=technical',
    category: 'FAQs',
    badge: 'Security',
    keywords: ['security', 'nda', 'compliance', 'architecture', 'privacy', 'procurement'],
  },
  {
    id: 'static-company-governance',
    title: 'Company Identity, Ownership & Commercial Clarity',
    description: 'Verified legal entity facts, operating hours (IST), practice ownership, and engagement workflow.',
    href: '/about#company-facts',
    category: 'FAQs',
    badge: 'Governance',
    keywords: ['about', 'ownership', 'commercial', 'pricing', 'timezone', 'governance', 'company'],
  },
  {
    id: 'static-legal-privacy',
    title: 'Privacy Policy',
    description: 'How CoVision Infotech handles inquiry data, retention, and privacy rights requests.',
    href: '/legal/privacy-policy',
    category: 'FAQs',
    badge: 'Legal',
    keywords: ['privacy', 'policy', 'gdpr', 'data rights', 'personal data'],
  },
  {
    id: 'static-legal-cookies',
    title: 'Cookie Notice',
    description: 'Essential browser storage, optional preferences, analytics controls, and Global Privacy Control.',
    href: '/legal/cookie-notice',
    category: 'FAQs',
    badge: 'Legal',
    keywords: ['cookie', 'cookies', 'consent', 'gpc', 'tracking'],
  },
  {
    id: 'static-legal-terms',
    title: 'Terms of Use',
    description: 'Website usage rules, intellectual property notice, and written contract governance.',
    href: '/legal/terms-of-use',
    category: 'FAQs',
    badge: 'Legal',
    keywords: ['terms', 'contract', 'agreement', 'legal', 'usage'],
  },
  {
    id: 'static-legal-accessibility',
    title: 'Accessibility Statement',
    description: 'WCAG 2.2 Level AA target conformance and barrier reporting process.',
    href: '/legal/accessibility-statement',
    category: 'FAQs',
    badge: 'Legal',
    keywords: ['accessibility', 'wcag', 'a11y', 'keyboard', 'screen reader'],
  },
]

export const Route = createFileRoute('/api/search')({
  server: {
    handlers: {
      GET: async () => {
        const [
          servicesRes,
          productsRes,
          industriesRes,
          caseStudiesRes,
          postsRes,
          videosRes,
          resourcesRes,
          faqsRes,
        ] = await Promise.all([
          fetchPublishedServices(),
          fetchPublishedSaaSProducts(),
          fetchPublishedIndustries(),
          fetchPublishedCaseStudies(),
          fetchPublishedBlogPosts({ limit: 30 }),
          fetchPublishedVideos({ limit: 20 }),
          fetchPublishedResources({ limit: 20 }),
          fetchPublishedFaqs(),
        ])

        const items: SearchIndexItem[] = []
        const productFaqItems: SearchIndexItem[] = []

        for (const prod of productsRes.products) {
          const maturity = getProductMaturity(prod.slug)
          const dossier = getSaasProductDossier(prod.slug)
          items.push({
            id: `prod-${prod.slug}`,
            title: prod.name,
            description: sanitizePublicClaimText(prod.tagline || prod.summary || dossier.problemSolved),
            href: `/saas/${prod.slug}`,
            category: 'Products',
            badge: maturity.status,
            keywords: [
              prod.slug,
              maturity.status,
              maturity.offeringType,
              ...dossier.integrations.map((i) => i.name),
            ],
          })
          for (const [faqIdx, faq] of dossier.faqs.entries()) {
            productFaqItems.push({
              id: `prod-faq-${prod.slug}-${faqIdx}`,
              title: faq.question,
              description: `${prod.name}: ${faq.answer}`,
              href: `/saas/${prod.slug}#readiness`,
              category: 'FAQs',
              badge: prod.name,
              keywords: [prod.name, prod.slug, 'faq', 'question'],
            })
          }
        }

        // Core services follow core products; primary curated hubs sit directly alongside them.
        const compareStatic = PRIMARY_STATIC_ITEMS.find((item) => item.id === 'static-compare')
        if (compareStatic) items.push(compareStatic)

        const aiHubStatic = PRIMARY_STATIC_ITEMS.find((item) => item.id === 'static-ai-hub')
        if (aiHubStatic) items.push(aiHubStatic)

        for (const srv of servicesRes.services) {
          items.push({
            id: `srv-${srv.slug}`,
            title: srv.title,
            description: sanitizePublicClaimText(srv.tagline || srv.summary || ''),
            href: `/services/${srv.slug}`,
            category: 'Services',
            badge: 'Service',
            keywords: [srv.slug, srv.title, 'service', 'engineering'],
          })
        }

        const industriesStatic = PRIMARY_STATIC_ITEMS.find((item) => item.id === 'static-industries')
        if (industriesStatic) items.push(industriesStatic)

        for (const ind of industriesRes.industries) {
          items.push({
            id: `ind-${ind.slug}`,
            title: ind.title,
            description: sanitizePublicClaimText(ind.subtitle || ''),
            href: '/industries',
            category: 'Industries',
            badge: 'Industry',
            keywords: [ind.slug, ind.title, ...(ind.specs || []).map((s) => sanitizePublicClaimText(s.label))],
          })
        }

        for (const cs of caseStudiesRes.caseStudies) {
          const safe = anonymizePendingCaseStudy(cs)
          items.push({
            id: `cs-${cs.slug}`,
            title: safe.title,
            description: `${safe.industryLabel} — ${safe.summary}`,
            href: `/case-studies/${cs.slug}`,
            category: 'Work',
            badge: safe.metricValue || 'Case Study',
            keywords: [safe.industryLabel, safe.clientName, 'case study', 'work'],
          })
        }

        const livingTechStatic = PRIMARY_STATIC_ITEMS.find((item) => item.id === 'static-living-tech')
        if (livingTechStatic) items.push(livingTechStatic)

        for (const post of postsRes.posts) {
          items.push({
            id: `post-${post.slug}`,
            title: sanitizePublicClaimText(post.title),
            description: sanitizePublicClaimText(post.excerpt || ''),
            href: `/blog/${post.slug}`,
            category: 'Insights',
            badge: 'Article',
            keywords: ['article', 'blog', 'insights', post.slug],
          })
        }

        for (const vid of videosRes.videos) {
          items.push({
            id: `vid-${vid.slug}`,
            title: sanitizePublicClaimText(vid.title),
            description: sanitizePublicClaimText(vid.summary || ''),
            href: `/videos/${vid.slug}`,
            category: 'Insights',
            badge: 'Video',
            keywords: ['video', 'briefing', vid.slug],
          })
        }

        for (const resItem of resourcesRes.resources) {
          items.push({
            id: `res-${resItem.slug}`,
            title: sanitizePublicClaimText(resItem.title),
            description: sanitizePublicClaimText(resItem.summary || ''),
            href: `/resources/${resItem.slug}`,
            category: 'Insights',
            badge: resItem.resourceType || 'Guide',
            keywords: ['resource', 'guide', 'whitepaper', resItem.slug],
          })
        }

        items.push(...SECONDARY_STATIC_ITEMS, ...productFaqItems)

        for (const faq of faqsRes.faqs) {
          const answerText = sanitizePublicClaimText(
            extractPlainTextFromLexicalNode(faq.answer?.root).slice(0, 180),
          )
          items.push({
            id: `faq-${faq.id}`,
            title: sanitizePublicClaimText(faq.question),
            description: answerText || 'Frequently asked question about CoVision Infotech delivery and services.',
            href: '/about#faq',
            category: 'FAQs',
            badge: faq.category ? String(faq.category) : 'FAQ',
            keywords: ['faq', String(faq.category || 'general')],
          })
        }

        return new Response(JSON.stringify({ ok: true, items }), {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'public, max-age=120',
          },
        })
      },
    },
  },
})
