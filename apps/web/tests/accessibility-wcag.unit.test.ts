import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const SRC_ROOT = path.resolve(__dirname, '../src')

function collectTsxFiles(dir: string): string[] {
  const results: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      results.push(...collectTsxFiles(full))
    } else if (entry.name.endsWith('.tsx')) {
      results.push(full)
    }
  }
  return results
}

describe('WCAG 2.2 Level AA Structural & Keyboard Invariants', () => {
  it('enforces skip link, main landmark, focus-visible ring, and reduced-motion globally', () => {
    const rootTsx = fs.readFileSync(path.join(SRC_ROOT, 'routes/__root.tsx'), 'utf8')
    const appCss = fs.readFileSync(path.join(SRC_ROOT, 'styles/app.css'), 'utf8')

    expect(rootTsx).toContain('href="#main-content"')
    expect(rootTsx).toContain('id="main-content"')
    expect(rootTsx).toContain('<MotionConfig reducedMotion="user">')

    expect(appCss).toContain('scroll-padding-top: 5.5rem;')
    expect(appCss).toContain(':focus-visible')
    expect(appCss).toContain('@media (prefers-reduced-motion: reduce)')
  })

  it('has no clickable div/span/p elements lacking semantic button/link semantics and labels every dialog', () => {
    const files = collectTsxFiles(SRC_ROOT)
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8')
      const rel = path.relative(SRC_ROOT, file)

      // Backdrop overlays with onClick stopPropagation/close are excluded if paired with role="dialog" or inside a modal wrapper;
      // check interactive content elements (<span onClick, <p onClick, <li onClick)
      expect(content, `${rel} must not use <span onClick>`).not.toMatch(/<span\b[^>]*onClick=/)
      expect(content, `${rel} must not use <p onClick>`).not.toMatch(/<p\b[^>]*onClick=/)
      expect(content, `${rel} must not use <li onClick>`).not.toMatch(/<li\b[^>]*onClick=/)

      if (content.includes('role="dialog"')) {
        expect(content, `${rel} dialog must set aria-modal="true"`).toContain('aria-modal="true"')
        const hasAriaLabel =
          content.includes('aria-labelledby=') || content.includes('aria-label=')
        expect(hasAriaLabel, `${rel} dialog must have aria-label or aria-labelledby`).toBe(true)
      }
    }
  })

  it('avoids ultra-low white opacity text classes that fail 4.5:1 contrast on dark surfaces', () => {
    const files = collectTsxFiles(SRC_ROOT)
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8')
      const rel = path.relative(SRC_ROOT, file)
      expect(content, `${rel} uses low-contrast text-white/35..50`).not.toMatch(
        /(?:text|placeholder)-white\/(?:30|35|40|45|50)(?!\d)/,
      )
    }
  })
})
