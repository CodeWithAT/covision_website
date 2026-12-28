import { detectBrowserPrivacySignal, readCookieConsent } from './cookie-consent'

export interface RecentlyViewedItem {
  path: string
  title: string
  subtitle: string
  category: 'ai' | 'cloud' | 'software' | 'saas' | 'work' | 'company'
  visitedAt: number
}

export const RECENTLY_VIEWED_STORAGE_KEY = 'covision_recently_viewed_v1'
export const RECENTLY_VIEWED_UPDATED_EVENT = 'covision:recently-viewed-updated'
// Roadmap Section 9.1: display the last 3-5 unique non-sensitive pages
export const MAX_RECENT_ITEMS = 5
// Automatically expire items older than 24 hours so storage never grows stale
export const RECENTLY_VIEWED_TTL_MS = 24 * 60 * 60 * 1000

// Strictly excluded sensitive, transactional, admin, and enquiry routes (Section 9.1)
export const EXCLUDED_RECENT_PREFIXES = [
  '/contact',
  '/enquiry',
  '/inquiry',
  '/admin',
  '/preview',
  '/api',
  '/login',
  '/signin',
  '/signup',
  '/auth',
  '/payment',
  '/checkout',
  '/account',
  '/portal',
] as const

export function isExcludedRecentPath(pathname: string): boolean {
  const clean = pathname === '/' ? '/' : pathname.trim().toLowerCase().replace(/\/+$/, '')
  if (!clean || clean === '/') return true
  return EXCLUDED_RECENT_PREFIXES.some(
    (prefix) => clean === prefix || clean.startsWith(`${prefix}/`),
  )
}

const ROUTE_CATALOG: Record<string, Omit<RecentlyViewedItem, 'path' | 'visitedAt'>> = {
  '/ai': {
    title: 'AI & Automation',
    subtitle: 'Automate everyday work and unlock smarter decisions.',
    category: 'ai',
  },
  '/services': {
    title: 'Services & Solutions',
    subtitle: 'Six core digital services built for business growth.',
    category: 'software',
  },
  '/industries': {
    title: 'Industries We Serve',
    subtitle: 'Sector-focused software, AI, and cloud architecture blueprints.',
    category: 'work',
  },
  '/services/software-engineering': {
    title: 'Custom Software Development',
    subtitle: 'Tailored business software built around your exact goals.',
    category: 'software',
  },
  '/services/app-development': {
    title: 'Web & Mobile Apps',
    subtitle: 'Fast, intuitive iOS, Android, and web applications.',
    category: 'software',
  },
  '/services/data-analytics': {
    title: 'Data & Analytics',
    subtitle: 'Turn business data into clear dashboards and forecasts.',
    category: 'ai',
  },
  '/services/cloud-infrastructure': {
    title: 'Cloud Solutions',
    subtitle: 'Secure, reliable cloud platforms that scale smoothly.',
    category: 'cloud',
  },
  '/services/ai-ml-integration': {
    title: 'AI & Smart Automation',
    subtitle: 'Practical AI assistants and workflow automation.',
    category: 'ai',
  },
  '/services/ux-ui-design': {
    title: 'UX / UI Product Design',
    subtitle: 'Clean, easy-to-use digital experiences customers love.',
    category: 'software',
  },
  '/saas': {
    title: 'SaaS Products Suite',
    subtitle: 'Ready-to-scale business software platforms by CoVision.',
    category: 'saas',
  },
  '/case-studies': {
    title: 'Client Case Studies',
    subtitle: 'Real projects and measurable business results.',
    category: 'work',
  },
  '/clients': {
    title: 'Our Clients',
    subtitle: 'Global partnerships and customer endorsements.',
    category: 'work',
  },
  '/living-tech': {
    title: 'Living Technology',
    subtitle: 'How we build adaptable technology that grows with you.',
    category: 'cloud',
  },
  '/about': {
    title: 'About CoVision Infotech',
    subtitle: 'Our vision, values, and leadership culture.',
    category: 'company',
  },
  '/partners': {
    title: 'Partnerships & Co-Delivery',
    subtitle: 'Partner proposition, integration model, and co-selling structure.',
    category: 'company',
  },
  '/careers': {
    title: 'Careers at CoVision',
    subtitle: 'Join our software, AI, cloud, and design teams.',
    category: 'company',
  },
  '/insights': {
    title: 'Insights & Briefings',
    subtitle: 'Practical guides, articles, and technology updates.',
    category: 'work',
  },
  '/security': {
    title: 'Security & Trust Center',
    subtitle: 'Engineering controls, data handling, and responsible disclosure.',
    category: 'company',
  },
  '/legal/privacy-policy': {
    title: 'Privacy Policy',
    subtitle: 'How CoVision Infotech collects, uses, and protects inquiry data.',
    category: 'company',
  },
  '/legal/cookie-notice': {
    title: 'Cookie Notice',
    subtitle: 'Essential storage, optional analytics preferences, and GPC respect.',
    category: 'company',
  },
  '/legal/terms-of-use': {
    title: 'Terms of Use',
    subtitle: 'Website usage terms and written commercial agreement precedence.',
    category: 'company',
  },
  '/legal/accessibility-statement': {
    title: 'Accessibility Statement',
    subtitle: 'WCAG 2.2 Level AA target alignment and accessibility contact.',
    category: 'company',
  },
}

export const DEFAULT_QUICK_EXPLORE_ITEMS: RecentlyViewedItem[] = [
  { path: '/ai', ...ROUTE_CATALOG['/ai'], visitedAt: 3 },
  { path: '/services/cloud-infrastructure', ...ROUTE_CATALOG['/services/cloud-infrastructure'], visitedAt: 2 },
  { path: '/services/software-engineering', ...ROUTE_CATALOG['/services/software-engineering'], visitedAt: 1 },
]

const ROUTE_THUMBNAILS: Record<string, string> = {
  '/ai': '/cms-media/images_services_ai_ml-400w.webp',
  '/services/ai-ml-integration': '/cms-media/images_services_ai_ml-400w.webp',
  '/services/cloud-infrastructure': '/cms-media/images_services_cloud_infrastructure-400w.webp',
  '/services/software-engineering': '/cms-media/images_services_software_engineering-400w.webp',
  '/services/app-development': '/cms-media/images_services_mobile_app_development-400x250.webp',
  '/services/data-analytics': '/cms-media/images_services_data_analytics-400w.webp',
  '/services/ux-ui-design': '/cms-media/images_services_ux_ui_design_modern-400w.webp',
  '/services': '/cms-media/images_banners_services_banner_4k-400w.webp',
  '/saas': '/cms-media/product_crm_editorial-400w.webp',
  '/saas/multi-tenant-crm': '/cms-media/product_crm_editorial-400w.webp',
  '/saas/enterprise-hrms-ats': '/cms-media/product_hrms_editorial-400w.webp',
  '/saas/wealthfound': '/cms-media/product_wealthfound_editorial-400w.webp',
  '/living-tech': '/cms-media/images_banners_living_tech_banner_4k-400x250.webp',
  '/security': '/cms-media/senior_image_catalog_11_Cybersecurity_and_SOC_01_enterprise_soc_operations_center-400w.webp',
  '/case-studies': '/cms-media/images_banners_case_studies_banner_4k-400x250.webp',
  '/industries': '/cms-media/images_banners_case_studies_banner_4k-400x250.webp',
  '/about': '/cms-media/images_banners_about_banner_4k-400x250.webp',
  '/partners': '/cms-media/images_banners_about_banner_4k-400x250.webp',
  '/careers': '/cms-media/images_banners_about_banner_4k-400x250.webp',
}

const CATEGORY_THUMBNAILS: Record<RecentlyViewedItem['category'], string> = {
  ai: '/cms-media/images_services_ai_ml-400w.webp',
  cloud: '/cms-media/images_services_cloud_infrastructure-400w.webp',
  software: '/cms-media/images_services_software_engineering-400w.webp',
  saas: '/cms-media/product_crm_editorial-400w.webp',
  work: '/cms-media/images_banners_case_studies_banner_4k-400x250.webp',
  company: '/cms-media/images_banners_about_banner_4k-400x250.webp',
}

export function resolveRecentThumbnail(
  pathname: string,
  category: RecentlyViewedItem['category'],
): string {
  const clean = pathname === '/' ? '/' : pathname.trim().toLowerCase().replace(/\/+$/, '')
  if (ROUTE_THUMBNAILS[clean]) {
    return ROUTE_THUMBNAILS[clean]
  }
  if (clean.startsWith('/saas/')) {
    if (clean.includes('hrms')) return '/cms-media/product_hrms_editorial-400w.webp'
    if (clean.includes('wealth')) return '/cms-media/product_wealthfound_editorial-400w.webp'
    return '/cms-media/product_crm_editorial-400w.webp'
  }
  return CATEGORY_THUMBNAILS[category]
}

function formatSlugTitle(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

export function resolveRecentMeta(pathname: string): Omit<RecentlyViewedItem, 'path' | 'visitedAt'> | null {
  const clean = pathname === '/' ? '/' : pathname.replace(/\/+$/, '')
  if (isExcludedRecentPath(clean)) {
    return null
  }
  if (ROUTE_CATALOG[clean]) {
    return ROUTE_CATALOG[clean]
  }
  if (clean.startsWith('/services/')) {
    const slug = clean.slice('/services/'.length)
    return {
      title: formatSlugTitle(slug),
      subtitle: 'Business technology service overview and deliverables.',
      category: 'software',
    }
  }
  if (clean.startsWith('/saas/')) {
    const slug = clean.slice('/saas/'.length)
    return {
      title: formatSlugTitle(slug),
      subtitle: 'CoVision SaaS product overview and capabilities.',
      category: 'saas',
    }
  }
  if (clean.startsWith('/case-studies/')) {
    const slug = clean.slice('/case-studies/'.length)
    return {
      title: formatSlugTitle(slug),
      subtitle: 'Client transformation story and measurable outcomes.',
      category: 'work',
    }
  }
  if (clean.startsWith('/blog/') || clean.startsWith('/resources/') || clean.startsWith('/videos/')) {
    const slug = clean.split('/').pop() || 'Insight'
    return {
      title: formatSlugTitle(slug),
      subtitle: 'CoVision practical guide and briefing.',
      category: 'work',
    }
  }
  return null
}

type RecentStorageTier = 'local' | 'session' | 'none'

function getRecentStorageTier(): RecentStorageTier {
  const consent = readCookieConsent()
  if (consent) {
    return consent.functional ? 'local' : 'none'
  }
  // Before explicit consent choice: keep temporary in-tab session history only (unless GPC forbids)
  const { gpc } = detectBrowserPrivacySignal()
  return gpc ? 'none' : 'session'
}

function pruneExpiredItems(items: RecentlyViewedItem[], now = Date.now()): RecentlyViewedItem[] {
  return items
    .filter(
      (item) =>
        typeof item.path === 'string' &&
        !isExcludedRecentPath(item.path) &&
        typeof item.visitedAt === 'number' &&
        now - item.visitedAt <= RECENTLY_VIEWED_TTL_MS,
    )
    .slice(0, MAX_RECENT_ITEMS)
}

function readFromStorage(storage: Storage): RecentlyViewedItem[] {
  try {
    const raw = storage.getItem(RECENTLY_VIEWED_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    const valid = parsed.filter(
      (x): x is RecentlyViewedItem =>
        Boolean(x) &&
        typeof x.path === 'string' &&
        typeof x.title === 'string' &&
        typeof x.subtitle === 'string' &&
        typeof x.visitedAt === 'number',
    )
    const fresh = pruneExpiredItems(valid)

    if (fresh.length === 0) {
      storage.removeItem(RECENTLY_VIEWED_STORAGE_KEY)
    } else if (fresh.length !== valid.length) {
      storage.setItem(RECENTLY_VIEWED_STORAGE_KEY, JSON.stringify(fresh))
    }
    return fresh
  } catch {
    return []
  }
}

function notifyRecentlyViewedUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(RECENTLY_VIEWED_UPDATED_EVENT))
  }
}

function clearRecentlyViewedStorageOnly(): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(RECENTLY_VIEWED_STORAGE_KEY)
      window.sessionStorage.removeItem(RECENTLY_VIEWED_STORAGE_KEY)
    } catch {
      // Ignore storage errors
    }
  }
}

export function promoteSessionHistoryIfConsented(): RecentlyViewedItem[] {
  if (typeof window === 'undefined') return []
  const tier = getRecentStorageTier()
  if (tier !== 'local') return readRecentlyViewed()

  const sessionItems = readFromStorage(window.sessionStorage)
  const localItems = readFromStorage(window.localStorage)
  if (sessionItems.length === 0) return localItems

  const mergedByPath = new Map<string, RecentlyViewedItem>()
  for (const item of [...sessionItems, ...localItems]) {
    const prev = mergedByPath.get(item.path)
    if (!prev || item.visitedAt > prev.visitedAt) {
      mergedByPath.set(item.path, item)
    }
  }
  const merged = pruneExpiredItems(
    Array.from(mergedByPath.values()).sort((a, b) => b.visitedAt - a.visitedAt),
  )
  try {
    window.localStorage.setItem(RECENTLY_VIEWED_STORAGE_KEY, JSON.stringify(merged))
    window.sessionStorage.removeItem(RECENTLY_VIEWED_STORAGE_KEY)
  } catch {
    // Ignore storage quota errors
  }
  notifyRecentlyViewedUpdated()
  return merged
}

export function readRecentlyViewed(): RecentlyViewedItem[] {
  if (typeof window === 'undefined') return []
  const tier = getRecentStorageTier()
  if (tier === 'none') {
    clearRecentlyViewedStorageOnly()
    return []
  }
  if (tier === 'session') {
    // Ensure persistent localStorage stays clean prior to explicit consent
    try {
      window.localStorage.removeItem(RECENTLY_VIEWED_STORAGE_KEY)
    } catch {
      // Ignore storage errors
    }
    return readFromStorage(window.sessionStorage)
  }
  return readFromStorage(window.localStorage)
}

export function recordRecentlyViewed(pathname: string): RecentlyViewedItem[] {
  if (typeof window === 'undefined') return []
  const tier = getRecentStorageTier()
  if (tier === 'none') {
    clearRecentlyViewedStorageOnly()
    return []
  }

  const existing = readRecentlyViewed()
  const meta = resolveRecentMeta(pathname)
  if (!meta) return existing

  const cleanPath = pathname.replace(/\/+$/, '')
  const next = pruneExpiredItems([
    {
      path: cleanPath,
      ...meta,
      visitedAt: Date.now(),
    },
    ...existing.filter((item) => item.path !== cleanPath),
  ])

  const targetStorage = tier === 'local' ? window.localStorage : window.sessionStorage
  try {
    targetStorage.setItem(RECENTLY_VIEWED_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage quota errors
  }
  notifyRecentlyViewedUpdated()
  return next
}

export function clearRecentlyViewed(): void {
  clearRecentlyViewedStorageOnly()
  notifyRecentlyViewedUpdated()
}
