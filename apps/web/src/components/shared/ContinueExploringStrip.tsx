import React, { useEffect, useRef, useState } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { History, Trash2 } from 'lucide-react'
import { trackAnalyticsEvent } from '../../lib/analytics'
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
  const stripRef = useRef<HTMLElement>(null)
  const impressionSentForPathRef = useRef<string | null>(null)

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

  useEffect(() => {
    const el = stripRef.current
    if (!mounted || !el || displayItems.length === 0) return
    if (impressionSentForPathRef.current === normalizedCurrent) return

    const emitImpression = () => {
      if (impressionSentForPathRef.current === normalizedCurrent) return
      impressionSentForPathRef.current = normalizedCurrent
      trackAnalyticsEvent(
        'recently_viewed_opened',
        {
          result_count: displayItems.length,
          page_path: normalizedCurrent,
          cta_location: 'continue_exploring_strip',
        },
        { dedupeKey: `recent_strip_view:${normalizedCurrent}` },
      )
    }

    if (typeof IntersectionObserver === 'undefined') {
      emitImpression()
      return undefined
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          emitImpression()
          observer.disconnect()
        }
      },
      { threshold: 0.25 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [mounted, normalizedCurrent, displayItems.length])

  const handleClearHistory = () => {
    clearRecentlyViewed()
    setHistoryItems([])
  }

  return (
    <section
      ref={stripRef}
      aria-label="Recently viewed pages"
      className={`rounded-3xl bg-white dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/85 p-5 sm:p-6 shadow-2xs font-inter-tight ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-dashed border-slate-200 dark:border-[#3A506B]/85">
        <div className="flex items-center gap-2.5">
          <span className="size-8 2xl:size-10 rounded-xl bg-blue-50 dark:bg-[#0B132B]/70 border border-blue-100 dark:border-[#3A506B] text-[#0052cb] dark:text-[#7CD5C7] flex items-center justify-center shrink-0">
            <History className="size-4 2xl:size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-bricolage text-sm sm:text-base font-bold text-[#0A1628] dark:text-slate-100 leading-tight">
              {hasHistory ? contextTitle : 'Recommended Starting Points'}
            </h2>
            <p className="text-[0.6875rem] text-slate-500 dark:text-slate-300">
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#3A506B]/85 hover:border-rose-300 dark:hover:border-rose-400/50 bg-[#F8FAFC] dark:bg-[#1C2541] hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-700 dark:hover:text-rose-300 transition-colors cursor-pointer"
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
            onClick={() =>
              trackAnalyticsEvent('recently_viewed_clicked', {
                category: item.category,
                page_path: item.path,
                cta_location: 'continue_exploring_strip',
              })
            }
            className="group rounded-2xl bg-[#F8FAFC] dark:bg-[#0B132B]/65 hover:bg-blue-50/60 dark:hover:bg-[#3A506B]/65 border border-slate-200/80 dark:border-[#3A506B]/85 hover:border-[#0052cb]/40 dark:hover:border-[#7CD5C7]/70 p-3.5 flex flex-col justify-between gap-2 transition-colors"
          >
            <div className="space-y-1">
              <span className="inline-block font-mono text-[0.625rem] font-bold uppercase tracking-wider text-[#0052cb] dark:text-[#7CD5C7]">
                {CATEGORY_LABELS[item.category]}
              </span>
              <div className="font-bricolage text-sm font-bold text-[#0A1628] dark:text-white group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] truncate transition-colors">
                {item.title}
              </div>
              <p className="text-[0.6875rem] text-slate-600 dark:text-slate-300 line-clamp-2 leading-snug">
                {item.subtitle}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[0.6875rem] font-semibold text-[#0052cb] dark:text-[#7CD5C7]">
              <span>Open</span>
              <HoverArrow />
            </span>
          </SmartLink>
        ))}
      </div>
    </section>
  )
}
