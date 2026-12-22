import { startTransition, useEffect } from 'react'
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
  useNavigate,
  useRouterState,
} from '@tanstack/react-router'
import { MotionConfig, motion, useScroll } from 'framer-motion'
import { resolveLegacyHashRedirect } from '@covision/shared'
import appCss from '../styles/app.css?url'
import { CoVisionFooter } from '../components/layout/CoVisionFooter'
import { CoVisionNavbar } from '../components/layout/CoVisionNavbar'
import { MobileQuickContactBar } from '../components/layout/MobileQuickContactBar'
import { CookieConsentBanner } from '../components/shared/CookieConsentBanner'
import { RecentlyViewedWidget } from '../components/shared/RecentlyViewedWidget'
import { CtaPill } from '../components/ui/CtaPill'
import {
  initCoreWebVitalsObserver,
  initExternalAnalyticsSdks,
  reportRuntimeError,
  trackAnalyticsEvent,
} from '../lib/analytics'
import { setLenisInstance } from '../lib/lenis'
import { THEME_INIT_SCRIPT } from '../lib/theme'
import { getSiteChromeFn } from '../server/cms/chrome-fn'

export const Route = createRootRoute({
  loader: () => getSiteChromeFn(),
  head: () => {
    const gscToken = import.meta.env?.VITE_GSC_VERIFICATION?.trim()
    const meta: Array<Record<string, string>> = [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
      { name: 'theme-color', content: '#0052cb' },
      { title: 'CoVision Infotech — Living Technology & Enterprise Engineering' },
    ]
    if (gscToken) {
      meta.push({ name: 'google-site-verification', content: gscToken })
    }
    return {
      meta,
      links: [
      { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
      { rel: 'manifest', href: '/manifest.json' },
      {
        rel: 'preload',
        as: 'font',
        type: 'font/woff2',
        href: '/fonts/017-NGSwv5HMAFg6IuGlBNMjxLsH8ag.woff2',
        crossOrigin: 'anonymous',
      },
      {
        rel: 'preload',
        as: 'font',
        type: 'font/woff2',
        href: '/fonts/023-tDbv2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKwBNntkaToggR7BYRbKPxDcwg.woff2',
        crossOrigin: 'anonymous',
      },
      { rel: 'stylesheet', href: '/fonts/fonts.css' },
      { rel: 'stylesheet', href: appCss },
    ],
    }
  },
  notFoundComponent: NotFoundView,
  errorComponent: GlobalErrorView,
  component: RootLayout,
})

function GlobalErrorView({ error }: { error?: unknown }) {
  useEffect(() => {
    reportRuntimeError('error_boundary', error)
  }, [error])

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Something Went Wrong | CoVision Infotech</title>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B132B] text-[#0A1628] dark:text-slate-100 flex items-center justify-center px-4 font-sans antialiased">
        <main className="mx-auto max-w-lg rounded-3xl bg-white dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 p-8 text-center space-y-5 shadow-sm">
          <div className="inline-flex rounded-full border border-slate-200 dark:border-[#3A506B]/85 bg-slate-50 dark:bg-[#1C2541] px-3.5 py-1 text-xs font-mono uppercase tracking-[0.18em] text-[#0052cb] dark:text-slate-200">
            Temporary Service Interruption
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1628] dark:text-white">
            We hit an unexpected issue
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Please refresh this page or return to the homepage. If the problem persists, contact us at{' '}
            <a href="mailto:contact@covisioninfotech.com" className="font-semibold text-[#0052cb] dark:text-slate-200 hover:underline">
              contact@covisioninfotech.com
            </a>
            .
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <a
              href="/"
              className="inline-flex items-center justify-center rounded-full bg-[#0A1628] dark:bg-[#7CD5C7] hover:bg-[#0052cb] dark:hover:bg-[#91DFD3] px-5 py-2.5 text-xs font-semibold text-white dark:text-[#0B132B] transition-colors"
            >
              Return Home
            </a>
            <a
              href="/contact"
              className="inline-flex items-center justify-center rounded-full border border-slate-300 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] hover:bg-slate-50 dark:hover:bg-[#3A506B] px-5 py-2.5 text-xs font-semibold text-[#0A1628] dark:text-slate-100 transition-colors"
            >
              Contact Support
            </a>
          </div>
        </main>
      </body>
    </html>
  )
}

function NotFoundView() {
  return (
    <section className="mx-auto max-w-2xl px-4 pt-32 pb-24 text-center space-y-6">
      <title>Page Not Found | CoVision Infotech</title>
      <meta name="robots" content="noindex, nofollow" />
      <div className="inline-flex rounded-full border border-ink-line bg-white dark:bg-[#1C2541] px-4 py-1.5 text-xs font-mono uppercase tracking-[0.2em] text-[#0052cb] dark:text-slate-200">
        404 • Route Not Found
      </div>
      <h1 className="font-bricolage text-4xl sm:text-5xl font-semibold tracking-tight text-ink">
        Page Not Found
      </h1>
      <p className="font-inter-tight text-base text-neutral-600 dark:text-slate-300 leading-relaxed">
        The requested page could not be found or has moved. Explore our solutions or return to the homepage.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <CtaPill href="/" variant="brand">
          Return Home
        </CtaPill>
        <CtaPill href="/services" variant="light">
          Explore Services
        </CtaPill>
      </div>
    </section>
  )
}

function RootLayout() {
  const chrome = Route.useLoaderData()
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const isPreviewRoute = pathname.startsWith('/preview')
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/')
  const hidePublicChrome = isPreviewRoute || isAdminRoute
  const { scrollYProgress } = useScroll()

  useEffect(() => {
    const checkLegacyHash = () => {
      const targetPath = resolveLegacyHashRedirect(window.location.hash)
      if (targetPath && targetPath !== pathname) {
        startTransition(() => {
          void navigate({ to: targetPath as never, replace: true })
        })
      }
    }
    const timer = window.setTimeout(checkLegacyHash, 150)
    window.addEventListener('hashchange', checkLegacyHash)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('hashchange', checkLegacyHash)
    }
  }, [navigate, pathname])

  useEffect(() => {
    if (hidePublicChrome) return
    const stopVitals = initCoreWebVitalsObserver()
    const stopExternal = initExternalAnalyticsSdks()
    const onError = (e: ErrorEvent) => {
      reportRuntimeError('runtime_error', e.error || e.message)
    }
    const onRejection = (e: PromiseRejectionEvent) => {
      reportRuntimeError('unhandledrejection', e.reason)
    }
    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onRejection)
    return () => {
      stopVitals()
      stopExternal()
      window.removeEventListener('error', onError)
      window.removeEventListener('unhandledrejection', onRejection)
    }
  }, [hidePublicChrome])

  useEffect(() => {
    if (hidePublicChrome) return
    trackAnalyticsEvent('page_view', { page_path: pathname || '/' })
  }, [hidePublicChrome, pathname])

  useEffect(() => {
    if (hidePublicChrome) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let rafId = 0
    let destroyed = false
    let lenisInstance: { raf: (t: number) => void; destroy: () => void } | null = null

    import('lenis')
      .then(({ default: Lenis }) => {
        if (destroyed) return
        const lenis = new Lenis({
          duration: 0.85,
          easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          orientation: 'vertical',
          gestureOrientation: 'vertical',
          smoothWheel: true,
          wheelMultiplier: 1.25,
          touchMultiplier: 2.0,
          infinite: false,
        })
        lenisInstance = lenis
        setLenisInstance(lenis)
        const loop = (time: number) => {
          if (destroyed) return
          lenisInstance?.raf(time)
          rafId = window.requestAnimationFrame(loop)
        }
        rafId = window.requestAnimationFrame(loop)
      })
      .catch(() => {})

    return () => {
      destroyed = true
      if (rafId) window.cancelAnimationFrame(rafId)
      setLenisInstance(null)
      lenisInstance?.destroy()
    }
  }, [hidePublicChrome])

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-paper text-ink flex flex-col font-inter-tight antialiased selection:bg-[#0052cb] selection:text-white dark:selection:bg-[#7CD5C7] dark:selection:text-[#0B132B] transition-colors duration-200">
        <MotionConfig reducedMotion="user">
          {!hidePublicChrome ? (
            <>
              <motion.div
                aria-hidden="true"
                className="fixed top-0 left-0 right-0 h-[2.5px] bg-[#0052cb] dark:bg-[#7CD5C7] origin-left z-[100] shadow-sm shadow-blue-500/50 dark:shadow-none pointer-events-none"
                style={{ scaleX: scrollYProgress }}
              />
              <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[120] focus:rounded-full focus:bg-[#0052cb] dark:focus:bg-[#7CD5C7] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white dark:focus:text-[#0B132B] focus:shadow-lg"
              >
                Skip to main content
              </a>
              <CoVisionNavbar
                navigation={chrome?.navigation ?? null}
                websiteSettings={chrome?.websiteSettings ?? null}
                saasProducts={chrome?.saasProducts ?? []}
              />
            </>
          ) : null}

          <main id="main-content" tabIndex={-1} className="flex-1 w-full bg-paper text-ink focus:outline-none">
            <Outlet />
          </main>

          {!hidePublicChrome ? (
            <>
              <CoVisionFooter
                footer={chrome?.footer ?? null}
                companyInfo={chrome?.companyInfo ?? null}
                websiteSettings={chrome?.websiteSettings ?? null}
              />
              <RecentlyViewedWidget />
              <MobileQuickContactBar />
              <CookieConsentBanner />
            </>
          ) : null}
        </MotionConfig>
        <Scripts />
      </body>
    </html>
  )
}
