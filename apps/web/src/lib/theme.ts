import { useSyncExternalStore } from 'react'

export type SiteTheme = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'covision-theme-v2'
export const THEME_UPDATED_EVENT = 'covision-theme-updated'

/** Inline zero-FOUC bootstrap script executed synchronously inside <head>. Default is always light (white). */
export const THEME_INIT_SCRIPT = `(function(){try{localStorage.removeItem('covision-theme');var t=localStorage.getItem('${THEME_STORAGE_KEY}');var dark=t==='dark';var root=document.documentElement;root.classList.toggle('dark',dark);root.dataset.theme=dark?'dark':'light';root.style.colorScheme=dark?'dark':'light';}catch(e){}})();`

export function readStoredTheme(): SiteTheme {
  if (typeof window === 'undefined') return 'light'
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (raw === 'dark' || raw === 'light') return raw
  } catch {
    // Ignore storage access errors in private contexts.
  }
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

export function applyDocumentTheme(theme: SiteTheme): void {
  if (typeof document === 'undefined') return
  const isDark = theme === 'dark'
  const root = document.documentElement
  root.classList.toggle('dark', isDark)
  root.dataset.theme = theme
  root.style.colorScheme = theme

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Ignore storage write errors.
  }

  window.dispatchEvent(new CustomEvent<SiteTheme>(THEME_UPDATED_EVENT, { detail: theme }))
}

export function toggleSiteTheme(): SiteTheme {
  const next: SiteTheme = readStoredTheme() === 'dark' ? 'light' : 'dark'
  applyDocumentTheme(next)
  return next
}

function subscribeTheme(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  const onStorage = (e: StorageEvent) => {
    if (e.key === THEME_STORAGE_KEY) callback()
  }
  window.addEventListener(THEME_UPDATED_EVENT, callback)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(THEME_UPDATED_EVENT, callback)
    window.removeEventListener('storage', onStorage)
  }
}

export function useSiteTheme(): { theme: SiteTheme; toggleTheme: () => void; setTheme: (t: SiteTheme) => void } {
  const theme = useSyncExternalStore<SiteTheme>(subscribeTheme, readStoredTheme, () => 'light')
  return {
    theme,
    toggleTheme: () => {
      toggleSiteTheme()
    },
    setTheme: (next: SiteTheme) => {
      applyDocumentTheme(next)
    },
  }
}
