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
 * Uniform fixed-height executive header banner across every inner page:
 * consistent pixel height, zero hero buttons, clean breadcrumbs and concise summary.
 */
export const PageHeroBanner: React.FC<PageHeroBannerProps> = ({
  eyebrow,
  headline,
  subheadline,
  heroMedia,
  publicMediaBaseUrl,
  canonicalBaseUrl,
  breadcrumbs,
  glowColor = 'rgba(0,82,203,0.16)',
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
      className="relative w-full min-h-[280px] md:h-[310px] overflow-hidden bg-[#060E1B] border-b border-slate-800/80 text-white font-inter-tight"
    >
      {/* Background Architectural Artwork + Uniform Editorial Scrim */}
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

      {/* Uniform Top Bar + Headline Frame */}
      <div className="relative z-20 mx-auto max-w-7xl h-full px-4 sm:px-6 lg:px-8 pt-24 pb-8 md:pt-24 md:pb-8 flex flex-col justify-between">
        <div className="flex flex-wrap items-center justify-between gap-3">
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

        <div className="max-w-3xl space-y-2.5 pt-4 md:pt-0">
          <h1 className="font-bricolage text-3xl sm:text-4xl lg:text-[2.85rem] font-bold tracking-[-0.03em] leading-[1.08] text-white line-clamp-2">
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
