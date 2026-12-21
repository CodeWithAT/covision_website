import fs from 'node:fs'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  applyDocumentTheme,
  readStoredTheme,
  THEME_INIT_SCRIPT,
  THEME_STORAGE_KEY,
  THEME_UPDATED_EVENT,
  toggleSiteTheme,
} from '../src/lib/theme'

function collectTsxFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...collectTsxFiles(full))
    } else if (full.endsWith('.tsx')) {
      out.push(full)
    }
  }
  return out
}

const origWindow = globalThis.window
const origDocument = globalThis.document
const origCustomEvent = globalThis.CustomEvent

afterEach(() => {
  globalThis.window = origWindow
  globalThis.document = origDocument
  globalThis.CustomEvent = origCustomEvent
})

function installMockDom(initialStored: string | null = null) {
  const store = new Map<string, string>()
  if (initialStored !== null) {
    store.set(THEME_STORAGE_KEY, initialStored)
  }

  const classes = new Set<string>()
  const dispatched: string[] = []
  const dataset: Record<string, string> = {}
  const style: Record<string, string> = {}

  const mockDocument = {
    documentElement: {
      dataset,
      style,
      classList: {
        toggle: (token: string, force?: boolean) => {
          const shouldAdd = typeof force === 'boolean' ? force : !classes.has(token)
          if (shouldAdd) classes.add(token)
          else classes.delete(token)
          return shouldAdd
        },
        contains: (token: string) => classes.has(token),
      },
    },
  } as unknown as Document

  class MockCustomEvent<T> {
    type: string
    detail: T | undefined
    constructor(type: string, init?: { detail?: T }) {
      this.type = type
      this.detail = init?.detail
    }
  }

  const mockWindow = {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, val: string) => {
        store.set(key, val)
      },
    },
    dispatchEvent: (event: Event) => {
      dispatched.push(event.type)
      return true
    },
  } as unknown as Window & typeof globalThis

  globalThis.document = mockDocument
  globalThis.window = mockWindow
  globalThis.CustomEvent = MockCustomEvent as unknown as typeof CustomEvent

  return { store, classes, dataset, style, dispatched }
}

describe('Dark & Light Theme Shift Architecture', () => {
  it('defaults to light when storage is empty and toggles cleanly between light and dark', () => {
    const dom = installMockDom(null)
    expect(readStoredTheme()).toBe('light')

    const next = toggleSiteTheme()
    expect(next).toBe('dark')
    expect(dom.classes.has('dark')).toBe(true)
    expect(dom.dataset.theme).toBe('dark')
    expect(dom.style.colorScheme).toBe('dark')
    expect(dom.store.get(THEME_STORAGE_KEY)).toBe('dark')
    expect(dom.dispatched).toContain(THEME_UPDATED_EVENT)

    applyDocumentTheme('light')
    expect(readStoredTheme()).toBe('light')
    expect(dom.classes.has('dark')).toBe(false)
    expect(dom.dataset.theme).toBe('light')
    expect(dom.style.colorScheme).toBe('light')
  })

  it('provides a synchronous zero-FOUC head bootstrap script', () => {
    expect(THEME_INIT_SCRIPT).toContain(THEME_STORAGE_KEY)
    expect(THEME_INIT_SCRIPT).toContain("classList.toggle('dark'")
    expect(THEME_INIT_SCRIPT).toContain('colorScheme')
  })

  it('configures Tailwind v4 class-based @custom-variant dark and Navy-Teal palette tokens', () => {
    const css = fs.readFileSync(path.resolve(__dirname, '../src/styles/app.css'), 'utf8')
    expect(css).toContain('@custom-variant dark (&:where(.dark, .dark *));')
    expect(css).toContain('html.dark')
    expect(css).toContain('--color-paper: #0B132B')
    expect(css).toContain('--color-paper-deep: #1C2541')
    expect(css).toContain('--color-slate-surface: #3A506B')
    expect(css).toContain('--color-accent-cyan: #7CD5C7')
    expect(css).toContain('--color-ink: #F8FAFC')
    expect(css).toContain('--color-ink-secondary: #CBD5E1')
    expect(css).not.toContain('#050B14')
    expect(css).not.toContain('#38bdf8')
  })

  it('wires suppressHydrationWarning, THEME_INIT_SCRIPT, and ThemeToggleButton in header and footer', () => {
    const rootSrc = fs.readFileSync(path.resolve(__dirname, '../src/routes/__root.tsx'), 'utf8')
    const navSrc = fs.readFileSync(
      path.resolve(__dirname, '../src/components/layout/CoVisionNavbar.tsx'),
      'utf8',
    )
    const footerSrc = fs.readFileSync(
      path.resolve(__dirname, '../src/components/layout/CoVisionFooter.tsx'),
      'utf8',
    )

    expect(rootSrc).toContain('suppressHydrationWarning')
    expect(rootSrc).toContain('THEME_INIT_SCRIPT')
    expect(navSrc).toContain('ThemeToggleButton')
    expect(footerSrc).toContain('ThemeToggleButton')
  })

  it('keeps explicit dark-safe surface contrast on CtaPill and across all TSX files without navy/cyan AI glow regressions', () => {
    const ctaSrc = fs.readFileSync(path.resolve(__dirname, '../src/components/ui/CtaPill.tsx'), 'utf8')
    expect(ctaSrc).toContain('bg-[#0A1628] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B]')

    const srcRoot = path.resolve(__dirname, '../src')
    const tsxFiles = collectTsxFiles(srcRoot)
    const contrastTraps: string[] = []
    const aiBlueRegressions: string[] = []
    const forbiddenBlueRe = /#050B14|#0B1526|#101E36|#060E1B|#0D2552|\bsky-(?:300|400|500)\b|#38bdf8|rgba\(0,102,255|\bblur-[23]xl\b|dark:bg-\[#0052cb\]|dark:border-\[#0052cb\]|dark:hover:bg-\[#003da8\]|<body[^>]*dark:bg-\[#7CD5C7\]/i
    const unguardedDarkBgBlueRe = /(?:^|[\s"'`])bg-\[#0052cb\]/

    for (const file of tsxFiles) {
      const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/)
      lines.forEach((line, idx) => {
        if (/\bbg-ink\b/.test(line) || /\bbg-white\s+text-ink\b/.test(line)) {
          contrastTraps.push(`${path.relative(srcRoot, file)}:${idx + 1}`)
        }
        if (forbiddenBlueRe.test(line)) {
          aiBlueRegressions.push(`${path.relative(srcRoot, file)}:${idx + 1}`)
        }
        if (unguardedDarkBgBlueRe.test(line) && !line.includes('dark:bg-') && !line.includes('dark:!bg-')) {
          aiBlueRegressions.push(`${path.relative(srcRoot, file)}:${idx + 1}`)
        }
        if (/selection:bg-\[#0052cb\]/.test(line) && !line.includes('dark:selection:bg-')) {
          aiBlueRegressions.push(`${path.relative(srcRoot, file)}:${idx + 1}`)
        }
        if (/focus:bg-\[#0052cb\]/.test(line) && !line.includes('dark:focus:bg-')) {
          aiBlueRegressions.push(`${path.relative(srcRoot, file)}:${idx + 1}`)
        }
      })
    }

    expect(contrastTraps).toEqual([])
    expect(aiBlueRegressions).toEqual([])
  })
})
