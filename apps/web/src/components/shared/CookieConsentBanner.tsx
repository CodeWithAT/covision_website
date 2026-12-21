import React, { useEffect, useState } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Check,
  ChevronDown,
  Cookie,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import {
  COOKIE_DECLARATION_INVENTORY,
  COOKIE_PREFERENCES_OPEN_EVENT,
  detectBrowserPrivacySignal,
  notifyCookieBarVisibility,
  readCookieConsent,
  saveCookieConsent,
  syncRouteConsentEffects,
} from '../../lib/cookie-consent'

export const CookieConsentBanner: React.FC = () => {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const search = useRouterState({ select: (s) => s.location.searchStr })

  const [mounted, setMounted] = useState(false)
  const [showBar, setShowBar] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [showDeclaration, setShowDeclaration] = useState(false)
  const [gpcDetected, setGpcDetected] = useState(false)

  // Real GDPR/ePrivacy pattern: optional switches default OFF until consented
  const [functional, setFunctional] = useState(false)
  const [analytics, setAnalytics] = useState(false)
  const [marketing, setMarketing] = useState(false)

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setMounted(true)
      const signals = detectBrowserPrivacySignal()
      setGpcDetected(signals.gpc)

      const existing = readCookieConsent()
      if (existing) {
        setFunctional(existing.functional)
        setAnalytics(existing.analytics)
        setMarketing(existing.marketing)
        setShowBar(false)
      } else {
        setFunctional(false)
        setAnalytics(false)
        setMarketing(false)
        setShowBar(true)
      }
      syncRouteConsentEffects(window.location.pathname, window.location.search)
    })
    return () => window.cancelAnimationFrame(raf)
  }, [])

  // Enforce consent gating on route navigation (analytics + UTM attribution only when granted)
  useEffect(() => {
    if (!mounted) return
    syncRouteConsentEffects(pathname, search)
  }, [mounted, pathname, search])

  // Inform floating widgets (e.g. Recently Viewed) when bottom cookie bar occupies bottom edge
  useEffect(() => {
    if (!mounted) return
    const visible = showBar && !showModal
    notifyCookieBarVisibility(visible)
    const raf = window.requestAnimationFrame(() => notifyCookieBarVisibility(visible))
    return () => {
      window.cancelAnimationFrame(raf)
      notifyCookieBarVisibility(false)
    }
  }, [mounted, showBar, showModal])

  useEffect(() => {
    const handleOpenPreferences = () => {
      const existing = readCookieConsent()
      if (existing) {
        setFunctional(existing.functional)
        setAnalytics(existing.analytics)
        setMarketing(existing.marketing)
      }
      setShowDeclaration(false)
      setShowModal(true)
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showModal) {
        setShowModal(false)
      }
    }
    window.addEventListener(COOKIE_PREFERENCES_OPEN_EVENT, handleOpenPreferences)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener(COOKIE_PREFERENCES_OPEN_EVENT, handleOpenPreferences)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [showModal])

  const handleAcceptAll = () => {
    setFunctional(true)
    setAnalytics(true)
    setMarketing(true)
    saveCookieConsent({
      functional: true,
      analytics: true,
      marketing: true,
      source: 'accept_all',
    })
    setShowBar(false)
    setShowModal(false)
  }

  const handleRejectOptional = () => {
    setFunctional(false)
    setAnalytics(false)
    setMarketing(false)
    saveCookieConsent({
      functional: false,
      analytics: false,
      marketing: false,
      source: 'reject_optional',
    })
    setShowBar(false)
    setShowModal(false)
  }

  const handleSaveCustom = () => {
    saveCookieConsent({
      functional,
      analytics,
      marketing,
      source: 'custom',
    })
    setShowBar(false)
    setShowModal(false)
  }

  if (!mounted) return null

  return (
    <>
      {/* 1. Non-Blocking Full-Width Bottom Cookie Bar (Website stays 100% accessible & scrollable) */}
      <AnimatePresence>
        {showBar && !showModal ? (
          <motion.aside
            key="cookie-bottom-bar"
            role="region"
            aria-label="Cookie consent notice"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-x-0 bottom-0 z-[75] border-t border-slate-200/95 dark:border-[#3A506B]/85 bg-white/98 dark:bg-[#1C2541]/98 backdrop-blur-xl shadow-[0_-14px_40px_-14px_rgba(10,22,40,0.14)] font-inter-tight"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 sm:py-5 lg:py-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5 lg:gap-8">
              <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                <div className="hidden sm:flex size-10 2xl:size-11 rounded-xl bg-blue-50 dark:bg-[#0B132B]/70 border border-blue-100 dark:border-[#3A506B] text-[#0052cb] dark:text-[#7CD5C7] items-center justify-center shrink-0">
                  <Cookie className="size-5 2xl:size-5.5" aria-hidden="true" />
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bricolage text-sm font-bold text-[#0A1628] dark:text-slate-100">
                      Your Privacy &amp; Cookie Choices
                    </span>
                    {gpcDetected ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-[0.625rem] font-mono font-semibold">
                        GPC Privacy Signal Respected
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs sm:text-[0.8125rem] text-slate-600 dark:text-slate-300 leading-relaxed">
                    <span className="sm:hidden">Essential cookies keep this site secure; optional ones need your consent.</span>
                    <span className="hidden sm:inline">We use essential cookies to keep this site secure, plus optional cookies for Recently Viewed pages and site analytics.</span>{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setShowDeclaration(true)
                        setShowModal(true)
                      }}
                      className="text-[#0052cb] dark:text-slate-200 font-semibold hover:underline cursor-pointer bg-transparent border-0 p-0 inline"
                    >
                      Cookie Details
                    </button>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-nowrap items-center gap-2 sm:gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowDeclaration(false)
                    setShowModal(true)
                  }}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-2.5 sm:px-4 py-2.5 rounded-lg border border-slate-300 dark:border-[#3A506B] bg-white dark:bg-[#1C2541] hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 text-slate-700 dark:text-slate-200 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] text-xs sm:text-[0.8125rem] font-semibold transition-colors cursor-pointer sm:whitespace-nowrap"
                >
                  <SlidersHorizontal className="size-3.5" aria-hidden="true" />
                  <span>Customize</span>
                </button>
                <button
                  type="button"
                  onClick={handleRejectOptional}
                  className="min-h-[40px] px-2.5 sm:px-4 py-2.5 rounded-lg border border-slate-300 dark:border-[#3A506B] bg-white dark:bg-[#1C2541] hover:bg-slate-100 dark:hover:bg-[#3A506B] text-[#0A1628] dark:text-slate-100 text-xs sm:text-[0.8125rem] font-semibold transition-colors cursor-pointer sm:whitespace-nowrap"
                >
                  Reject Optional
                </button>
                <button
                  type="button"
                  onClick={handleAcceptAll}
                  className="col-span-2 sm:col-auto inline-flex items-center justify-center gap-1.5 min-h-[40px] px-2.5 sm:px-5 py-2.5 rounded-lg bg-[#0052cb] hover:bg-[#003da8] text-white dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] dark:text-[#0B132B] text-xs sm:text-[0.8125rem] font-semibold shadow-sm shadow-blue-600/25 dark:shadow-none transition-colors cursor-pointer sm:whitespace-nowrap"
                >
                  <Check className="size-3.5" aria-hidden="true" />
                  <span>Accept All</span>
                </button>
              </div>
            </div>
          </motion.aside>
        ) : null}
      </AnimatePresence>

      {/* 2. On-Demand Preferences & Cookie Declaration Modal (Opens only on Customize / Footer Cookie Settings) */}
      <AnimatePresence>
        {showModal ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cookie-preferences-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setShowModal(false)
              }
            }}
            className="fixed inset-0 z-[80] flex items-center justify-center p-4 sm:p-6 bg-[#0B132B]/55 backdrop-blur-xs font-inter-tight"
          >
            <motion.div
              initial={{ opacity: 0.92, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 shadow-[0_30px_80px_-16px_rgba(6,14,27,0.45)] overflow-hidden"
            >
              {/* Modal Header */}
              <div className="px-6 py-5 bg-[#1C2541] border border-white/10 text-white flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="size-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-zinc-300 shrink-0 mt-0.5">
                    <ShieldCheck className="size-5" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="text-[0.65625rem] font-mono uppercase tracking-[0.18em] text-zinc-300 font-semibold">
                      CoVision Infotech • Privacy Center
                    </span>
                    <h2
                      id="cookie-preferences-title"
                      className="font-bricolage text-lg sm:text-xl font-bold mt-0.5 text-white"
                    >
                      Cookie &amp; Privacy Preferences
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  aria-label="Close cookie preferences dialog"
                  className="size-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer transition-colors shrink-0"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>

              {/* Category Controls & Declaration Table */}
              <div className="p-6 max-h-[60vh] overflow-y-auto space-y-3.5">
                {gpcDetected ? (
                  <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-500/30 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
                    Your browser&apos;s <strong className="font-semibold">Global Privacy Control (GPC)</strong> signal is active. Optional analytics and marketing tracking remain disabled unless you explicitly enable them.
                  </div>
                ) : null}

                {/* Strictly Necessary */}
                <div className="rounded-xl border border-slate-200 dark:border-[#3A506B]/85 bg-slate-50/80 dark:bg-[#1C2541] p-4 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bricolage text-sm font-bold text-[#0A1628] dark:text-slate-100">
                        Strictly Necessary Cookies
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-[0.625rem] font-mono font-semibold">
                        Always Active
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Required for website security, form submissions, session protection, and storing your cookie consent choice.
                    </p>
                  </div>
                  <div
                    aria-hidden="true"
                    className="w-11 h-6 rounded-full bg-[#0052cb] dark:bg-[#7CD5C7] flex items-center justify-end px-1 shrink-0 opacity-75"
                  >
                    <span className="size-4 rounded-full bg-white shadow-xs" />
                  </div>
                </div>

                {/* Functional */}
                <div className="rounded-xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-4 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <span className="font-bricolage text-sm font-bold text-[#0A1628] dark:text-slate-100">
                      Functional &amp; Personalization
                    </span>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Persists your local Recently Viewed pages panel across visits (max 5 non-sensitive pages, automatically deleted after 24 hours). Turning this off clears stored history immediately.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={functional}
                    aria-label="Toggle functional cookies"
                    onClick={() => setFunctional((prev) => !prev)}
                    className={`w-11 h-6 rounded-full flex items-center px-1 shrink-0 transition-colors cursor-pointer ${
                      functional ? 'bg-[#0052cb] justify-end' : 'bg-slate-300 dark:bg-[#3A506B] justify-start'
                    }`}
                  >
                    <span className="size-4 rounded-full bg-white shadow-xs" />
                  </button>
                </div>

                {/* Analytics */}
                <div className="rounded-xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-4 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <span className="font-bricolage text-sm font-bold text-[#0A1628] dark:text-slate-100">
                      Analytics &amp; Performance
                    </span>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      First-party diagnostics that measure navigation flow and page responsiveness so we can make solutions easier to find. Cleared immediately when disabled.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={analytics}
                    aria-label="Toggle analytics cookies"
                    onClick={() => setAnalytics((prev) => !prev)}
                    className={`w-11 h-6 rounded-full flex items-center px-1 shrink-0 transition-colors cursor-pointer ${
                      analytics ? 'bg-[#0052cb] justify-end' : 'bg-slate-300 dark:bg-[#3A506B] justify-start'
                    }`}
                  >
                    <span className="size-4 rounded-full bg-white shadow-xs" />
                  </button>
                </div>

                {/* Marketing */}
                <div className="rounded-xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-4 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <span className="font-bricolage text-sm font-bold text-[#0A1628] dark:text-slate-100">
                      Marketing &amp; Campaign Attribution
                    </span>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Remembers referral source parameters (such as UTM campaign tags) when enabled. Zero tracking cookies are set without your consent.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={marketing}
                    aria-label="Toggle marketing cookies"
                    onClick={() => setMarketing((prev) => !prev)}
                    className={`w-11 h-6 rounded-full flex items-center px-1 shrink-0 transition-colors cursor-pointer ${
                      marketing ? 'bg-[#0052cb] justify-end' : 'bg-slate-300 dark:bg-[#3A506B] justify-start'
                    }`}
                  >
                    <span className="size-4 rounded-full bg-white shadow-xs" />
                  </button>
                </div>

                {/* Expandable Enterprise Cookie Declaration Table */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowDeclaration((prev) => !prev)}
                    aria-expanded={showDeclaration}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-slate-200 hover:underline cursor-pointer bg-transparent border-0 p-0"
                  >
                    <span>{showDeclaration ? 'Hide Cookie Declaration' : 'View Cookie Declaration'}</span>
                    <ChevronDown
                      className={`size-3.5 transition-transform ${showDeclaration ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </button>

                  {showDeclaration ? (
                    <div className="mt-3 rounded-xl border border-slate-200 dark:border-[#3A506B]/85 overflow-hidden">
                      <table className="w-full text-left border-collapse text-[0.6875rem]">
                        <thead className="bg-slate-50 dark:bg-[#1C2541] border-b border-slate-200 dark:border-[#3A506B]/85 text-[#0A1628] dark:text-slate-100 font-semibold">
                          <tr>
                            <th className="py-2 px-3">Cookie / Storage</th>
                            <th className="py-2 px-3">Category</th>
                            <th className="py-2 px-3">Purpose</th>
                            <th className="py-2 px-3">Expiry</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-[#3A506B]/60 text-slate-600 dark:text-slate-300 bg-white dark:bg-[#1C2541]">
                          {COOKIE_DECLARATION_INVENTORY.map((item) => (
                            <tr key={item.name}>
                              <td className="py-2 px-3 font-mono text-[0.65625rem] text-[#0A1628] dark:text-slate-100 align-top">
                                {item.name}
                              </td>
                              <td className="py-2 px-3 align-top whitespace-nowrap">
                                {item.categoryLabel}
                              </td>
                              <td className="py-2 px-3 align-top">{item.purpose}</td>
                              <td className="py-2 px-3 align-top whitespace-nowrap">
                                {item.duration}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Modal Action Footer */}
              <div className="px-6 py-4 bg-[#F8FAFC] dark:bg-[#0B132B] border-t border-slate-200 dark:border-[#3A506B]/65 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={handleRejectOptional}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-[#3A506B] bg-white dark:bg-[#1C2541] hover:bg-slate-100 dark:hover:bg-[#3A506B] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
                >
                  Reject Optional
                </button>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveCustom}
                    className="px-4 py-2.5 rounded-lg bg-[#0A1628] dark:bg-[#7CD5C7] hover:bg-slate-800 dark:hover:bg-[#91DFD3] text-white dark:text-[#0B132B] text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Save Preferences
                  </button>
                  <button
                    type="button"
                    onClick={handleAcceptAll}
                    className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#0052cb] hover:bg-[#003da8] text-white dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] dark:text-[#0B132B] text-xs font-semibold shadow-sm shadow-blue-600/25 dark:shadow-none cursor-pointer transition-colors"
                  >
                    <Check className="size-3.5" aria-hidden="true" />
                    <span>Accept All</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  )
}
