import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  BookOpen,
  Building2,
  CornerDownLeft,
  HelpCircle,
  Layers,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import {
  filterAndRankSearchItems,
  SEARCH_CATEGORIES,
  type SearchCategoryFilter,
  type SearchIndexItem,
} from '../../lib/global-search'
import { trackAnalyticsEvent } from '../../lib/analytics'

interface GlobalSearchModalProps {
  open: boolean
  onClose: () => void
}

const EMPTY_SEARCH_ITEMS: SearchIndexItem[] = []
const emptySubscribe = () => () => {}
let cachedSearchItems: SearchIndexItem[] | null = null

function getCategoryIcon(category: SearchIndexItem['category']) {
  switch (category) {
    case 'Products':
      return Sparkles
    case 'Services':
      return Layers
    case 'Industries':
      return Building2
    case 'Work':
      return ArrowRight
    case 'Insights':
      return BookOpen
    case 'FAQs':
    default:
      return HelpCircle
  }
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ open, onClose }) => {
  const navigate = useNavigate()
  const dialogRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const resultsListRef = useRef<HTMLDivElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const didNavigateRef = useRef(false)

  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<SearchCategoryFilter>('All')
  const [fetchedItems, setFetchedItems] = useState<SearchIndexItem[]>(cachedSearchItems || [])
  const [hasLoaded, setHasLoaded] = useState(Boolean(cachedSearchItems))
  const [fetchError, setFetchError] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const [activeIndex, setActiveIndex] = useState(0)

  const cachedReady = Boolean(cachedSearchItems && cachedSearchItems.length > 0)
  const items = open ? (cachedSearchItems || fetchedItems) : EMPTY_SEARCH_ITEMS
  const loading = open && !cachedReady && !hasLoaded

  // Lock background scroll & restore trigger focus when closing without route navigation
  useEffect(() => {
    if (!open || typeof document === 'undefined') return

    didNavigateRef.current = false
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 20)

    return () => {
      window.clearTimeout(focusTimer)
      document.body.style.overflow = previousOverflow
      if (!didNavigateRef.current && previousFocusRef.current?.isConnected) {
        previousFocusRef.current.focus()
      }
    }
  }, [open])

  // Fetch and cache the global search index, retrying cleanly on transient failures
  useEffect(() => {
    if (!open || (cachedSearchItems && cachedSearchItems.length > 0)) {
      return
    }

    let cancelled = false

    fetch('/api/search')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ok?: boolean; items?: SearchIndexItem[] } | null) => {
        if (cancelled) return
        if (data?.ok && Array.isArray(data.items) && data.items.length > 0) {
          cachedSearchItems = data.items
          setFetchedItems(data.items)
          setFetchError(false)
        } else {
          setFetchError(true)
        }
        setHasLoaded(true)
      })
      .catch(() => {
        if (!cancelled) {
          setFetchError(true)
          setHasLoaded(true)
        }
      })

    return () => {
      cancelled = true
    }
  }, [open, retryCount])

  const filteredResult = useMemo(
    () =>
      filterAndRankSearchItems(items, {
        category,
        query,
        defaultLimit: 10,
        searchLimit: 14,
      }),
    [items, category, query],
  )
  const filteredItems = filteredResult.items

  const clampedIndex = Math.min(activeIndex, Math.max(0, filteredItems.length - 1))

  // Keep arrow-key highlighted item visible inside scrollable results container
  useEffect(() => {
    if (!open || filteredItems.length === 0) return
    const activeEl = resultsListRef.current?.querySelector<HTMLElement>(
      `[data-search-index="${clampedIndex}"]`,
    )
    activeEl?.scrollIntoView({ block: 'nearest' })
  }, [open, clampedIndex, filteredItems.length])

  const handleClose = useCallback(() => {
    onClose()
  }, [onClose])

  const handleSelectItem = useCallback(
    (item: SearchIndexItem) => {
      didNavigateRef.current = true
      trackAnalyticsEvent('global_search_selected', {
        category: item.category,
        page_path: item.href,
        result_count: filteredItems.length,
      })
      onClose()
      setQuery('')
      setCategory('All')
      setActiveIndex(0)

      if (item.href.includes('#') || item.href.includes('?')) {
        window.location.assign(item.href)
        return
      }
      void navigate({ to: item.href as never })
    },
    [filteredItems.length, navigate, onClose],
  )

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        handleClose()
        return
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => el.offsetParent !== null)

        if (focusables.length > 0) {
          const first = focusables[0]
          const last = focusables[focusables.length - 1]
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault()
            last.focus()
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault()
            first.focus()
          }
        }
        return
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveIndex((prev) =>
          filteredItems.length === 0 ? 0 : (prev + 1) % filteredItems.length,
        )
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveIndex((prev) =>
          filteredItems.length === 0
            ? 0
            : (prev - 1 + filteredItems.length) % filteredItems.length,
        )
        return
      }
      if (e.key === 'Enter' && document.activeElement === inputRef.current && filteredItems[clampedIndex]) {
        e.preventDefault()
        handleSelectItem(filteredItems[clampedIndex])
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, filteredItems, clampedIndex, handleClose, handleSelectItem])

  if (!mounted || typeof document === 'undefined') {
    return null
  }

  const countLabel =
    filteredResult.totalMatches > filteredItems.length
      ? `${filteredItems.length} of ${filteredResult.totalMatches} results`
      : `${filteredItems.length} results shown`

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Global site search"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose()
          }}
          className="fixed inset-0 z-[110] flex items-start justify-center px-3 py-4 sm:p-6 sm:pt-14 sm:pb-8 bg-[#0B132B]/60 backdrop-blur-xs font-inter-tight overflow-hidden"
        >
          <motion.div
            ref={dialogRef}
            initial={{ opacity: 0.92, scale: 0.98, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -8 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 shadow-[0_30px_80px_-16px_rgba(6,14,27,0.45)] overflow-hidden flex flex-col max-h-[min(640px,calc(100dvh-2rem))] sm:max-h-[min(640px,calc(100dvh-5.5rem))]"
          >
            {/* Search Input Header */}
            <div className="shrink-0 px-4 py-3.5 border-b border-slate-200 dark:border-[#3A506B]/65 flex items-center gap-3">
              <Search className="size-4.5 text-[#0052cb] dark:text-slate-200 shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                role="searchbox"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setActiveIndex(0)
                }}
                placeholder="Search products, services, industries, case studies, or FAQs..."
                aria-label="Search CoVision Infotech"
                className="flex-1 min-w-0 bg-transparent text-base text-[#0A1628] dark:text-slate-100 placeholder-slate-500 dark:placeholder-slate-400 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cb] dark:focus-visible:ring-[#7CD5C7]"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    setActiveIndex(0)
                    inputRef.current?.focus()
                  }}
                  className="text-xs font-semibold text-slate-500 dark:text-slate-300 hover:text-[#0A1628] dark:hover:text-[#7CD5C7] px-2 py-1 rounded cursor-pointer shrink-0"
                >
                  Clear
                </button>
              ) : null}
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close global search"
                className="size-8 shrink-0 rounded-lg text-slate-600 dark:text-slate-300 hover:text-[#0A1628] dark:hover:text-[#7CD5C7] hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            {/* Category Filter Pills */}
            <div className="shrink-0 px-4 py-2.5 bg-[#F8FAFC] dark:bg-[#0B132B] border-b border-slate-200/80 dark:border-[#3A506B]/65 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {SEARCH_CATEGORIES.map((cat) => {
                const isSelected = category === cat
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setCategory(cat)
                      setActiveIndex(0)
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? 'bg-[#0052cb] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B]'
                        : 'bg-white dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 text-slate-600 dark:text-slate-300 hover:text-[#0A1628] dark:hover:text-[#7CD5C7]'
                    }`}
                  >
                    {cat}
                  </button>
                )
              })}
            </div>

            {/* Results List */}
            <div
              ref={resultsListRef}
              role="listbox"
              aria-label="Search results"
              className="p-2.5 overflow-y-auto overscroll-contain flex-1 min-h-0 space-y-1"
            >
              {loading && items.length === 0 ? (
                <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-300">
                  <Loader2 className="size-4 animate-spin text-[#0052cb] dark:text-slate-200" aria-hidden="true" />
                  <span>Loading site index...</span>
                </div>
              ) : fetchError && items.length === 0 ? (
                <div className="py-12 px-4 text-center space-y-3">
                  <p className="font-bricolage text-sm font-bold text-[#0A1628] dark:text-slate-100">
                    Unable to load search index
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-300">
                    A temporary connection issue prevented loading site pages.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setHasLoaded(false)
                      setFetchError(false)
                      setRetryCount((c) => c + 1)
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0052cb] hover:bg-[#003da8] text-white dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] dark:text-[#0B132B] text-xs font-semibold cursor-pointer transition-colors"
                  >
                    <RefreshCw className="size-3.5" aria-hidden="true" />
                    Retry
                  </button>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="py-12 px-4 text-center space-y-2">
                  <p className="font-bricolage text-sm font-bold text-[#0A1628] dark:text-slate-100">
                    {query.trim()
                      ? `No matching pages found for “${query}”`
                      : `No pages listed in ${category}`}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-300">
                    Try searching for a product (CRM, HRMS, Wealthfound), service (Cloud, AI), or sector (FinTech, CA).
                  </p>
                </div>
              ) : (
                filteredItems.map((item, idx) => {
                  const Icon = getCategoryIcon(item.category)
                  const isHighlighted = idx === clampedIndex
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={isHighlighted}
                      data-search-index={idx}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelectItem(item)}
                      className={`w-full text-left px-3.5 py-3 rounded-xl border transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                        isHighlighted
                          ? 'bg-blue-50/75 dark:bg-[#3A506B]/45 border-blue-200/90 dark:border-[#3A506B]'
                          : 'bg-white dark:bg-[#1C2541] border-transparent hover:bg-slate-50 dark:hover:bg-[#3A506B]/45'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`mt-0.5 size-8 rounded-lg flex items-center justify-center shrink-0 ${
                            isHighlighted
                              ? 'bg-[#0052cb] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B]'
                              : 'bg-slate-100 dark:bg-[#1C2541] text-[#0052cb] dark:text-slate-200'
                          }`}
                        >
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bricolage text-sm font-bold text-[#0A1628] dark:text-slate-100">
                              {item.title}
                            </span>
                            {item.badge ? (
                              <span className="px-2 py-0.5 rounded-full bg-white dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 font-mono text-[0.625rem] font-semibold text-slate-600 dark:text-slate-300">
                                {item.badge}
                              </span>
                            ) : null}
                          </div>
                          <p className="text-xs text-[#425466] dark:text-slate-300 line-clamp-1 mt-0.5">
                            {item.description}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-[0.625rem] uppercase tracking-wider text-slate-600 dark:text-slate-300 shrink-0 mt-1">
                        {item.category}
                      </span>
                    </button>
                  )
                })
              )}
            </div>

            {/* Keyboard Hint Footer */}
            <div className="shrink-0 px-4 py-2.5 bg-[#F8FAFC] dark:bg-[#0B132B] border-t border-slate-200/80 dark:border-[#3A506B]/65 flex flex-wrap items-center justify-between gap-2 text-[0.6875rem] font-mono text-slate-500 dark:text-slate-300">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <kbd className="vercel-kbd">↑↓</kbd> navigate
                </span>
                <span className="inline-flex items-center gap-1">
                  <CornerDownLeft className="size-3" aria-hidden="true" /> open
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="vercel-kbd">Esc</kbd> close
                </span>
              </div>
              <span>{countLabel}</span>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  )
}
