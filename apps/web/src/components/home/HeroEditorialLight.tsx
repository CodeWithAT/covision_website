import React, { useEffect, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import type { HomepageGlobalDto, ServiceDto, StatisticDto } from '@covision/shared'
import { trackAnalyticsEvent } from '../../lib/analytics'
import { COOKIE_CONSENT_UPDATED_EVENT, readCookieConsent } from '../../lib/cookie-consent'
import {
  clearRecentlyViewed,
  DEFAULT_QUICK_EXPLORE_ITEMS,
  readRecentlyViewed,
  RECENTLY_VIEWED_UPDATED_EVENT,
  resolveRecentThumbnail,
  type RecentlyViewedItem,
} from '../../lib/recently-viewed'
import { HoverArrow } from '../ui/HoverArrow'
import { SafeMediaImage } from '../ui/SafeMediaImage'
import { SmartLink } from '../ui/SmartLink'

interface HeroEditorialLightProps {
  homepage: HomepageGlobalDto | null
  heroMedia: unknown
  publicMediaBaseUrl: string
  services: ServiceDto[]
  verifiedStats: StatisticDto[]
}

export const HeroEditorialLight: React.FC<HeroEditorialLightProps> = ({
  heroMedia,
  publicMediaBaseUrl,
}) => {
  const [recentItems, setRecentItems] = useState<RecentlyViewedItem[]>(DEFAULT_QUICK_EXPLORE_ITEMS)
  const [hasUserHistory, setHasUserHistory] = useState(false)
  const [showAllRecent, setShowAllRecent] = useState(false)

  useEffect(() => {
    const syncHeroRecent = () => {
      const consent = readCookieConsent()
      if (consent && !consent.functional) {
        setRecentItems(DEFAULT_QUICK_EXPLORE_ITEMS)
        setHasUserHistory(false)
        setShowAllRecent(false)
        return
      }
      const stored = readRecentlyViewed()
      if (stored.length > 0) {
        setRecentItems(stored)
        setHasUserHistory(true)
      } else {
        setRecentItems(DEFAULT_QUICK_EXPLORE_ITEMS)
        setHasUserHistory(false)
        setShowAllRecent(false)
      }
    }
    const raf = window.requestAnimationFrame(syncHeroRecent)
    window.addEventListener(COOKIE_CONSENT_UPDATED_EVENT, syncHeroRecent)
    window.addEventListener(RECENTLY_VIEWED_UPDATED_EVENT, syncHeroRecent)
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener(COOKIE_CONSENT_UPDATED_EVENT, syncHeroRecent)
      window.removeEventListener(RECENTLY_VIEWED_UPDATED_EVENT, syncHeroRecent)
    }
  }, [])

  const handleClearRecent = () => {
    clearRecentlyViewed()
    setRecentItems(DEFAULT_QUICK_EXPLORE_ITEMS)
    setHasUserHistory(false)
    setShowAllRecent(false)
  }

  const visibleRecentItems = showAllRecent ? recentItems.slice(0, 5) : recentItems.slice(0, 3)

  return (
    <section
      aria-label="CoVision Infotech overview"
      className="relative min-h-[78vh] lg:min-h-[84vh] flex items-center bg-[#0B132B] text-white overflow-hidden font-inter-tight"
    >
      {/* Full-bleed atmospheric engineering backdrop with calm deep-navy scrim */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none">
        {heroMedia ? (
          <SafeMediaImage
            media={heroMedia}
            publicMediaBaseUrl={publicMediaBaseUrl}
            fallbackAlt="CoVision Infotech enterprise engineering"
            priority
            className="w-full h-full object-cover object-center opacity-45"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B132B]/95 via-[#0B132B]/78 to-[#0B132B]/50" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B132B]/80 via-transparent to-[#0B132B]/40" />
      </div>

      {/* Minimal Executive Composition + Right Recently Viewed Card */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 pb-20 lg:pt-36 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-12 items-center">
          <div className="lg:col-span-7">
            <h1 className="font-bricolage text-4xl sm:text-5xl lg:text-[3.75rem] xl:text-[4.25rem] font-semibold tracking-[-0.03em] leading-[1.06] text-white">
              Technology that moves
              <br className="hidden sm:inline" /> your business forward.
            </h1>

            <p className="mt-6 text-xs sm:text-[0.8125rem] font-medium uppercase tracking-[0.26em] text-slate-300">
              Custom Software &middot; Applied AI &middot; Enterprise Platforms
            </p>

            <p className="mt-5 text-base sm:text-lg text-slate-200/90 leading-relaxed max-w-xl font-normal">
              We design and build resilient software, practical AI workflows, and cloud platforms
              for modern organisations.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <SmartLink
                href="/services"
                className="group inline-flex items-center gap-2.5 rounded-md bg-[#0052cb] hover:bg-[#003da8] dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] px-7 py-3.5 text-sm font-semibold text-white dark:text-[#0B132B] transition-colors"
              >
                <span>Explore Our Capabilities</span>
                <HoverArrow />
              </SmartLink>
            </div>
          </div>

          {/* Elevated Hero Recently Viewed Card Box */}
          <div className="lg:col-span-5 lg:justify-self-end w-full max-w-[400px]">
            <aside
              aria-label="Recently Viewed Pages"
              className="rounded-2xl bg-white dark:bg-[#1C2541] border border-white/25 dark:border-[#3A506B] shadow-[0_28px_70px_-18px_rgba(6,14,27,0.55)] overflow-hidden text-[#0A1628] dark:text-slate-100"
            >
              <div className="px-5 py-4 border-b border-slate-100 dark:border-[#3A506B]/70 flex items-center justify-between gap-3">
                <h2 className="font-bricolage text-[0.9375rem] font-bold text-[#0A1628] dark:text-white tracking-tight">
                  Recently Viewed
                </h2>
                {hasUserHistory ? (
                  <button
                    type="button"
                    onClick={handleClearRecent}
                    className="text-xs font-semibold text-[#0052cb] dark:text-[#7CD5C7] hover:underline cursor-pointer bg-transparent border-0 p-0"
                  >
                    Clear All
                  </button>
                ) : (
                  <span className="text-[0.6875rem] font-medium text-slate-500 dark:text-slate-400">
                    Quick Access
                  </span>
                )}
              </div>

              <div className="divide-y divide-slate-100 dark:divide-[#3A506B]/60">
                {visibleRecentItems.map((item) => {
                  const thumbSrc = resolveRecentThumbnail(item.path, item.category)
                  return (
                    <SmartLink
                      key={item.path}
                      href={item.path}
                      onClick={() =>
                        trackAnalyticsEvent('recently_viewed_clicked', {
                          category: item.category,
                          page_path: item.path,
                          cta_location: 'hero_recent_card',
                        })
                      }
                      className="group flex items-center gap-3.5 px-5 py-3.5 hover:bg-slate-50/90 dark:hover:bg-[#3A506B]/40 transition-colors"
                    >
                      <div className="size-13 sm:size-14 rounded-xl overflow-hidden bg-[#0B132B] shrink-0 border border-slate-200/70 dark:border-[#3A506B]/75">
                        <img
                          src={thumbSrc}
                          alt=""
                          aria-hidden="true"
                          width={56}
                          height={56}
                          loading="eager"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="font-bricolage text-sm font-bold text-[#0A1628] dark:text-white group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] truncate transition-colors">
                          {item.title}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-300 line-clamp-2 leading-snug mt-0.5">
                          {item.subtitle}
                        </p>
                      </div>

                      <ChevronRight
                        className="size-4 text-slate-400 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] group-hover:translate-x-0.5 transition-all shrink-0"
                        aria-hidden="true"
                      />
                    </SmartLink>
                  )
                })}
              </div>

              <div className="px-5 py-3.5 border-t border-slate-100 dark:border-[#3A506B]/70 bg-[#F8FAFC] dark:bg-[#0B132B]/75 text-center">
                {hasUserHistory && recentItems.length > 3 ? (
                  <button
                    type="button"
                    onClick={() => setShowAllRecent((prev) => !prev)}
                    className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-[#7CD5C7] hover:underline cursor-pointer bg-transparent border-0 p-0"
                  >
                    <span>
                      {showAllRecent
                        ? 'Show Top 3 Pages'
                        : `View All Recent Pages (${recentItems.length})`}
                    </span>
                    <HoverArrow />
                  </button>
                ) : (
                  <SmartLink
                    href="/services"
                    className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-[#7CD5C7] hover:underline"
                  >
                    <span>View All Capabilities &amp; Pages</span>
                    <HoverArrow />
                  </SmartLink>
                )}
              </div>
            </aside>
          </div>
        </div>
      </div>
    </section>
  )
}
