import React, { useEffect, useRef, useState } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { trackAnalyticsEvent } from '../../lib/analytics'
import { COOKIE_CONSENT_UPDATED_EVENT } from '../../lib/cookie-consent'
import {
  clearRecentlyViewed,
  DEFAULT_QUICK_EXPLORE_ITEMS,
  readRecentlyViewed,
  RECENTLY_VIEWED_UPDATED_EVENT,
  type RecentlyViewedItem,
} from '../../lib/recently-viewed'
import { HoverArrow } from '../ui/HoverArrow'
import { SmartLink } from '../ui/SmartLink'

interface ContinueExploringStripProps {
  contextTitle?: string
  className?: string
  variant?: 'card' | 'bar'
}

const CATEGORY_LABELS: Record<RecentlyViewedItem['category'], string> = {
  ai: 'AI & Data',
  cloud: 'Cloud',
  software: 'Service',
  saas: 'Platform',
  work: 'Insights & Work',
  company: 'Company',
}

export const ContinueExploringStrip: React.FC<ContinueExploringStripProps> = ({
  contextTitle = 'Recently Viewed',
  className = '',
  variant = 'card',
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
    window.addEventListener(RECENTLY_VIEWED_UPDATED_EVENT, sync)
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener(COOKIE_CONSENT_UPDATED_EVENT, sync)
      window.removeEventListener(RECENTLY_VIEWED_UPDATED_EVENT, sync)
    }
  }, [pathname])

  const normalizedCurrent = pathname === '/' ? '/' : pathname.replace(/\/+$/, '')
  const filteredHistory = historyItems
    .filter((item) => item.path !== normalizedCurrent)
    .slice(0, variant === 'bar' ? 4 : 5)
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

  const gridClass =
    displayItems.length <= 3
      ? 'lg:grid-cols-3'
      : displayItems.length === 4
        ? 'lg:grid-cols-4'
        : 'lg:grid-cols-3 xl:grid-cols-5'

  if (variant === 'bar') {
    return (
      <section
        ref={stripRef}
        aria-label="Recently viewed pages"
        className={`w-full bg-[#F8FAFC] dark:bg-[#1C2541]/40 border-b border-slate-200/70 dark:border-[#3A506B]/60 py-7 font-inter-tight ${className}`}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0052cb] dark:text-[#7CD5C7]">
                {hasHistory ? contextTitle : 'Recommended Starting Points'}
              </h2>
            </div>
            {hasHistory ? (
              <button
                type="button"
                onClick={handleClearHistory}
                className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-[#0A1628] dark:hover:text-white transition-colors cursor-pointer bg-transparent border-0 p-0"
              >
                Clear history
              </button>
            ) : null}
          </div>

          <div className={`grid grid-cols-1 sm:grid-cols-2 ${gridClass} gap-4`}>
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
                className="group flex items-center justify-between gap-3 rounded-lg bg-white dark:bg-[#1C2541] border border-slate-200/80 dark:border-[#3A506B]/70 hover:border-[#0052cb]/50 dark:hover:border-[#7CD5C7]/60 px-4 py-3.5 transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-[0.6875rem] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {CATEGORY_LABELS[item.category]}
                  </div>
                  <div className="font-bricolage text-sm font-semibold text-[#0A1628] dark:text-white group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] truncate mt-0.5 transition-colors">
                    {item.title}
                  </div>
                </div>
                <span className="text-[#0052cb] dark:text-[#7CD5C7] shrink-0">
                  <HoverArrow />
                </span>
              </SmartLink>
            ))}
          </div>
        </div>
      </section>
    )
  }

  return (
    <section
      ref={stripRef}
      aria-label="Recently viewed pages"
      className={`rounded-xl bg-white dark:bg-[#1C2541] border border-slate-200/80 dark:border-[#3A506B]/75 p-5 sm:p-6 font-inter-tight ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-[#3A506B]/70">
        <div>
          <h2 className="font-bricolage text-sm sm:text-base font-semibold text-[#0A1628] dark:text-white leading-tight">
            {hasHistory ? contextTitle : 'Recommended Starting Points'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {hasHistory
              ? 'Your recent non-sensitive pages stored locally in this browser (max 5 items, 24h auto-expiry).'
              : 'Jump quickly into CoVision services, platforms, or technical resources.'}
          </p>
        </div>

        {hasHistory ? (
          <button
            type="button"
            onClick={handleClearHistory}
            className="text-xs font-medium text-slate-500 dark:text-slate-300 hover:text-[#0A1628] dark:hover:text-white transition-colors cursor-pointer bg-transparent border-0 p-0"
          >
            Clear history
          </button>
        ) : null}
      </div>

      <div className={`mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 ${gridClass}`}>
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
            className="group rounded-lg bg-[#F8FAFC] dark:bg-[#0B132B]/65 hover:bg-slate-100/80 dark:hover:bg-[#3A506B]/50 border border-slate-200/80 dark:border-[#3A506B]/75 hover:border-[#0052cb]/40 dark:hover:border-[#7CD5C7]/60 p-4 flex flex-col justify-between gap-2 transition-colors"
          >
            <div className="space-y-1">
              <span className="inline-block text-[0.6875rem] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {CATEGORY_LABELS[item.category]}
              </span>
              <div className="font-bricolage text-sm font-semibold text-[#0A1628] dark:text-white group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] truncate transition-colors">
                {item.title}
              </div>
              <p className="text-xs text-[#425466] dark:text-slate-300 line-clamp-2 leading-snug">
                {item.subtitle}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0052cb] dark:text-[#7CD5C7] pt-1">
              <span>Open</span>
              <HoverArrow />
            </span>
          </SmartLink>
        ))}
      </div>
    </section>
  )
}
