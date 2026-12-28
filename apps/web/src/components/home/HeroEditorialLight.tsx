import React from 'react'
import type { HomepageGlobalDto, ServiceDto, StatisticDto } from '@covision/shared'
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
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B132B]/95 via-[#0B132B]/78 to-[#0B132B]/45" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B132B]/80 via-transparent to-[#0B132B]/40" />
      </div>

      {/* Minimal Executive Left-Aligned Composition */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 pb-20 lg:pt-36 lg:pb-24">
        <div className="max-w-3xl">
          <h1 className="font-bricolage text-4xl sm:text-6xl lg:text-[4.25rem] font-semibold tracking-[-0.03em] leading-[1.06] text-white">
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
      </div>
    </section>
  )
}
