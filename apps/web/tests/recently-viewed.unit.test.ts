import { describe, expect, it } from 'vitest'
import {
  isExcludedRecentPath,
  MAX_RECENT_ITEMS,
  resolveRecentMeta,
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
})
