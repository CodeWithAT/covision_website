import React, { useEffect, useMemo, useRef } from 'react'
import type { TechnologyDto } from '@covision/shared'
import { filterPublicTechnologies } from '../../lib/credibility-governance'
import { TECH_BRAND_LOGOS } from '../../lib/tech-brand-logos'
import { SectionEyebrow } from '../ui/SectionEyebrow'

interface TechStackMatrixSectionProps {
  technologies: TechnologyDto[]
  sectionNumber?: string
}

/** Curated flagship stack slugs split into two balanced, recognizable opposing rows. */
const ROW_ONE_PRIORITY_SLUGS = [
  'react-js',
  'next-js',
  'typescript',
  'tailwind-css',
  'vite',
  'figma',
  'aws',
  'google-cloud',
  'microsoft-azure',
  'cloudflare',
  'vercel',
  'flutter',
  'vue-js',
  'angular-js',
  'framer-motion',
  'tanstack',
]

const ROW_TWO_PRIORITY_SLUGS = [
  'node-js',
  'python',
  'go',
  'rust',
  'java',
  'fastapi',
  'graphql',
  'postgresql',
  'mongodb',
  'redis',
  'elastic-search',
  'apache-kafka',
  'docker',
  'kubernetes',
  'terraform',
  'pytorch',
  'tensorflow',
  'langchain',
  'github-actions',
  'stripe',
]

/** Ensures each marquee half-track fills even ultra-wide displays without visual seams. */
function buildHalfTrack(items: TechnologyDto[], minTiles = 16): TechnologyDto[] {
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
  speedPxPerSec: number
  label: string
}> = ({ items, reverse = false, speedPxPerSec, label }) => {
  const halfTrack = useMemo(() => buildHalfTrack(items), [items])
  const trackRef = useRef<HTMLDivElement>(null)
  const pausedRef = useRef(false)

  useEffect(() => {
    const el = trackRef.current
    if (!el || halfTrack.length === 0) return

    let halfWidth = el.scrollWidth / 2
    // Start reverse track offset mid-way so tiles begin staggered relative to row 1
    let offsetX = reverse && halfWidth > 0 ? -halfWidth * 0.65 : 0
    let lastTime = performance.now()
    let rafId = 0

    const updateWidth = () => {
      if (!el) return
      const nextHalf = el.scrollWidth / 2
      if (nextHalf > 0) halfWidth = nextHalf
    }

    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateWidth) : null
    ro?.observe(el)

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000))
      lastTime = now

      if (!pausedRef.current && halfWidth > 0) {
        if (reverse) {
          offsetX += speedPxPerSec * dt
          while (offsetX >= 0) offsetX -= halfWidth
        } else {
          offsetX -= speedPxPerSec * dt
          while (offsetX <= -halfWidth) offsetX += halfWidth
        }
        el.style.transform = `translate3d(${offsetX.toFixed(2)}px, 0, 0)`
      }

      rafId = window.requestAnimationFrame(step)
    }

    rafId = window.requestAnimationFrame(step)
    return () => {
      window.cancelAnimationFrame(rafId)
      ro?.disconnect()
    }
  }, [halfTrack, reverse, speedPxPerSec])

  if (halfTrack.length === 0) return null

  return (
    <div
      className="marquee-track mask-fade-x overflow-hidden py-2"
      role="region"
      aria-label={label}
      data-marquee-direction={reverse ? 'ltr' : 'rtl'}
      onMouseEnter={() => {
        pausedRef.current = true
      }}
      onMouseLeave={() => {
        pausedRef.current = false
      }}
      onFocus={() => {
        pausedRef.current = true
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          pausedRef.current = false
        }
      }}
    >
      <div
        ref={trackRef}
        className="flex w-max will-change-transform gap-5 sm:gap-6 pr-5 sm:pr-6"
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
                className="group relative flex h-16 w-16 sm:h-[4.75rem] sm:w-[4.75rem] shrink-0 items-center justify-center rounded-2xl border border-white/[0.12] bg-gradient-to-b from-white/[0.08] to-white/[0.02] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_12px_28px_-14px_rgba(2,6,23,0.85)] backdrop-blur-xs transition-all duration-250 hover:-translate-y-1 hover:border-[#7CD5C7]/60 hover:from-white/[0.14] hover:to-white/[0.05] hover:shadow-[0_0_26px_-6px_rgba(124,213,199,0.4)]"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-7 w-7 sm:h-8 sm:w-8 transition-transform duration-250 group-hover:scale-110"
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
  const { rowOne, rowTwo } = useMemo(() => {
    const allowed = filterPublicTechnologies(technologies).filter((t) =>
      Boolean(TECH_BRAND_LOGOS[t.slug]),
    )
    const bySlug = new Map(allowed.map((t) => [t.slug, t]))

    const pickByOrder = (slugs: string[]) =>
      slugs.map((slug) => bySlug.get(slug)).filter((t): t is TechnologyDto => Boolean(t))

    const curatedOne = pickByOrder(ROW_ONE_PRIORITY_SLUGS)
    const curatedTwo = pickByOrder(ROW_TWO_PRIORITY_SLUGS)

    if (curatedOne.length >= 6 && curatedTwo.length >= 6) {
      return { rowOne: curatedOne, rowTwo: curatedTwo }
    }

    return {
      rowOne: allowed.filter((_, i) => i % 2 === 0),
      rowTwo: allowed.filter((_, i) => i % 2 === 1),
    }
  }, [technologies])

  if (rowOne.length === 0 && rowTwo.length === 0) return null

  return (
    <section
      id="tech-stack-matrix"
      className="py-20 bg-paper border-t border-ink-line font-inter-tight"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-2.5 max-w-2xl">
          <SectionEyebrow number={sectionNumber} label="Supporting Technologies" />
          <h2 className="font-bricolage text-2xl sm:text-3xl font-extrabold text-ink">
            Tools Used Within Governed Delivery
          </h2>
          <p className="text-xs sm:text-sm text-[#425466] dark:text-slate-300 leading-relaxed">
            Rather than forcing a fixed technology stack on every engagement, we align architecture
            and tooling to your team&apos;s cloud boundaries, maintainability needs, and existing systems.
          </p>
        </div>

        {/* Sculpted Midnight Opposing Dual-Row Icon-Only Marquee */}
        <div className="relative overflow-hidden rounded-[2rem] border border-slate-800/85 dark:border-[#3A506B]/75 bg-gradient-to-b from-[#071022] via-[#0B152C] to-[#071022] dark:from-[#081022] dark:via-[#0F1B36] dark:to-[#081022] py-8 sm:py-11 shadow-[0_28px_70px_-24px_rgba(10,22,40,0.5)]">
          {/* Subtle top specular accent hairline */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-[#7CD5C7]/45 to-transparent"
          />
          {/* Subtle engineering radial ambient glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_25%_20%,rgba(124,213,199,0.09),transparent_50%),radial-gradient(ellipse_at_75%_80%,rgba(0,82,203,0.14),transparent_55%)]"
          />

          <div className="relative space-y-4 sm:space-y-5">
            {/* Row 1: Right -> Left */}
            <MarqueeRow
              items={rowOne}
              speedPxPerSec={58}
              label="Frontend, mobile, and cloud platform logos moving right to left"
            />
            {/* Row 2: Left -> Right */}
            <MarqueeRow
              items={rowTwo}
              reverse
              speedPxPerSec={62}
              label="Backend, AI, and database platform logos moving left to right"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
