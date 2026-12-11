import React, { useEffect, useState } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { History, Trash2 } from 'lucide-react'
import { COOKIE_CONSENT_UPDATED_EVENT } from '../../lib/cookie-consent'
import {
  clearRecentlyViewed,
  DEFAULT_QUICK_EXPLORE_ITEMS,
  readRecentlyViewed,
  type RecentlyViewedItem,
} from '../../lib/recently-viewed'
import { HoverArrow } from '../ui/HoverArrow'
import { SmartLink } from '../ui/SmartLink'

interface ContinueExploringStripProps {
  contextTitle?: string
  className?: string
}

const CATEGORY_LABELS: Record<RecentlyViewedItem['category'], string> = {
  ai: 'AI & Data',
  cloud: 'Cloud',
  software: 'Service',
  saas: 'Product',
  work: 'Insights & Work',
  company: 'Company',
}

export const ContinueExploringStrip: React.FC<ContinueExploringStripProps> = ({
  contextTitle = 'Continue Exploring',
  className = '',
}) => {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const [mounted, setMounted] = useState(false)
  const [historyItems, setHistoryItems] = useState<RecentlyViewedItem[]>([])

  useEffect(() => {
    const sync = () => {
      setMounted(true)
      setHistoryItems(readRecentlyViewed())
    }
    const raf = window.requestAnimationFrame(sync)
    window.addEventListener(COOKIE_CONSENT_UPDATED_EVENT, sync)
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener(COOKIE_CONSENT_UPDATED_EVENT, sync)
    }
  }, [pathname])

  const normalizedCurrent = pathname === '/' ? '/' : pathname.replace(/\/+$/, '')
  const filteredHistory = historyItems
    .filter((item) => item.path !== normalizedCurrent)
    .slice(0, 5)
  const hasHistory = mounted && filteredHistory.length > 0
  const displayItems = hasHistory
    ? filteredHistory
    : DEFAULT_QUICK_EXPLORE_ITEMS.filter((item) => item.path !== normalizedCurrent).slice(0, 3)

  const handleClearHistory = () => {
    clearRecentlyViewed()
    setHistoryItems([])
  }

  return (
    <section
      aria-label="Recently viewed pages"
      className={`rounded-3xl bg-white dark:bg-[#111114] border border-slate-200/90 dark:border-white/15 p-5 sm:p-6 shadow-2xs font-inter-tight ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-dashed border-slate-200 dark:border-white/15">
        <div className="flex items-center gap-2.5">
          <span className="size-8 rounded-xl bg-blue-50 border border-blue-100 text-[#0052cb] flex items-center justify-center shrink-0">
            <History className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-bricolage text-sm sm:text-base font-bold text-[#0A1628] leading-tight">
              {hasHistory ? contextTitle : 'Recommended Starting Points'}
            </h2>
            <p className="text-[11px] text-slate-500">
              {hasHistory
                ? 'Your recent non-sensitive pages stored locally in this browser (max 5 items, 24h auto-expiry).'
                : 'Jump quickly into CoVision services, products, or technical resources.'}
            </p>
          </div>
        </div>

        {hasHistory ? (
          <button
            type="button"
            onClick={handleClearHistory}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 hover:border-rose-300 dark:hover:border-rose-400/50 bg-[#F8FAFC] dark:bg-[#18181C] hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:text-rose-700 dark:hover:text-rose-300 transition-colors cursor-pointer"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            <span>Clear history</span>
          </button>
        ) : (
          <span className="vercel-kbd uppercase tracking-wider">Quick Explore</span>
        )}
      </div>

      <div
        className={`mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 ${
          displayItems.length <= 3
            ? 'lg:grid-cols-3'
            : displayItems.length === 4
              ? 'lg:grid-cols-4'
              : 'lg:grid-cols-3 xl:grid-cols-5'
        }`}
      >
        {displayItems.map((item) => (
          <SmartLink
            key={item.path}
            href={item.path}
            className="group rounded-2xl bg-[#F8FAFC] dark:bg-[#18181C] hover:bg-blue-50/60 dark:hover:bg-[#222228] border border-slate-200/80 dark:border-white/15 hover:border-[#0052cb]/40 dark:hover:border-white/30 p-3.5 flex flex-col justify-between gap-2 transition-colors"
          >
            <div className="space-y-1">
              <span className="inline-block font-mono text-[10px] font-bold uppercase tracking-wider text-[#0052cb] dark:text-zinc-200">
                {CATEGORY_LABELS[item.category]}
              </span>
              <div className="font-bricolage text-sm font-bold text-[#0A1628] dark:text-white group-hover:text-[#0052cb] dark:group-hover:text-[#E5C07B] truncate transition-colors">
                {item.title}
              </div>
              <p className="text-[11px] text-slate-600 dark:text-zinc-300 line-clamp-2 leading-snug">
                {item.subtitle}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0052cb] dark:text-zinc-200">
              <span>Open</span>
              <HoverArrow />
            </span>
          </SmartLink>
        ))}
      </div>
    </section>
  )
}
