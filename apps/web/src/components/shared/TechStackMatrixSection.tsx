import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import type { TechnologyDto } from '@covision/shared'
import { filterPublicTechnologies } from '../../lib/credibility-governance'
import { TECH_BRAND_LOGOS } from '../../lib/tech-brand-logos'
import { SectionEyebrow } from '../ui/SectionEyebrow'

interface TechStackMatrixSectionProps {
  technologies: TechnologyDto[]
  sectionNumber?: string
}

const CATEGORY_LABELS: Record<string, string> = {
  all: 'All Technologies',
  frontend: 'Frontend & Interactive UI',
  backend: 'Backend & APIs',
  cloud: 'Cloud & Distributed Systems',
  ai_data: 'AI, ML & Data Pipelines',
  database: 'Databases & Messaging',
  devops: 'DevOps & Containers',
}

/** Ensures a marquee half-track has enough tiles to span wide viewports with zero gap. */
function buildHalfTrack(items: TechnologyDto[], minTiles = 14): TechnologyDto[] {
  if (items.length === 0) return []
  const result: TechnologyDto[] = []
  while (result.length < minTiles) {
    result.push(...items)
  }
  return result
}

const MarqueeRow: React.FC<{
  items: TechnologyDto[]
  reverse?: boolean
  durationSeconds: number
  label: string
}> = ({ items, reverse = false, durationSeconds, label }) => {
  const halfTrack = useMemo(() => buildHalfTrack(items), [items])
  if (halfTrack.length === 0) return null

  return (
    <div
      className="marquee-track mask-fade-x overflow-hidden py-1.5"
      role="region"
      aria-label={label}
    >
      <div
        className={`${reverse ? 'animate-marquee-reverse' : 'animate-marquee'} gap-4 sm:gap-5 pr-4 sm:pr-5`}
        style={{ '--marquee-duration': `${durationSeconds}s` } as React.CSSProperties}
      >
        {[0, 1].map((loopCopy) =>
          halfTrack.map((tech, idx) => {
            const logo = TECH_BRAND_LOGOS[tech.slug]
            if (!logo) return null
            const isDuplicateCopy = loopCopy === 1 || idx >= items.length
            return (
              <div
                key={`${loopCopy}-${tech.slug}-${idx}`}
                title={tech.name}
                role="img"
                aria-label={isDuplicateCopy ? undefined : tech.name}
                aria-hidden={isDuplicateCopy ? true : undefined}
                className="group relative flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-[#101C36]/90 shadow-[0_10px_24px_-12px_rgba(2,6,23,0.75)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#7CD5C7]/55 hover:bg-[#17284B]"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-7 w-7 sm:h-9 sm:w-9 transition-transform duration-200 group-hover:scale-110"
                  fill={logo.color}
                  aria-hidden="true"
                >
                  <path d={logo.path} />
                </svg>
              </div>
            )
          }),
        )}
      </div>
    </div>
  )
}

export const TechStackMatrixSection: React.FC<TechStackMatrixSectionProps> = ({
  technologies,
  sectionNumber = '02',
}) => {
  const [activeTechCat, setActiveTechCat] = useState<string>('all')

  const logoEnabledTech = useMemo(() => {
    const seenLogoKey = new Set<string>()
    return filterPublicTechnologies(technologies).filter((tech) => {
      const logo = TECH_BRAND_LOGOS[tech.slug]
      if (!logo) return false
      if (seenLogoKey.has(logo.path)) return false
      seenLogoKey.add(logo.path)
      return true
    })
  }, [technologies])

  if (logoEnabledTech.length === 0) return null

  const filteredTech =
    activeTechCat === 'all'
      ? logoEnabledTech
      : logoEnabledTech.filter((t) => t.category === activeTechCat)

  const rowOne = filteredTech.filter((_, idx) => idx % 2 === 0)
  const rowTwoRaw = filteredTech.filter((_, idx) => idx % 2 === 1)
  const rowTwo = rowTwoRaw.length > 0 ? rowTwoRaw : [...filteredTech].reverse()

  const rowOneDuration = Math.max(28, Math.min(62, Math.round(buildHalfTrack(rowOne).length * 2.2)))
  const rowTwoDuration = Math.max(30, Math.min(66, Math.round(buildHalfTrack(rowTwo).length * 2.35)))

  return (
    <section
      id="tech-stack-matrix"
      className="py-20 bg-paper border-t border-ink-line font-inter-tight"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-7">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <SectionEyebrow number={sectionNumber} label="Supporting Technologies" />
            <h2 className="font-bricolage text-2xl sm:text-3xl font-extrabold text-ink">
              Tools Used Within Governed Delivery
            </h2>
            <p className="text-xs sm:text-sm text-[#425466] dark:text-slate-300 leading-relaxed">
              Rather than forcing a fixed technology stack on every engagement, we align architecture
              and tooling to your team&apos;s cloud boundaries, maintainability needs, and existing systems.
            </p>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {Object.entries(CATEGORY_LABELS).map(([catKey, catLabel]) => {
            const isSelected = activeTechCat === catKey
            return (
              <button
                key={catKey}
                type="button"
                onClick={() => setActiveTechCat(catKey)}
                className={`relative rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  isSelected
                    ? 'text-white dark:text-[#0B132B]'
                    : 'bg-white dark:bg-[#1C2541] border border-ink-line text-[#425466] dark:text-slate-300 hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70'
                }`}
              >
                {isSelected ? (
                  <motion.span
                    layoutId="tech-cat-pill"
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-0 rounded-full bg-[#0052cb] dark:bg-[#7CD5C7]"
                  />
                ) : null}
                <span className="relative z-10">{catLabel}</span>
              </button>
            )
          })}
        </div>

        {/* Opposing Dual-Row Icon-Only Marquee Showcase */}
        <div className="relative overflow-hidden rounded-3xl border border-slate-800/80 dark:border-[#3A506B]/75 bg-[#071122] dark:bg-[#0B132B] py-7 sm:py-9 shadow-[0_24px_60px_-20px_rgba(10,22,40,0.45)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(124,213,199,0.08),transparent_55%),radial-gradient(ellipse_at_bottom,rgba(0,82,203,0.12),transparent_60%)]"
          />
          <div className="relative space-y-4 sm:space-y-5">
            <MarqueeRow
              items={rowOne}
              durationSeconds={rowOneDuration}
              label="Primary engineering and platform logos scrolling right to left"
            />
            <MarqueeRow
              items={rowTwo}
              reverse
              durationSeconds={rowTwoDuration}
              label="Infrastructure, AI, and database logos scrolling left to right"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
