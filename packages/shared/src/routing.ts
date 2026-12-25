export const CANONICAL_SERVICE_SLUG_ALIASES: Record<string, string> = {
  'application-development': 'app-development',
}

export const LEGACY_HASH_EXACT_ROUTES: Record<string, string> = {
  home: '/',
  services: '/services',
  industries: '/industries',
  saas: '/saas',
  'saas-platforms': '/saas',
  ai: '/ai',
  'ai-automation': '/ai',
  ecommerce: '/ai',
  'ecommerce-suite': '/ai',
  'living-tech': '/living-tech',
  'living-technology': '/living-tech',
  clients: '/clients',
  'case-studies': '/case-studies',
  about: '/about',
  partners: '/partners',
  'partner-with-us': '/partners',
  contact: '/contact',
  insights: '/insights',
  blog: '/blog',
  videos: '/videos',
  resources: '/resources',
  security: '/security',
  privacy: '/legal/privacy-policy',
  cookies: '/legal/cookie-notice',
  terms: '/legal/terms-of-use',
  accessibility: '/legal/accessibility-statement',
}

export function normalizeServiceSlug(rawSlug: string): string {
  const clean = rawSlug.trim().toLowerCase()
  return CANONICAL_SERVICE_SLUG_ALIASES[clean] || clean
}

/**
 * Resolves ONLY known legacy SPA hash fragments (e.g., `#services`, `#services/software-engineering`, `#ai`)
 * into canonical path URLs, while returning `null` for genuine in-page element anchor links (`#capabilities-grid`, `#faq-1`).
 */
export function resolveLegacyHashRedirect(rawHash: string | null | undefined): string | null {
  if (!rawHash || typeof rawHash !== 'string') return null
  const stripped = rawHash.trim().replace(/^#\/?/, '').toLowerCase()
  if (!stripped) return null

  if (LEGACY_HASH_EXACT_ROUTES[stripped]) {
    return LEGACY_HASH_EXACT_ROUTES[stripped]
  }

  if (stripped.startsWith('services/')) {
    const rest = stripped.slice('services/'.length)
    const cleanSub = normalizeServiceSlug(rest)
    if (cleanSub && /^[a-z0-9-]+$/.test(cleanSub)) {
      return `/services/${cleanSub}`
    }
  }

  if (stripped.startsWith('saas/')) {
    const cleanSlug = stripped.slice('saas/'.length)
    if (cleanSlug && /^[a-z0-9-]+$/.test(cleanSlug)) {
      return `/saas/${cleanSlug}`
    }
  }

  if (stripped.startsWith('case-studies/')) {
    const cleanSlug = stripped.slice('case-studies/'.length)
    if (cleanSlug && /^[a-z0-9-]+$/.test(cleanSlug)) {
      return `/case-studies/${cleanSlug}`
    }
  }

  return null
}

export const STATIC_INDEXABLE_ROUTES = [
  '/',
  '/services',
  '/industries',
  '/saas',
  '/ai',
  '/living-tech',
  '/clients',
  '/case-studies',
  '/about',
  '/partners',
  '/careers',
  '/contact',
  '/insights',
  '/blog',
  '/videos',
  '/resources',
  '/security',
] as const
