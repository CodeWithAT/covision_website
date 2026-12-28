import React, { useEffect } from 'react'
import { useRouterState } from '@tanstack/react-router'
import {
  COOKIE_CONSENT_UPDATED_EVENT,
  readCookieConsent,
} from '../../lib/cookie-consent'
import {
  clearRecentlyViewed,
  promoteSessionHistoryIfConsented,
  readRecentlyViewed,
  recordRecentlyViewed,
} from '../../lib/recently-viewed'

/**
 * Headless Recently Viewed route recorder.
 * Persists non-sensitive route visits (respecting cookie consent and GPC) so
 * the Homepage Hero card and SaaS comparison strip stay synchronized without
 * rendering a floating corner overlay over inner pages or page footers.
 */
export const RecentlyViewedWidget: React.FC = () => {
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      recordRecentlyViewed(pathname)
    })
    return () => window.cancelAnimationFrame(raf)
  }, [pathname])

  useEffect(() => {
    const handleConsentChange = () => {
      const consent = readCookieConsent()
      if (consent && !consent.functional) {
        clearRecentlyViewed()
      } else if (consent && consent.functional) {
        promoteSessionHistoryIfConsented()
        readRecentlyViewed()
      }
    }
    window.addEventListener(COOKIE_CONSENT_UPDATED_EVENT, handleConsentChange)
    return () => {
      window.removeEventListener(COOKIE_CONSENT_UPDATED_EVENT, handleConsentChange)
    }
  }, [])

  return null
}
