import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { getBalancedDividerGridClass, getBalancedGridClass } from '../src/lib/layout-grid'

const WEB_ROOT = path.resolve(__dirname, '..')

function readWebFile(relPath: string): string {
  return fs.readFileSync(path.join(WEB_ROOT, relPath), 'utf8')
}

describe('Adaptive Layout Grids & Service Proof Symmetry', () => {
  it('returns balanced column counts so single or dual cards never leave empty gaps', () => {
    expect(getBalancedGridClass(1, 3)).toBe('grid-cols-1')
    expect(getBalancedGridClass(2, 3)).toBe('grid-cols-1 md:grid-cols-2')
    expect(getBalancedGridClass(3, 3)).toBe('grid-cols-1 md:grid-cols-2 lg:grid-cols-3')
    expect(getBalancedGridClass(4, 4)).toBe('grid-cols-1 md:grid-cols-2 lg:grid-cols-4')

    expect(getBalancedDividerGridClass(1, 3)).toBe('grid-cols-1')
    expect(getBalancedDividerGridClass(2, 3)).toBe('grid-cols-1 sm:grid-cols-2')
    expect(getBalancedDividerGridClass(3, 3)).toBe('grid-cols-1 sm:grid-cols-3')
    expect(getBalancedDividerGridClass(4, 4)).toBe('grid-cols-1 sm:grid-cols-2 lg:grid-cols-4')
  })

  it('uses adaptive grids and balanced Proof card alignment in Service detail pages', () => {
    const serviceSrc = readWebFile('src/routes/services.$slug.tsx')
    expect(serviceSrc).toContain('getBalancedGridClass(featuredCaseStudies.length, 2)')
    expect(serviceSrc).toContain('getBalancedGridClass(service.deliverables.length, 3)')
    expect(serviceSrc).toContain('items-stretch')
    expect(serviceSrc).toContain('Representative Profile')
    expect(serviceSrc).toContain('Adjacent Profile')
  })

  it('applies adaptive grids across SaaS, Case Studies, Blog, Videos, Resources, and Categories', () => {
    for (const relPath of [
      'src/routes/saas.$slug.tsx',
      'src/routes/case-studies.index.tsx',
      'src/routes/case-studies.$slug.tsx',
      'src/routes/blog.index.tsx',
      'src/routes/videos.index.tsx',
      'src/routes/resources.index.tsx',
      'src/routes/categories.$slug.tsx',
      'src/routes/industries.tsx',
      'src/routes/ai.tsx',
      'src/routes/insights.tsx',
      'src/components/home/OurWorkSpotlightSection.tsx',
      'src/components/shared/TestimonialsAndProofSection.tsx',
    ]) {
      expect(readWebFile(relPath)).toContain('getBalancedGridClass(')
    }
  })

  it('prevents internal claim IDs and textbook phrasing on public routes/components while preserving Recently Viewed', () => {
    const governance = readWebFile('src/components/about/AboutGovernanceSection.tsx')
    expect(governance).not.toMatch(/\bCLM-\d+/i)
    expect(governance).not.toContain('placeholder bios')

    const services = readWebFile('src/routes/services.$slug.tsx')
    expect(services).not.toContain('How we measure:')
    expect(services).not.toContain('We do not promise specific results')

    const recentWidget = readWebFile('src/components/shared/RecentlyViewedWidget.tsx')
    expect(recentWidget).toContain('Recently Viewed')
    expect(recentWidget).toContain('readRecentlyViewed')
    const continueStrip = readWebFile('src/components/shared/ContinueExploringStrip.tsx')
    expect(continueStrip).toContain('readRecentlyViewed')
  })
})
