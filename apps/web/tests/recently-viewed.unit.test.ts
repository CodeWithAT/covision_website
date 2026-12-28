import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_QUICK_EXPLORE_ITEMS,
  isExcludedRecentPath,
  MAX_RECENT_ITEMS,
  resolveRecentMeta,
  resolveRecentThumbnail,
} from '../src/lib/recently-viewed'

describe('Phase 5 Recently Viewed Privacy & Capping Rules (Roadmap Section 9.1)', () => {
  it('enforces a strict 3-5 item cap (MAX_RECENT_ITEMS = 5)', () => {
    expect(MAX_RECENT_ITEMS).toBe(5)
  })

  it('strictly excludes contact, enquiry, login, payment, admin, api, and preview routes', () => {
    const forbiddenPaths = [
      '/',
      '/contact',
      '/contact/',
      '/enquiry',
      '/admin',
      '/admin/leads',
      '/preview/articles/test',
      '/api/leads',
      '/login',
      '/signin',
      '/payment',
      '/checkout',
      '/account/settings',
    ]

    for (const p of forbiddenPaths) {
      expect(isExcludedRecentPath(p)).toBe(true)
      expect(resolveRecentMeta(p)).toBeNull()
    }
  })

  it('resolves clean metadata for public services, industries, products, case studies, and insights', () => {
    expect(resolveRecentMeta('/industries')?.title).toBe('Industries We Serve')
    expect(resolveRecentMeta('/saas/multi-tenant-crm')?.category).toBe('saas')
    expect(resolveRecentMeta('/services/software-engineering')?.title).toBe(
      'Custom Software Development',
    )
    expect(resolveRecentMeta('/case-studies/aura-health-ai')?.category).toBe('work')
    expect(resolveRecentMeta('/blog/living-technology-tanstack-start-poc')?.category).toBe('work')
  })

  it('maps every recently viewed route and category to an existing WebP thumbnail on disk', () => {
    const publicDir = path.resolve(__dirname, '../public')
    const samplePairs: Array<[string, 'ai' | 'cloud' | 'software' | 'saas' | 'work' | 'company']> = [
      ...DEFAULT_QUICK_EXPLORE_ITEMS.map((item) => [item.path, item.category] as [string, typeof item.category]),
      ['/services/app-development', 'software'],
      ['/services/data-analytics', 'ai'],
      ['/services/ux-ui-design', 'software'],
      ['/saas/multi-tenant-crm', 'saas'],
      ['/saas/enterprise-hrms-ats', 'saas'],
      ['/saas/wealthfound', 'saas'],
      ['/security', 'company'],
      ['/partners', 'company'],
      ['/case-studies/retail-modernization', 'work'],
      ['/living-tech', 'cloud'],
    ]

    for (const [routePath, cat] of samplePairs) {
      const thumb = resolveRecentThumbnail(routePath, cat)
      expect(thumb).toMatch(/^\/cms-media\/.+\.webp$/)
      expect(fs.existsSync(path.join(publicDir, thumb.slice(1))), `${thumb} must exist`).toBe(true)
    }
  })
})
