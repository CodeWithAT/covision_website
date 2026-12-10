import React, { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { Breadcrumbs, type BreadcrumbItem } from '../ui/Breadcrumbs'
import { SafeMediaImage } from '../ui/SafeMediaImage'

interface PageHeroBannerProps {
  eyebrow: string
  headline: string
  subheadline?: string | null
  heroMedia?: unknown
  publicMediaBaseUrl: string
  canonicalBaseUrl?: string | null
  breadcrumbs?: BreadcrumbItem[]
  tone?: 'light' | 'dark'
  layoutVariant?: 'classic-card' | 'hero-overlay-left'
  hideScrollPrompt?: boolean
  glowColor?: string
  backLabel?: string
  backHref?: string
  actions?: React.ReactNode
}

export const PageHeroBanner: React.FC<PageHeroBannerProps> = ({
  eyebrow,
  headline,
  subheadline,
  heroMedia,
  publicMediaBaseUrl,
  canonicalBaseUrl,
  breadcrumbs,
  tone: _tone = 'dark',
  layoutVariant = 'classic-card',
  hideScrollPrompt = false,
  glowColor = 'rgba(0,82,203,0.18)',
  backLabel = 'Return to Ecosystem Overview',
  backHref = '/',
  actions,
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const isOverlayLeft = layoutVariant === 'hero-overlay-left'

  const resolvedBreadcrumbs: BreadcrumbItem[] =
    breadcrumbs && breadcrumbs.length > 0
      ? breadcrumbs
      : backHref && backHref !== '/'
        ? [{ label: 'Home', href: '/' }, { label: backLabel, href: backHref }, { label: headline }]
        : [{ label: 'Home', href: '/' }, { label: headline }]

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  })

  // Original PageHeaderBanner glide-up card dynamics (prevents baked-in banner artwork collision at y=0)
  const cardY = useTransform(scrollYProgress, [0.02, 0.38], ['105%', '0%'])
  const cardOpacity = useTransform(scrollYProgress, [0.02, 0.28], [0, 1])

  // Subtle image zoom & atmospheric dark overlay as card glides up
  const imageScale = useTransform(scrollYProgress, [0, 0.42], [1, 1.04])
  const overlayOpacity = useTransform(scrollYProgress, [0, 0.42], [0, 0.5])

  // Landing scroll cue fades out smoothly as scrolling begins
  const hintOpacity = useTransform(scrollYProgress, [0, 0.08], [1, 0])

  return (
    <section
      ref={containerRef}
      aria-label={headline}
      className={isOverlayLeft ? 'relative w-full min-h-[78vh] md:min-h-[86vh] overflow-hidden bg-[#04081c] flex flex-col justify-between' : 'relative w-full h-[135vh]'}
    >
      <div
        className={
          isOverlayLeft
            ? 'relative w-full min-h-[78vh] md:min-h-[86vh] overflow-hidden bg-[#04081c] flex flex-col justify-between'
            : 'sticky top-0 w-full h-screen supports-[height:100dvh]:h-[100dvh] overflow-hidden bg-[#04081c] flex flex-col justify-between'
        }
      >
        {/* Full-Bleed Architectural Background with Parallax Zoom */}
        <motion.div
          style={{ scale: imageScale }}
          className="absolute inset-0 w-full h-full origin-center transform-gpu will-change-transform pointer-events-none select-none"
        >
          {heroMedia ? (
            <SafeMediaImage
              media={heroMedia}
              publicMediaBaseUrl={publicMediaBaseUrl}
              fallbackAlt={headline}
              priority
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div className="w-full h-full bg-[#04081c]" />
          )}
        </motion.div>

        {/* Scroll-driven atmospheric scrim (classic-card stays crisp at y=0, darkens on scroll) */}
        <motion.div
          style={{ opacity: isOverlayLeft ? 0.55 : overlayOpacity }}
          className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/30 pointer-events-none"
        />

        <div
          style={{
            background: `radial-gradient(ellipse 75% 50% at 50% 0%, ${glowColor}, transparent 65%)`,
          }}
          className="absolute inset-0 pointer-events-none"
        />

        {isOverlayLeft ? (
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 via-45% to-transparent pointer-events-none" />
        ) : null}

        {/* Top Breadcrumb Bar (Accessible ARIA Breadcrumbs + BreadcrumbList JSON-LD) */}
        <div className="relative pt-24 sm:pt-28 px-4 sm:px-6 lg:px-8 z-30 pointer-events-auto">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <Breadcrumbs
              items={resolvedBreadcrumbs}
              tone="dark"
              canonicalBaseUrl={canonicalBaseUrl}
            />

            <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-white bg-[#0052cb]/90 backdrop-blur-md px-4 py-1.5 rounded-full border border-blue-400/40 flex items-center gap-1.5 shadow-md">
              <span className="size-1.5 rounded-full bg-blue-300" aria-hidden="true" />
              <span>{eyebrow}</span>
            </span>
          </div>
        </div>

        {/* Landing Scroll Prompt for classic-card banners */}
        {!hideScrollPrompt && !isOverlayLeft ? (
          <motion.div
            style={{ opacity: hintOpacity }}
            className="absolute bottom-10 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2.5 pointer-events-none"
          >
            <span className="text-[11px] font-mono font-semibold uppercase tracking-widest text-white/90 bg-black/50 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/20 shadow-lg whitespace-nowrap">
              Scroll to View Details ↓
            </span>
            <div className="w-5 h-8 rounded-full border-2 border-white/50 flex items-start justify-center p-1">
              <div className="w-1 h-2 bg-white rounded-full" />
            </div>
          </motion.div>
        ) : null}

        {/* Content Presentation: Left-Aligned Hero Overlay OR Scroll-Glide Frosted White Card */}
        {isOverlayLeft ? (
          <div className="relative z-30 w-full flex-1 flex items-center px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto my-auto pb-12 pt-10 pointer-events-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-2xl text-left flex flex-col items-start transform-gpu will-change-transform"
            >
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-semibold text-white/90 shadow-sm mb-4 sm:mb-5">
                <span className="size-2 rounded-full bg-[#38bdf8]" />
                <span>{eyebrow}</span>
                <span className="text-white/75" aria-hidden="true">•</span>
                <span className="text-neutral-300 font-normal">Enterprise AI &amp; Digital Innovation</span>
              </div>

              <h1 className="font-bricolage text-3xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.04] text-white">
                {headline}
              </h1>

              {subheadline ? (
                <p className="mt-4 sm:mt-5 text-sm sm:text-base lg:text-[17px] text-neutral-200 font-normal leading-relaxed max-w-xl">
                  {subheadline}
                </p>
              ) : null}

              {actions ? (
                <div className="mt-7 sm:mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
                  {actions}
                </div>
              ) : null}
            </motion.div>
          </div>
        ) : (
          <motion.div
            style={{ y: cardY, opacity: cardOpacity }}
            className="relative z-30 w-full pb-8 pt-4 px-4 sm:px-6 lg:px-8 pointer-events-auto mt-auto transform-gpu will-change-transform"
          >
            <div className="max-w-7xl mx-auto">
              <div className="bg-white/95 backdrop-blur-md rounded-3xl p-6 sm:p-9 shadow-2xl border border-white/80 text-ink">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                  <div className="max-w-3xl">
                    <h1 className="font-bricolage text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-ink leading-[1.08]">
                      {headline}
                    </h1>
                    {subheadline ? (
                      <p className="mt-3 text-sm sm:text-base text-neutral-600 leading-relaxed font-normal">
                        {subheadline}
                      </p>
                    ) : null}
                  </div>
                  {actions ? (
                    <div className="flex flex-wrap items-center gap-3 shrink-0">{actions}</div>
                  ) : null}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  )
}
