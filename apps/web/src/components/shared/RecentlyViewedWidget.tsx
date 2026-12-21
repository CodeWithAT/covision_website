import React, { useEffect, useState } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  Briefcase,
  ChevronRight,
  Cloud,
  Code2,
  Cpu,
  History,
  Layers,
  Sparkles,
  X,
} from 'lucide-react'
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
  recordRecentlyViewed,
  type RecentlyViewedItem,
} from '../../lib/recently-viewed'
import { SmartLink } from '../ui/SmartLink'

function getCategoryVisual(category: RecentlyViewedItem['category']) {
  switch (category) {
    case 'ai':
      return {
        icon: Cpu,
        gradient: 'from-[#0A1628] via-[#003da8] to-[#0284c7]',
      }
    case 'cloud':
      return {
        icon: Cloud,
        gradient: 'from-[#1C2541] via-[#27272A] to-[#3F3F46]',
      }
    case 'saas':
      return {
        icon: Sparkles,
        gradient: 'from-[#0F172A] via-[#1d4ed8] to-[#0ea5e9]',
      }
    case 'work':
      return {
        icon: Layers,
        gradient: 'from-[#0A1628] via-[#1e3a8a] to-[#2563eb]',
      }
    case 'company':
      return {
        icon: Briefcase,
        gradient: 'from-[#0A1628] via-[#1e293b] to-[#0052cb]',
      }
    case 'software':
    default:
      return {
        icon: Code2,
        gradient: 'from-[#0B132B] via-[#0052cb] to-[#2563eb]',
      }
  }
}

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
    window.addEventListener(COOKIE_CONSENT_UPDATED_EVENT, handleConsentChange)
    return () => window.removeEventListener(COOKIE_CONSENT_UPDATED_EVENT, handleConsentChange)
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
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-[310px] sm:w-[340px] rounded-2xl bg-white/98 dark:bg-[#1C2541]/98 backdrop-blur-xl border border-slate-200/95 dark:border-[#3A506B]/85 shadow-[0_24px_60px_-15px_rgba(10,22,40,0.22)] overflow-hidden"
          >
            {/* Header matching uploaded executive reference */}
            <div className="px-4 py-3.5 border-b border-slate-100 dark:border-[#3A506B]/65 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="size-4 text-[#0052cb] dark:text-slate-200" aria-hidden="true" />
                <span className="font-bricolage text-sm font-bold text-[#0A1628] dark:text-slate-100">
                  Recently Viewed
                </span>
                {hasHistory ? (
                  <span className="px-1.5 py-0.5 rounded-full bg-blue-50 dark:bg-white/[0.08] text-[#0052cb] dark:text-slate-300 text-[0.625rem] font-mono font-bold">
                    {items.length}
                  </span>
                ) : null}
              </div>

              <div className="flex items-center gap-2">
                {hasHistory ? (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="text-[0.6875rem] font-semibold text-[#0052cb] dark:text-slate-200 hover:underline cursor-pointer bg-transparent border-0 p-0"
                  >
                    Clear All
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Minimize Recently Viewed panel"
                  className="size-6 rounded-lg text-slate-600 dark:text-slate-300 hover:text-[#0A1628] dark:hover:text-[#5BC0BE] hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Subtle subtitle when showing starter quick-explore items */}
            {!hasHistory ? (
              <div className="px-4 pt-2.5 text-[0.6875rem] font-mono text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                Quick Explore Capabilities
              </div>
            ) : null}

            {/* Recent Items List */}
            <div className="p-2.5 space-y-1.5 max-h-[320px] overflow-y-auto">
              {visibleItems.map((item) => {
                const { icon: Icon, gradient } = getCategoryVisual(item.category)
                const isCurrent = pathname.replace(/\/+$/, '') === item.path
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
                    className={`flex items-center gap-3 p-2.5 rounded-xl border transition-all group ${
                      isCurrent
                        ? 'bg-blue-50/70 dark:bg-[#3A506B]/45 border-blue-200 dark:border-[#3A506B]'
                        : 'bg-white dark:bg-[#1C2541] hover:bg-slate-50 dark:hover:bg-[#3A506B] border-slate-100 dark:border-[#3A506B]/65 hover:border-blue-200/80 dark:hover:border-[#5BC0BE]/60'
                    }`}
                  >
                    <div
                      className={`size-11 rounded-xl bg-gradient-to-br ${gradient} text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform`}
                    >
                      <Icon className="size-5 text-zinc-200" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-bricolage text-[0.8125rem] font-bold text-[#0A1628] dark:text-slate-100 group-hover:text-[#0052cb] dark:group-hover:text-[#5BC0BE] truncate transition-colors">
                        {item.title}
                      </div>
                      <div className="text-[0.6875rem] text-slate-500 dark:text-slate-300 line-clamp-2 leading-snug mt-0.5">
                        {item.subtitle}
                      </div>
                    </div>
                    <ChevronRight
                      className="size-4 text-slate-600 dark:text-slate-300 group-hover:text-[#0052cb] dark:group-hover:text-[#5BC0BE] group-hover:translate-x-0.5 transition-all shrink-0"
                      aria-hidden="true"
                    />
                  </SmartLink>
                )
              })}
            </div>

            {/* Footer Action */}
            <div className="px-4 py-3 border-t border-slate-100 dark:border-[#3A506B]/65 bg-slate-50/70 dark:bg-[#0B132B] flex items-center justify-center">
              {displayedList.length > 3 ? (
                <button
                  type="button"
                  onClick={() => setShowAll((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-slate-200 hover:underline cursor-pointer bg-transparent border-0 p-0"
                >
                  <span>{showAll ? 'Show Less' : `View All Recent Pages (${displayedList.length})`}</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </button>
              ) : (
                <SmartLink
                  href="/services"
                  onClick={() => setIsOpen(false)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-[#5BC0BE] hover:underline"
                >
                  <span>Explore All Capabilities</span>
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
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            whileHover={{ y: -2 }}
            className="group relative inline-flex items-center justify-center h-11 min-w-11 px-3 rounded-full bg-white/95 dark:bg-[#1C2541]/95 backdrop-blur-xl border border-slate-200/95 dark:border-[#3A506B] hover:border-[#0052cb]/50 dark:hover:border-[#5BC0BE]/70 focus-visible:border-[#0052cb]/50 shadow-[0_8px_24px_-8px_rgba(10,22,40,0.16)] text-xs font-semibold text-[#0A1628] dark:text-slate-100 hover:text-[#0052cb] dark:hover:text-[#5BC0BE] transition-all cursor-pointer"
          >
            <History className="size-4 2xl:size-4.5 text-[#0052cb] dark:text-[#5BC0BE] shrink-0" aria-hidden="true" />
            <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-200 group-hover:max-w-[140px] group-hover:opacity-100 group-hover:ml-2 group-focus-visible:max-w-[140px] group-focus-visible:opacity-100 group-focus-visible:ml-2">
              Recently Viewed
            </span>
            {hasHistory ? (
              <span className="size-5 rounded-full bg-[#0052cb] dark:bg-[#5BC0BE] text-white dark:text-[#0B132B] text-[0.625rem] font-mono font-bold flex items-center justify-center">
                {items.length}
              </span>
            ) : null}
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}
