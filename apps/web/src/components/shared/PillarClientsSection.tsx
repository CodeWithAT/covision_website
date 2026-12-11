import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Activity,
  Cpu,
  Globe2,
  Layers,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react'
import type { ClientDto } from '@covision/shared'
import { anonymizePendingClient } from '../../lib/credibility-governance'
import { HoverArrow } from '../ui/HoverArrow'
import { SectionEyebrow } from '../ui/SectionEyebrow'
import { SmartLink } from '../ui/SmartLink'

interface PillarClientsSectionProps {
  clients: ClientDto[]
  sectionNumber?: string
}

type SectorFilter = 'all' | 'commerce' | 'fintech' | 'healthcare_ai' | 'platforms'

const PARTNER_ICONS = [Globe2, Cpu, Layers, Zap, Activity, ShieldCheck, Sparkles]

function classifySector(sectorText: string): SectorFilter {
  const hay = sectorText.toLowerCase()
  if (hay.includes('retail') || hay.includes('commerce') || hay.includes('apparel') || hay.includes('fashion')) {
    return 'commerce'
  }
  if (hay.includes('fin') || hay.includes('pay') || hay.includes('bank')) {
    return 'fintech'
  }
  if (hay.includes('health') || hay.includes('clinical') || hay.includes('life') || hay.includes('ai')) {
    return 'healthcare_ai'
  }
  return 'platforms'
}

export const PillarClientsSection: React.FC<PillarClientsSectionProps> = ({
  clients,
  sectionNumber = '06',
}) => {
  const [activeSector, setActiveSector] = useState<SectorFilter>('all')

  const normalizedClients = useMemo(() => {
    const seen = new Set<string>()
    return (clients || [])
      .map((client) => {
        const safe = anonymizePendingClient(client)
        return {
          slug: client.slug,
          displayName: safe.displayName,
          sectorLabel: safe.sectorLabel,
          highlight: safe.highlight,
          bucket: classifySector(`${safe.displayName} ${safe.sectorLabel}`),
        }
      })
      .filter((item) => {
        if (seen.has(item.displayName)) return false
        seen.add(item.displayName)
        return true
      })
  }, [clients])

  if (normalizedClients.length === 0) return null

  const filteredClients =
    activeSector === 'all'
      ? normalizedClients.slice(0, 8)
      : normalizedClients.filter((c) => c.bucket === activeSector).slice(0, 8)

  return (
    <section
      id="pillar-clients"
      className="section-y bg-paper dark:bg-[#09090B] relative border-t border-slate-200/80 dark:border-white/15 font-inter-tight text-[#0A1628] dark:text-zinc-100"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl space-y-3">
            <SectionEyebrow
              number={sectionNumber}
              label="Sector & Enterprise Experience"
              tone="dark"
            />

            <h2 className="font-bricolage text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#0A1628] dark:text-white tracking-[-0.03em] leading-[1.06]">
              Enterprise sectors &amp;{' '}
              <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#E5C07B]">
                production ecosystems.
              </span>
            </h2>
            <p className="text-sm sm:text-base text-[#425466] dark:text-zinc-300 leading-relaxed">
              Partnering with growth-focused organizations across retail, financial services, healthcare, and enterprise operations to modernize core systems.
            </p>
            <p className="text-xs font-mono text-slate-500 dark:text-zinc-400">
              Client organization names are anonymised where NDA terms or written disclosure permissions apply.
            </p>
          </div>

          {/* Calm Filter Tabs (No Distracting Auto-Scroll Marquee — Roadmap Section 7) */}
          <div className="inline-flex flex-wrap items-center gap-1 p-1.5 rounded-2xl bg-[#F8FAFC] dark:bg-[#111114] border border-slate-200/90 dark:border-white/15 self-start lg:self-end">
            {(
              [
                ['all', 'Featured Sectors'],
                ['commerce', 'Retail & Commerce'],
                ['fintech', 'FinTech & Data'],
                ['healthcare_ai', 'Healthcare & AI'],
                ['platforms', 'Enterprise Platforms'],
              ] as const
            ).map(([key, label]) => {
              const isSelected = activeSector === key
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveSector(key)}
                  className={`relative px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    isSelected ? 'text-white' : 'text-[#425466] dark:text-zinc-300 hover:text-[#0A1628] dark:hover:text-white'
                  }`}
                >
                  {isSelected ? (
                    <motion.span
                      layoutId="pillar-sector-filter-pill"
                      className="absolute inset-0 rounded-xl bg-[#0052cb]"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  ) : null}
                  <span className="relative z-10">{label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Calm Structured Enterprise Sector Grid */}
        <div className="rounded-3xl border border-slate-200 dark:border-white/15 bg-slate-200/75 dark:bg-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden shadow-xs">
          {filteredClients.map((client, idx) => {
            const IconComponent = PARTNER_ICONS[idx % PARTNER_ICONS.length]
            return (
              <div
                key={client.slug}
                className="bg-white dark:bg-[#111114] p-6 flex flex-col justify-between gap-4 hover:bg-[#F8FAFC] dark:hover:bg-[#18181C] transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="size-10 rounded-xl bg-blue-50 dark:bg-white/[0.06] border border-blue-100 dark:border-white/15 text-[#0052cb] dark:text-zinc-200 flex items-center justify-center shrink-0">
                    <IconComponent className="size-4.5" aria-hidden="true" />
                  </div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                    0{idx + 1}
                  </span>
                </div>
                <div className="space-y-1">
                  <h3 className="font-bricolage text-base font-bold text-[#0A1628] dark:text-white leading-snug">
                    {client.displayName}
                  </h3>
                  <p className="text-xs font-medium text-[#0052cb] dark:text-zinc-200">{client.sectorLabel}</p>
                </div>
              </div>
            )
          })}
        </div>

        {/* Clean Enterprise Consultation Callout */}
        <div className="p-7 sm:p-9 rounded-3xl bg-[#0A1628] text-white flex flex-col md:flex-row items-center justify-between gap-6 border border-slate-800">
          <div className="space-y-1.5 text-center md:text-left">
            <h3 className="font-bricolage text-xl sm:text-2xl font-bold">
              Need references relevant to your{' '}
              <span className="font-editorial italic font-normal text-[#E5C07B]">
                industry &amp; compliance scope?
              </span>
            </h3>
            <p className="text-xs sm:text-sm text-slate-300">
              Request a private NDA briefing with our delivery leadership to review relevant architectures and references.
            </p>
          </div>

          <SmartLink
            href="/contact?intent=project"
            className="group px-6 py-3.5 rounded-full bg-[#0052cb] hover:bg-[#003da8] text-white font-semibold text-xs sm:text-sm transition-colors shadow-sm whitespace-nowrap shrink-0 inline-flex items-center gap-2"
          >
            <span>Discuss your project</span>
            <HoverArrow />
          </SmartLink>
        </div>
      </div>
    </section>
  )
}
