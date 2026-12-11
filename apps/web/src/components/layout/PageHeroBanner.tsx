import React from 'react'
import { motion } from 'framer-motion'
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
  layoutVariant = 'classic-card',
  glowColor = 'rgba(0,82,203,0.16)',
  backLabel = 'Return to Ecosystem Overview',
  backHref = '/',
  actions,
}) => {
  const isOverlayLeft = layoutVariant === 'hero-overlay-left'

  const resolvedBreadcrumbs: BreadcrumbItem[] =
    breadcrumbs && breadcrumbs.length > 0
      ? breadcrumbs
      : backHref && backHref !== '/'
        ? [{ label: 'Home', href: '/' }, { label: backLabel, href: backHref }, { label: headline }]
        : [{ label: 'Home', href: '/' }, { label: headline }]

  return (
    <section
      aria-label={headline}
      className="relative w-full overflow-hidden bg-[#060E1B] border-b border-slate-800/80 text-white font-inter-tight"
    >
      {/* Background Architectural Artwork + Editorial Scrim */}
      <div className="absolute inset-0 pointer-events-none select-none">
        {heroMedia ? (
          <SafeMediaImage
            media={heroMedia}
            publicMediaBaseUrl={publicMediaBaseUrl}
            fallbackAlt={headline}
            priority
            className="w-full h-full object-cover object-center opacity-35"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-r from-[#060E1B] via-[#060E1B]/90 to-[#0A1628]/70" />
        <div
          style={{
            background: `radial-gradient(ellipse 70% 55% at 20% 0%, ${glowColor}, transparent 70%)`,
          }}
          className="absolute inset-0"
        />
      </div>

      {/* Immediate Above-the-Fold Executive Content */}
      <div className="relative z-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-12 sm:pb-16">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-7 sm:mb-9">
          <Breadcrumbs
            items={resolvedBreadcrumbs}
            tone="dark"
            canonicalBaseUrl={canonicalBaseUrl}
          />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] backdrop-blur-md px-3.5 py-1 text-[11px] font-mono font-semibold uppercase tracking-wider text-sky-300">
            <span className="size-1.5 rounded-full bg-sky-400" aria-hidden="true" />
            <span>{eyebrow}</span>
          </span>
        </div>

        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className={
            isOverlayLeft
              ? 'max-w-3xl space-y-4 sm:space-y-5'
              : 'flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 lg:gap-10'
          }
        >
          <div className="max-w-3xl space-y-4">
            <h1 className="font-bricolage text-3xl sm:text-4xl lg:text-[3.15rem] font-bold tracking-[-0.03em] leading-[1.06] text-white">
              {headline}
            </h1>

            {subheadline ? (
              <p className="text-sm sm:text-base lg:text-[17px] text-slate-300 font-normal leading-relaxed max-w-2xl">
                {subheadline}
              </p>
            ) : null}
          </div>

          {actions ? (
            <div className="flex flex-wrap items-center gap-3 shrink-0 pt-1">{actions}</div>
          ) : null}
        </motion.div>
      </div>
    </section>
  )
}
