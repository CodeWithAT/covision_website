import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import type { SearchIndexItem } from '../../routes/api/search'
import { trackAnalyticsEvent } from '../../lib/analytics'

interface GlobalSearchModalProps {
  open: boolean
  onClose: () => void
}

type SearchCategoryFilter = 'All' | SearchIndexItem['category']

const CATEGORIES: SearchCategoryFilter[] = [
  'All',
  'Products',
  'Services',
  'Industries',
  'Work',
  'Insights',
  'FAQs',
]

const EMPTY_SEARCH_ITEMS: SearchIndexItem[] = []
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
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<SearchCategoryFilter>('All')
  const [fetchedItems, setFetchedItems] = useState<SearchIndexItem[]>(cachedSearchItems || [])
  const [hasLoaded, setHasLoaded] = useState(Boolean(cachedSearchItems))
  const [activeIndex, setActiveIndex] = useState(0)

  const items = useMemo(
    () => (fetchedItems.length > 0 ? fetchedItems : cachedSearchItems || EMPTY_SEARCH_ITEMS),
    [fetchedItems],
  )
  const loading = open && !hasLoaded && items.length === 0

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30)

    if (cachedSearchItems && cachedSearchItems.length > 0) {
      return () => window.clearTimeout(timer)
    }

    let cancelled = false
    fetch('/api/search')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ok?: boolean; items?: SearchIndexItem[] } | null) => {
        if (cancelled) return
        if (data?.ok && Array.isArray(data.items)) {
          cachedSearchItems = data.items
          setFetchedItems(data.items)
        }
        setHasLoaded(true)
      })
      .catch(() => {
        if (!cancelled) setHasLoaded(true)
      })

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [open])

  const filteredItems = useMemo(() => {
    const byCat =
      category === 'All' ? items : items.filter((item) => item.category === category)

    const trimmed = query.trim().toLowerCase()
    if (!trimmed) {
      return byCat.slice(0, 10)
    }

    const tokens = trimmed.split(/\s+/).filter(Boolean)

    return byCat
      .map((item) => {
        const titleLower = item.title.toLowerCase()
        const descLower = item.description.toLowerCase()
        const kwLower = item.keywords.join(' ').toLowerCase()
        const catLower = `${item.category} ${item.badge || ''}`.toLowerCase()
        const haystack = `${titleLower} ${descLower} ${kwLower} ${catLower}`

        const matchesAll = tokens.every((tok) => haystack.includes(tok))
        if (!matchesAll) return { item, score: 0 }

        let score = 1
        for (const tok of tokens) {
          if (titleLower.includes(tok)) score += 6
          if (titleLower.startsWith(tok)) score += 4
          if (catLower.includes(tok)) score += 3
          if (kwLower.includes(tok)) score += 2
          if (descLower.includes(tok)) score += 1
        }
        return { item, score }
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map((entry) => entry.item)
  }, [items, category, query])

  const clampedIndex = Math.min(activeIndex, Math.max(0, filteredItems.length - 1))

  const handleSelectItem = useCallback(
    (item: SearchIndexItem) => {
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
        onClose()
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
      if (e.key === 'Enter' && filteredItems[clampedIndex]) {
        e.preventDefault()
        handleSelectItem(filteredItems[clampedIndex])
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, filteredItems, clampedIndex, onClose, handleSelectItem])

  return (
    <AnimatePresence>
      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Global site search"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose()
          }}
          className="fixed inset-0 z-[90] flex items-start justify-center p-4 sm:p-6 pt-16 sm:pt-24 bg-[#060E1B]/55 backdrop-blur-xs font-inter-tight"
        >
          <motion.div
            initial={{ opacity: 0.92, scale: 0.98, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -8 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-[0_30px_80px_-16px_rgba(6,14,27,0.45)] overflow-hidden flex flex-col max-h-[calc(100dvh-5rem)]"
          >
            {/* Search Input Bar */}
            <div className="px-4 py-3.5 border-b border-slate-200 flex items-center gap-3">
              <Search className="size-4.5 text-[#0052cb] shrink-0" aria-hidden="true" />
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
                className="flex-1 bg-transparent text-base text-[#0A1628] placeholder-slate-500 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cb]"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    setActiveIndex(0)
                    inputRef.current?.focus()
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-[#0A1628] px-2 py-1 rounded cursor-pointer"
                >
                  Clear
                </button>
              ) : null}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close global search"
                className="size-8 rounded-lg text-slate-600 hover:text-[#0A1628] hover:bg-slate-100 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            {/* Category Filter Pills */}
            <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-slate-200/80 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {CATEGORIES.map((cat) => {
                const isSelected = category === cat
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategory(cat)
                      setActiveIndex(0)
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? 'bg-[#0052cb] text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:text-[#0A1628]'
                    }`}
                  >
                    {cat}
                  </button>
                )
              })}
            </div>

            {/* Results List */}
            <div className="p-2.5 overflow-y-auto flex-1 space-y-1">
              {loading && items.length === 0 ? (
                <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 className="size-4 animate-spin text-[#0052cb]" aria-hidden="true" />
                  <span>Loading site index...</span>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="py-12 px-4 text-center space-y-2">
                  <p className="font-bricolage text-sm font-bold text-[#0A1628]">
                    No matching pages found for &ldquo;{query}&rdquo;
                  </p>
                  <p className="text-xs text-slate-500">
                    Try searching for a product (CoCommerce, CogniFlow AI), service (Cloud, AI), or sector (FinTech, Retail).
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
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelectItem(item)}
                      className={`w-full text-left px-3.5 py-3 rounded-xl border transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                        isHighlighted
                          ? 'bg-blue-50/75 border-blue-200/90'
                          : 'bg-white border-transparent hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`mt-0.5 size-8 rounded-lg flex items-center justify-center shrink-0 ${
                            isHighlighted
                              ? 'bg-[#0052cb] text-white'
                              : 'bg-slate-100 text-[#0052cb]'
                          }`}
                        >
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bricolage text-sm font-bold text-[#0A1628]">
                              {item.title}
                            </span>
                            {item.badge ? (
                              <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 font-mono text-[10px] font-semibold text-slate-600">
                                {item.badge}
                              </span>
                            ) : null}
                          </div>
                          <p className="text-xs text-[#425466] line-clamp-1 mt-0.5">
                            {item.description}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-slate-600 shrink-0 mt-1">
                        {item.category}
                      </span>
                    </button>
                  )
                })
              )}
            </div>

            {/* Keyboard Hint Footer */}
            <div className="px-4 py-2.5 bg-[#F8FAFC] border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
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
              <span>{filteredItems.length} results shown</span>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  )
}
