import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Cpu } from 'lucide-react'
import type { TechnologyDto } from '@covision/shared'
import { filterPublicTechnologies } from '../../lib/credibility-governance'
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

export const TechStackMatrixSection: React.FC<TechStackMatrixSectionProps> = ({
  technologies,
  sectionNumber = '02',
}) => {
  const [activeTechCat, setActiveTechCat] = useState<string>('all')

  const visibleTechnologies = filterPublicTechnologies(technologies)
  if (visibleTechnologies.length === 0) return null

  const filteredTech =
    activeTechCat === 'all'
      ? visibleTechnologies
      : visibleTechnologies.filter((t) => t.category === activeTechCat)

  return (
    <section id="tech-stack-matrix" className="py-20 bg-paper border-t border-ink-line font-inter-tight">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-white dark:bg-[#1C2541] stripe-card p-6 sm:p-10 space-y-6">
          <div className="space-y-2">
            <SectionEyebrow number={sectionNumber} label="Supporting Technologies" />
            <h2 className="font-bricolage text-2xl sm:text-3xl font-extrabold text-ink">
              Tools Used Within Governed Delivery
            </h2>
            <p className="text-xs sm:text-sm text-[#425466] dark:text-slate-300 max-w-2xl leading-relaxed">
              Rather than forcing a fixed technology stack on every engagement, we align architecture
              and tooling to your team&apos;s cloud boundaries, maintainability needs, and existing systems.
            </p>
          </div>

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
                      : 'bg-paper border border-ink-line text-[#425466] dark:text-slate-300 hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70'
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

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {filteredTech.map((tech) => (
              <div
                key={tech.slug}
                className="rounded-2xl bg-paper stripe-card p-3.5 flex items-center gap-2.5"
              >
                <Cpu className="size-3.5 text-[#0052cb] dark:text-slate-200 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="font-bricolage text-xs sm:text-sm font-bold text-ink truncate">
                    {tech.name}
                  </div>
                  <div className="font-mono text-[0.625rem] text-neutral-500 dark:text-slate-300 uppercase">
                    {tech.category}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
