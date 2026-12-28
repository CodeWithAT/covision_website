import React, { useEffect, useState } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, ChevronRight, X } from 'lucide-react'
import {
  COOKIE_BANNER_VISIBILITY_EVENT,
  COOKIE_CONSENT_UPDATED_EVENT,
  readCookieConsent,
} from '../../lib/cookie-consent'
import { trackAnalyticsEvent } from '../../lib/analytics'
import { MOBILE_CONTACT_BAR_EVENT } from '../layout/MobileQuickContactBar'
import {
  clearRecentlyViewed,
  DEFAULT_QUICK_EXPLORE_ITEMS,
  promoteSessionHistoryIfConsented,
  readRecentlyViewed,
  RECENTLY_VIEWED_UPDATED_EVENT,
  recordRecentlyViewed,
  resolveRecentThumbnail,
  type RecentlyViewedItem,
} from '../../lib/recently-viewed'
import { SmartLink } from '../ui/SmartLink'

export const RecentlyViewedWidget: React.FC = () => {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const [mounted, setMounted] = useState(false)
  const [items, setItems] = useState<RecentlyViewedItem[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [pastHero, setPastHero] = useState(false)
  const [cookieBarHeight, setCookieBarHeight] = useState(0)

  useEffect(() => {
    const onScroll = () => setPastHero(window.scrollY > 420)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const syncBarOffset = () => {
      if (document.body.dataset.cookieBarVisible === 'true') {
        const barEl = document.querySelector('[aria-label="Cookie consent notice"]')
        const measured = barEl ? Math.ceil(barEl.getBoundingClientRect().height) : 0
        setCookieBarHeight(measured > 0 ? measured : 120)
        return
      }
      if (document.body.dataset.mobileContactBarVisible === 'true' && window.innerWidth < 1024) {
        const mobileBar = document.querySelector('[aria-label="Quick contact actions"]')
        const measured = mobileBar ? Math.ceil(mobileBar.getBoundingClientRect().height) : 0
        setCookieBarHeight(measured > 0 ? measured : 68)
        return
      }
      setCookieBarHeight(0)
    }
    const raf = window.requestAnimationFrame(syncBarOffset)
    const timer = window.setTimeout(syncBarOffset, 60)
    window.addEventListener(COOKIE_BANNER_VISIBILITY_EVENT, syncBarOffset)
    window.addEventListener(MOBILE_CONTACT_BAR_EVENT, syncBarOffset)
    window.addEventListener('resize', syncBarOffset)
    return () => {
      window.cancelAnimationFrame(raf)
      window.clearTimeout(timer)
      window.removeEventListener(COOKIE_BANNER_VISIBILITY_EVENT, syncBarOffset)
      window.removeEventListener(MOBILE_CONTACT_BAR_EVENT, syncBarOffset)
      window.removeEventListener('resize', syncBarOffset)
    }
  }, [pastHero, isOpen, pathname])

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setMounted(true)
      const updated = recordRecentlyViewed(pathname)
      setItems(updated)
    })
    return () => window.cancelAnimationFrame(raf)
  }, [pathname])

  useEffect(() => {
    const handleConsentChange = () => {
      const consent = readCookieConsent()
      if (consent && !consent.functional) {
        clearRecentlyViewed()
        setItems([])
      } else if (consent && consent.functional) {
        setItems(promoteSessionHistoryIfConsented() || readRecentlyViewed())
      }
    }
    const handleRecentUpdate = () => {
      const latest = readRecentlyViewed()
      setItems(latest)
      if (latest.length === 0) {
        setShowAll(false)
      }
    }
    window.addEventListener(COOKIE_CONSENT_UPDATED_EVENT, handleConsentChange)
    window.addEventListener(RECENTLY_VIEWED_UPDATED_EVENT, handleRecentUpdate)
    return () => {
      window.removeEventListener(COOKIE_CONSENT_UPDATED_EVENT, handleConsentChange)
      window.removeEventListener(RECENTLY_VIEWED_UPDATED_EVENT, handleRecentUpdate)
    }
  }, [])

  if (!mounted) return null
  if (pathname === '/' && !pastHero && !isOpen) return null

  const hasHistory = items.length > 0
  const displayedList = hasHistory ? items : DEFAULT_QUICK_EXPLORE_ITEMS
  const visibleItems = showAll ? displayedList : displayedList.slice(0, 3)

  const handleClear = () => {
    clearRecentlyViewed()
    setItems([])
    setShowAll(false)
  }

  return (
    <div
      style={cookieBarHeight > 0 ? { bottom: `${cookieBarHeight + 16}px` } : undefined}
      className="fixed right-4 bottom-4 sm:right-5 sm:bottom-5 z-30 font-inter-tight transition-all duration-300"
    >
      <AnimatePresence mode="wait">
        {isOpen ? (
          <motion.aside
            key="recent-panel"
            aria-label="Recently Viewed Pages"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="w-[310px] sm:w-[340px] rounded-xl bg-white dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 shadow-[0_20px_50px_-14px_rgba(10,22,40,0.22)] overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-slate-200/80 dark:border-[#3A506B]/70 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-bricolage text-sm font-semibold text-[#0A1628] dark:text-white">
                  Recently Viewed
                </span>
                {hasHistory ? (
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    ({items.length})
                  </span>
                ) : null}
              </div>

              <div className="flex items-center gap-2.5">
                {hasHistory ? (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="text-xs font-medium text-slate-500 dark:text-slate-300 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] cursor-pointer bg-transparent border-0 p-0"
                  >
                    Clear
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Minimize Recently Viewed panel"
                  className="size-7 rounded-md text-slate-500 dark:text-slate-300 hover:text-[#0A1628] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-[#3A506B]/60 max-h-[320px] overflow-y-auto">
              {visibleItems.map((item) => {
                const isCurrent = pathname.replace(/\/+$/, '') === item.path
                const thumbSrc = resolveRecentThumbnail(item.path, item.category)
                return (
                  <SmartLink
                    key={item.path}
                    href={item.path}
                    onClick={() => {
                      trackAnalyticsEvent('recently_viewed_clicked', {
                        category: item.category,
                        page_path: item.path,
                      })
                      setIsOpen(false)
                    }}
                    className={`flex items-center gap-3 px-4 py-3 transition-colors group ${
                      isCurrent
                        ? 'bg-slate-50 dark:bg-[#3A506B]/40'
                        : 'hover:bg-slate-50 dark:hover:bg-[#3A506B]/40'
                    }`}
                  >
                    <div className="size-10 rounded-lg overflow-hidden bg-[#0B132B] shrink-0 border border-slate-200/70 dark:border-[#3A506B]/75">
                      <img
                        src={thumbSrc}
                        alt=""
                        aria-hidden="true"
                        width={40}
                        height={40}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-bricolage text-sm font-semibold text-[#0A1628] dark:text-white group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] truncate transition-colors">
                        {item.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-300 line-clamp-1 mt-0.5">
                        {item.subtitle}
                      </div>
                    </div>
                    <ChevronRight
                      className="size-4 text-slate-400 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] shrink-0 transition-colors"
                      aria-hidden="true"
                    />
                  </SmartLink>
                )
              })}
            </div>

            <div className="px-4 py-2.5 border-t border-slate-200/80 dark:border-[#3A506B]/70 bg-[#F8FAFC] dark:bg-[#0B132B] flex items-center justify-center">
              {displayedList.length > 3 ? (
                <button
                  type="button"
                  onClick={() => setShowAll((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-[#7CD5C7] hover:underline cursor-pointer bg-transparent border-0 p-0"
                >
                  <span>{showAll ? 'Show Less' : `View All (${displayedList.length})`}</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </button>
              ) : (
                <SmartLink
                  href="/services"
                  onClick={() => setIsOpen(false)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-[#7CD5C7] hover:underline"
                >
                  <span>Explore Capabilities</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </SmartLink>
              )}
            </div>
          </motion.aside>
        ) : (
          <motion.button
            key="recent-pill"
            type="button"
            onClick={() => {
              trackAnalyticsEvent('recently_viewed_opened', { result_count: visibleItems.length })
              setIsOpen(true)
            }}
            aria-label="Open Recently Viewed panel"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-md bg-white dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B] hover:border-[#0052cb] dark:hover:border-[#7CD5C7] shadow-[0_8px_24px_-10px_rgba(10,22,40,0.18)] text-xs font-semibold text-[#0A1628] dark:text-slate-100 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors cursor-pointer"
          >
            <span>Recently Viewed</span>
            {hasHistory ? (
              <span className="text-[0.6875rem] font-semibold text-[#0052cb] dark:text-[#7CD5C7]">
                ({items.length})
              </span>
            ) : null}
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}
