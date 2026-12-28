import React from 'react'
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

/**
 * Clean minimal dark editorial header shared across inner pages so the transparent
 * top navigation flows cleanly over every section without pill or badge clutter.
 */
export const PageHeroBanner: React.FC<PageHeroBannerProps> = ({
  headline,
  subheadline,
  heroMedia,
  publicMediaBaseUrl,
  canonicalBaseUrl,
  breadcrumbs,
  backLabel = 'Return to Ecosystem Overview',
  backHref = '/',
}) => {
  const resolvedBreadcrumbs: BreadcrumbItem[] =
    breadcrumbs && breadcrumbs.length > 0
      ? breadcrumbs
      : backHref && backHref !== '/'
        ? [{ label: 'Home', href: '/' }, { label: backLabel, href: backHref }, { label: headline }]
        : [{ label: 'Home', href: '/' }, { label: headline }]

  return (
    <section
      aria-label={headline}
      className="relative w-full min-h-[18.5rem] md:min-h-[20.5rem] overflow-hidden bg-[#0B132B] text-white font-inter-tight flex items-end"
    >
      <div className="absolute inset-0 pointer-events-none select-none">
        {heroMedia ? (
          <SafeMediaImage
            media={heroMedia}
            publicMediaBaseUrl={publicMediaBaseUrl}
            fallbackAlt={headline}
            priority
            className="w-full h-full object-cover object-center opacity-25"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B132B]/95 via-[#0B132B]/85 to-[#0B132B]/65" />
      </div>

      <div className="relative z-20 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 pb-10 md:pt-32 md:pb-12 space-y-5">
        <Breadcrumbs
          items={resolvedBreadcrumbs}
          tone="dark"
          canonicalBaseUrl={canonicalBaseUrl}
        />

        <div className="max-w-3xl space-y-3">
          <h1 className="font-bricolage text-3xl sm:text-4xl lg:text-[3rem] font-semibold tracking-[-0.03em] leading-[1.08] text-white">
            {headline}
          </h1>

          {subheadline ? (
            <p className="text-sm sm:text-base text-slate-300 font-normal leading-relaxed max-w-2xl line-clamp-2">
              {subheadline}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  )
}
