import React, { useEffect, useState } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { Calendar, MessageSquare } from 'lucide-react'
import { COOKIE_BANNER_VISIBILITY_EVENT } from '../../lib/cookie-consent'
import { HoverArrow } from '../ui/HoverArrow'
import { SmartLink } from '../ui/SmartLink'

export const MOBILE_CONTACT_BAR_EVENT = 'covision-mobile-contact-bar-visibility'

export const MobileQuickContactBar: React.FC = () => {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const [mounted, setMounted] = useState(false)
  const [cookieBarVisible, setCookieBarVisible] = useState(false)

  const isSuppressedRoute = pathname === '/contact' || pathname.startsWith('/preview')
  const isVisible = mounted && !isSuppressedRoute && !cookieBarVisible

  useEffect(() => {
    const syncVisibility = () => {
      setMounted(true)
      setCookieBarVisible(document.body.dataset.cookieBarVisible === 'true')
    }
    const raf = window.requestAnimationFrame(syncVisibility)
    window.addEventListener(COOKIE_BANNER_VISIBILITY_EVENT, syncVisibility)
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener(COOKIE_BANNER_VISIBILITY_EVENT, syncVisibility)
    }
  }, [])

  useEffect(() => {
    if (typeof document === 'undefined') return
    document.body.dataset.mobileContactBarVisible = isVisible ? 'true' : 'false'
    window.dispatchEvent(new CustomEvent(MOBILE_CONTACT_BAR_EVENT, { detail: { visible: isVisible } }))
    return () => {
      document.body.dataset.mobileContactBarVisible = 'false'
      window.dispatchEvent(new CustomEvent(MOBILE_CONTACT_BAR_EVENT, { detail: { visible: false } }))
    }
  }, [isVisible])

  if (!isVisible) return null

  return (
    <aside
      aria-label="Quick contact actions"
      className="fixed inset-x-0 bottom-0 z-40 lg:hidden bg-white/95 dark:bg-[#1C2541]/95 backdrop-blur-xl border-t border-slate-200/95 dark:border-[#3A506B]/85 shadow-[0_-10px_28px_-12px_rgba(10,22,40,0.16)] px-3 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] font-inter-tight"
    >
      <div className="mx-auto max-w-md grid grid-cols-2 gap-2.5">
        <SmartLink
          href="/contact?intent=demo"
          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-[#3A506B] bg-white dark:bg-[#1C2541] hover:border-[#0052cb] dark:hover:border-[#5BC0BE]/70 text-[#0A1628] dark:text-slate-100 text-xs font-semibold px-3 transition-colors"
        >
          <Calendar className="size-3.5 text-[#0052cb] dark:text-slate-200 shrink-0" aria-hidden="true" />
          <span>Request demo</span>
        </SmartLink>
        <SmartLink
          href="/contact?intent=project"
          className="group min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0052cb] hover:bg-[#003da8] text-white dark:bg-[#5BC0BE] dark:hover:bg-[#72d2d0] dark:text-[#0B132B] text-xs font-semibold px-3 shadow-xs transition-colors"
        >
          <MessageSquare className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Let&apos;s talk</span>
          <HoverArrow />
        </SmartLink>
      </div>
    </aside>
  )
}
