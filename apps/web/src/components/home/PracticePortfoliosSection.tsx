import React from 'react'
import type { ServiceDto } from '@covision/shared'
import { getServicePageStandard } from '../../lib/service-page-standard'
import { HoverArrow } from '../ui/HoverArrow'
import { SafeMediaImage } from '../ui/SafeMediaImage'
import { SmartLink } from '../ui/SmartLink'

interface PracticePortfoliosSectionProps {
  services: ServiceDto[]
  publicMediaBaseUrl: string
  sectionNumber?: string
}

export const PracticePortfoliosSection: React.FC<PracticePortfoliosSectionProps> = ({
  services,
  publicMediaBaseUrl,
}) => {
  if (!services || services.length === 0) return null

  return (
    <section
      id="core-engineering"
      className="section-y bg-paper text-ink font-inter-tight"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 lg:mb-14">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0052cb] dark:text-[#7CD5C7]">
              Capabilities
            </p>
            <h2 className="font-bricolage text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-[-0.025em] text-[#0A1628] dark:text-white leading-[1.1]">
              Engineering services built for measurable growth.
            </h2>
            <p className="text-base text-[#425466] dark:text-slate-300 leading-relaxed">
              From the first product idea to modernising critical business systems, our teams deliver practical, maintainable technology.
            </p>
          </div>

          <SmartLink
            href="/services"
            className="group shrink-0 inline-flex items-center gap-2 text-sm font-semibold text-[#0052cb] dark:text-[#7CD5C7] hover:underline"
          >
            <span>All Services</span>
            <HoverArrow />
          </SmartLink>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
          {services.slice(0, 6).map((srv) => {
            const href = srv.slug.includes('ai') ? '/ai' : `/services/${srv.slug}`
            return (
              <SmartLink key={srv.slug} href={href} className="group flex flex-col">
                <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-paper-deep">
                  <SafeMediaImage
                    media={srv.heroImage}
                    publicMediaBaseUrl={publicMediaBaseUrl}
                    fallbackAlt={srv.title}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <h3 className="mt-5 font-bricolage text-xl font-semibold text-[#0A1628] dark:text-white group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors leading-snug">
                  {srv.title}
                </h3>
                <p className="mt-2 text-sm text-[#425466] dark:text-slate-300 leading-relaxed line-clamp-2">
                  {getServicePageStandard(srv.slug).heroSummary}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#0052cb] dark:text-[#7CD5C7]">
                  <span>Learn more</span>
                  <HoverArrow />
                </span>
              </SmartLink>
            )
          })}
        </div>
      </div>
    </section>
  )
}
