import React from 'react'
import { motion } from 'framer-motion'
import { BarChart3, Brain, Cloud, Code2, Palette, Smartphone } from 'lucide-react'
import type { ServiceDto } from '@covision/shared'
import { getServicePageStandard } from '../../lib/service-page-standard'
import { HoverArrow } from '../ui/HoverArrow'
import { SafeMediaImage } from '../ui/SafeMediaImage'
import { SectionEyebrow } from '../ui/SectionEyebrow'
import { SmartLink } from '../ui/SmartLink'

interface PracticePortfoliosSectionProps {
  services: ServiceDto[]
  publicMediaBaseUrl: string
  sectionNumber?: string
}

function pickServiceIcon(slug: string) {
  if (slug.includes('software')) return Code2
  if (slug.includes('app')) return Smartphone
  if (slug.includes('data')) return BarChart3
  if (slug.includes('cloud')) return Cloud
  if (slug.includes('ai')) return Brain
  if (slug.includes('ux') || slug.includes('design')) return Palette
  return Code2
}

export const PracticePortfoliosSection: React.FC<PracticePortfoliosSectionProps> = ({
  services,
  publicMediaBaseUrl,
  sectionNumber = '01',
}) => {
  if (!services || services.length === 0) return null

  return (
    <section
      id="core-engineering"
      className="section-y bg-paper relative border-t border-ink-line text-ink font-inter-tight"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10 md:mb-12">
          <SectionEyebrow number={sectionNumber} label="What we do" tone="dark" />
          <h2 className="mt-3 font-bricolage text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[-0.03em] text-ink leading-[1.06]">
            Capabilities engineered for{' '}
            <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#5BC0BE]">measurable growth.</span>
          </h2>
          <p className="mt-4 text-base text-[#425466] dark:text-slate-300 leading-relaxed">
            From the first product idea to modernising critical business systems, our teams combine product thinking and engineering discipline to deliver practical, maintainable technology.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {services.slice(0, 6).map((srv, idx) => {
            const Icon = pickServiceIcon(srv.slug)
            const href = srv.slug.includes('ai') ? '/ai' : `/services/${srv.slug}`
            return (
              <motion.div
                key={srv.slug}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.45, delay: (idx % 3) * 0.06, ease: [0.16, 1, 0.3, 1] }}
                className="h-full"
              >
                <SmartLink
                  href={href}
                  className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white dark:bg-[#1C2541] stripe-card"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-paper-deep">
                    <SafeMediaImage
                      media={srv.heroImage}
                      publicMediaBaseUrl={publicMediaBaseUrl}
                      fallbackAlt={srv.title}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center justify-center size-9 2xl:size-11 rounded-xl bg-blue-50 dark:bg-[#0B132B]/70 border border-blue-100 dark:border-[#3A506B] text-[#0052cb] dark:text-[#5BC0BE] group-hover:bg-[#0052cb] dark:group-hover:bg-[#5BC0BE] group-hover:text-white dark:group-hover:text-[#0B132B] transition-colors">
                        <Icon className="size-4.5 2xl:size-5.5" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-[0.65625rem] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                        {getServicePageStandard(srv.slug).plainTitle}
                      </span>
                    </div>
                    <h3 className="mt-4 font-bricolage text-xl font-bold leading-snug text-ink transition-colors group-hover:text-[#0052cb] dark:group-hover:text-[#5BC0BE]">
                      {srv.title}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-neutral-600 dark:text-slate-300 line-clamp-3">
                      {getServicePageStandard(srv.slug).heroSummary}
                    </p>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0052cb] dark:text-[#5BC0BE]">
                      <span>Explore capability</span>
                      <HoverArrow />
                    </span>
                  </div>
                </SmartLink>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
