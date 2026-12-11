import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  filterAndRankSearchItems,
  normalizeSearchText,
  type SearchIndexItem,
} from '../src/lib/global-search'

const WEB_ROOT = path.resolve(__dirname, '..')

function readWebFile(relPath: string): string {
  return fs.readFileSync(path.join(WEB_ROOT, relPath), 'utf8')
}

const SAMPLE_ITEMS: SearchIndexItem[] = [
  {
    id: 'prod-cocommerce',
    title: 'CoCommerce™',
    description: 'Headless enterprise commerce engine built for multi-store scale.',
    href: '/saas/cocommerce',
    category: 'Products',
    badge: 'Flagship',
    keywords: ['cocommerce', 'commerce', 'retail', 'checkout'],
  },
  {
    id: 'prod-cogniflow',
    title: 'CogniFlow AI™',
    description: 'Supervised workflow orchestration with enterprise RAG and governance.',
    href: '/saas/cogniflow-ai',
    category: 'Products',
    badge: 'Pilot',
    keywords: ['cogniflow-ai', 'ai', 'agents', 'workflows'],
  },
  {
    id: 'srv-ai-ml',
    title: 'AI & ML Integration',
    description: 'Enterprise knowledge retrieval, supervised AI workflows, and model governance.',
    href: '/services/ai-ml-integration',
    category: 'Services',
    badge: 'Service',
    keywords: ['ai-ml-integration', 'ai', 'ml', 'service', 'engineering'],
  },
  {
    id: 'static-legal-privacy',
    title: 'Privacy Policy',
    description: 'How CoVision Infotech handles inquiry data, retention, and CoCommerce data rights.',
    href: '/legal/privacy-policy',
    category: 'FAQs',
    badge: 'Legal',
    keywords: ['privacy', 'policy', 'gdpr'],
  },
  {
    id: 'prod-faq-cocommerce-0',
    title: 'How long does CoCommerce™ integration typically take?',
    description: 'CoCommerce™: Typical integration takes 2 to 4 weeks depending on ERP systems.',
    href: '/saas/cocommerce#readiness',
    category: 'FAQs',
    badge: 'CoCommerce™',
    keywords: ['cocommerce', 'faq', 'integration'],
  },
]

describe('Global Search UI, Portal Layering & Ranking Logic', () => {
  it('normalizes trademark symbols, hyphens, and whitespace consistently', () => {
    expect(normalizeSearchText('CoCommerce™')).toBe('cocommerce')
    expect(normalizeSearchText('CogniFlow-AI™ (v2)')).toBe('cogniflow ai v2')
    expect(normalizeSearchText('  AI / ML   Integration  ')).toBe('ai ml integration')
  })

  it('matches hyphenless, hyphenated, and trademarked queries and prioritizes product pages over FAQs/legal', () => {
    for (const q of ['CoCommerce', 'co-commerce', 'cocommerce™']) {
      const res = filterAndRankSearchItems(SAMPLE_ITEMS, { category: 'All', query: q })
      expect(res.items[0]?.id).toBe('prod-cocommerce')
      expect(res.totalMatches).toBeGreaterThanOrEqual(2)
    }

    const aiRes = filterAndRankSearchItems(SAMPLE_ITEMS, { category: 'All', query: 'CogniFlow AI' })
    expect(aiRes.items[0]?.id).toBe('prod-cogniflow')
  })

  it('respects category filter and reports totalMatches separately from slice limit', () => {
    const emptyQueryRes = filterAndRankSearchItems(SAMPLE_ITEMS, {
      category: 'All',
      query: '',
      defaultLimit: 2,
    })
    expect(emptyQueryRes.items).toHaveLength(2)
    expect(emptyQueryRes.totalMatches).toBe(SAMPLE_ITEMS.length)

    const faqOnly = filterAndRankSearchItems(SAMPLE_ITEMS, {
      category: 'FAQs',
      query: 'cocommerce',
    })
    expect(faqOnly.items.every((item) => item.category === 'FAQs')).toBe(true)
    expect(faqOnly.items[0]?.id).toBe('prod-faq-cocommerce-0')
  })

  it('renders GlobalSearchModal via createPortal above CookieConsentBanner within 100dvh viewport bounds', () => {
    const modalSrc = readWebFile('src/components/layout/GlobalSearchModal.tsx')
    const cookieSrc = readWebFile('src/components/shared/CookieConsentBanner.tsx')

    // Portal renders onto document.body so header z-50 stacking context does not trap it
    expect(modalSrc).toContain('createPortal(')
    expect(modalSrc).toContain('document.body')

    // Overlay z-[110] stays well above CookieConsentBanner (z-[75] / z-[80])
    expect(modalSrc).toContain('z-[110]')
    expect(cookieSrc).toMatch(/z-\[(75|80)\]/)

    // Viewport-safe flex height constraints ensure keyboard hint footer never clips off-screen
    expect(modalSrc).toContain('max-h-[min(640px,calc(100dvh-2rem))]')
    expect(modalSrc).toContain('sm:max-h-[min(640px,calc(100dvh-5.5rem))]')
    expect(modalSrc).toContain('min-h-0')
    expect(modalSrc).toContain('overscroll-contain')

    // Scroll lock, arrow-key scrollIntoView, Tab trap, and retry fallback on API error
    expect(modalSrc).toContain("document.body.style.overflow = 'hidden'")
    expect(modalSrc).toContain("scrollIntoView({ block: 'nearest' })")
    expect(modalSrc).toContain('fetchError')
    expect(modalSrc).toContain('Retry')
  })

  it('orders /api/search index so Products and Services lead secondary company/legal/FAQ pages', () => {
    const apiSrc = readWebFile('src/routes/api/search.ts')
    const prodLoopIdx = apiSrc.indexOf('for (const prod of productsRes.products)')
    const srvLoopIdx = apiSrc.indexOf('for (const srv of servicesRes.services)')
    const secondaryPushIdx = apiSrc.indexOf('items.push(...SECONDARY_STATIC_ITEMS')

    expect(prodLoopIdx).toBeGreaterThan(-1)
    expect(srvLoopIdx).toBeGreaterThan(prodLoopIdx)
    expect(secondaryPushIdx).toBeGreaterThan(srvLoopIdx)
  })
})
