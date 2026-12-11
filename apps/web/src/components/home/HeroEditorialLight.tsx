import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Cloud,
  Code2,
  Cpu,
  Globe2,
  Handshake,
  History,
  Layers,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import type { HomepageGlobalDto, ServiceDto, StatisticDto } from '@covision/shared'
import { COOKIE_CONSENT_UPDATED_EVENT, readCookieConsent } from '../../lib/cookie-consent'
import {
  clearRecentlyViewed,
  DEFAULT_QUICK_EXPLORE_ITEMS,
  readRecentlyViewed,
  type RecentlyViewedItem,
} from '../../lib/recently-viewed'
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

function splitHighlightTitle(headline: string): { lead: string; highlight: string } {
  const words = headline.trim().split(/\s+/)
  if (words.length <= 2) {
    return { lead: headline, highlight: '' }
  }
  return {
    lead: words.slice(0, -2).join(' '),
    highlight: words.slice(-2).join(' '),
  }
}

function getHeroRecentIcon(category: RecentlyViewedItem['category']) {
  switch (category) {
    case 'ai':
      return Cpu
    case 'cloud':
      return Cloud
    case 'saas':
      return Sparkles
    case 'software':
    default:
      return Code2
  }
}

const AUDIENCE_PATHWAYS = [
  {
    icon: Briefcase,
    audience: 'Business Leaders',
    need: 'Outcomes, timelines & engagement scope',
    cta: 'Discuss a project',
    href: '/contact?intent=project',
  },
  {
    icon: Code2,
    audience: 'CIO / CTO & Engineering',
    need: 'Architecture, integration & governance',
    cta: 'Book a technical consultation',
    href: '/contact?intent=technical',
  },
  {
    icon: Layers,
    audience: 'Product Owners',
    need: 'Capabilities, maturity & demo access',
    cta: 'Request a product demo',
    href: '/contact?intent=demo',
  },
  {
    icon: ShieldCheck,
    audience: 'Procurement & Security',
    need: 'Data handling, NDA & compliance notes',
    cta: 'Request security information',
    href: '/contact?intent=security',
  },
  {
    icon: Users,
    audience: 'Partners & Ecosystem',
    need: 'Co-delivery & integration partnerships',
    cta: 'Become a partner',
    href: '/contact?intent=partner',
  },
]

const TRUST_PILLARS = [
  {
    icon: Handshake,
    title: 'Direct Senior Leadership',
    subtitle: 'Work directly with architects and engineering leads',
  },
  {
    icon: ShieldCheck,
    title: 'Security & NDA by Default',
    subtitle: 'Confidentiality and least-privilege controls from day one',
  },
  {
    icon: CheckCircle2,
    title: 'Client-Owned IP, No Lock-In by Design',
    subtitle: 'Repository, schema, and product ownership agreed in your contract',
  },
  {
    icon: Globe2,
    title: 'Structured Agile Delivery',
    subtitle: 'Clear milestones, bi-weekly demos, and time-zone-aware communication',
  },
]

export const HeroEditorialLight: React.FC<HeroEditorialLightProps> = ({
  homepage: _homepage,
  heroMedia,
  publicMediaBaseUrl,
}) => {
  const [recentItems, setRecentItems] = useState<RecentlyViewedItem[]>(DEFAULT_QUICK_EXPLORE_ITEMS)
  const [hasUserHistory, setHasUserHistory] = useState(false)

  useEffect(() => {
    const syncHeroRecent = () => {
      const consent = readCookieConsent()
      if (consent && !consent.functional) {
        setRecentItems(DEFAULT_QUICK_EXPLORE_ITEMS)
        setHasUserHistory(false)
        return
      }
      const stored = readRecentlyViewed()
      if (stored.length > 0) {
        setRecentItems(stored.slice(0, 3))
        setHasUserHistory(true)
      } else {
        setRecentItems(DEFAULT_QUICK_EXPLORE_ITEMS)
        setHasUserHistory(false)
      }
    }
    const raf = window.requestAnimationFrame(syncHeroRecent)
    window.addEventListener(COOKIE_CONSENT_UPDATED_EVENT, syncHeroRecent)
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener(COOKIE_CONSENT_UPDATED_EVENT, syncHeroRecent)
    }
  }, [])

  const rawHeadline = 'Technology that moves your business forward.'
  const { lead, highlight } = splitHighlightTitle(rawHeadline)
  const eyebrowText = 'ENTERPRISE SOFTWARE ENGINEERING • AI • SAAS PLATFORMS'

  const handleClearRecent = () => {
    clearRecentlyViewed()
    setRecentItems(DEFAULT_QUICK_EXPLORE_ITEMS)
    setHasUserHistory(false)
  }

  return (
    <section
      aria-label="CoVision Infotech Enterprise Hero"
      className="relative bg-white text-[#0A1628] pt-[70px] overflow-hidden selection:bg-[#0052cb] selection:text-white"
    >
      {/* Top Executive Split Canvas with Subtle Architectural Guide Grid */}
      <div className="relative overflow-hidden border-b border-slate-200/80 stripe-guide-bg">
        {/* Restrained White-to-Slate Architectural Backdrop (Roadmap Section 7 Calm Visuals) */}
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none z-0">
          {heroMedia ? (
            <SafeMediaImage
              media={heroMedia}
              publicMediaBaseUrl={publicMediaBaseUrl}
              fallbackAlt={rawHeadline}
              priority
              className="w-full h-full object-cover object-right opacity-10"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-r from-white via-white/95 to-[#F8FAFC]/85" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Buyer-Focused Messaging Column (Roadmap Sections 5 & 17) */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-3">
                <span className="h-[2px] w-7 bg-[#0052cb] rounded-full" aria-hidden="true" />
                <span className="font-mono text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-[#0052cb]">
                  {eyebrowText}
                </span>
              </div>

              <h1 className="font-bricolage text-4xl sm:text-5xl lg:text-[4rem] xl:text-[4.35rem] font-bold tracking-[-0.035em] text-[#0A1628] leading-[1.03]">
                {lead}{' '}
                {highlight ? (
                  <span className="font-editorial italic font-normal text-[#0052cb]">
                    {highlight}
                  </span>
                ) : null}
              </h1>

              <p className="text-base sm:text-[18px] text-[#425466] leading-relaxed max-w-xl">
                CoVision Infotech designs and builds intelligent software, AI-enabled workflows and cloud platforms that help organisations modernise operations, launch digital products and scale with confidence.
              </p>

              {/* Primary & Secondary Buyer CTAs (Roadmap Sections 5 & 17) */}
              <div className="pt-1 flex flex-wrap items-center gap-3.5">
                <SmartLink
                  href="/contact?intent=project"
                  className="group inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#0052cb] hover:bg-[#003da8] text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  <span>Discuss your project</span>
                  <HoverArrow />
                </SmartLink>

                <SmartLink
                  href="/saas"
                  className="group inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white hover:bg-[#F8FAFC] text-[#0A1628] border border-slate-300 hover:border-[#0052cb] text-sm font-semibold transition-colors"
                >
                  <span>Explore our products</span>
                  <HoverArrow />
                </SmartLink>
              </div>

              {/* Concise Plain-Language Value Assurances */}
              <div className="pt-1 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-[13px] text-slate-600 font-medium">
                {[
                  'Custom Software & SaaS Products',
                  'Practical AI & Smart Automation',
                  'Secure, Portable Cloud Systems',
                ].map((label) => (
                  <span key={label} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="size-4 text-[#0052cb]" aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Right Executive "Recently Viewed" Card (Vercel-sharp hairline surface) */}
            <div className="lg:col-span-5 flex lg:justify-end">
              <motion.div
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="w-full max-w-[385px] rounded-2xl bg-white/95 backdrop-blur-xl vercel-grid-frame overflow-hidden"
              >
                <div className="px-5 py-4 border-b border-slate-200/80 bg-[#F8FAFC]/80 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="size-2 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
                    <History className="size-4 text-[#0052cb]" aria-hidden="true" />
                    <span className="font-bricolage text-sm font-bold text-[#0A1628]">
                      Recently Viewed
                    </span>
                  </div>
                  {hasUserHistory ? (
                    <button
                      type="button"
                      onClick={handleClearRecent}
                      className="text-xs font-semibold text-[#0052cb] hover:underline cursor-pointer bg-transparent border-0 p-0"
                    >
                      Clear All
                    </button>
                  ) : (
                    <span className="vercel-kbd uppercase tracking-wider">
                      Quick Access
                    </span>
                  )}
                </div>

                <div className="p-3 space-y-2">
                  {recentItems.slice(0, 3).map((item) => {
                    const Icon = getHeroRecentIcon(item.category)
                    return (
                      <SmartLink
                        key={item.path}
                        href={item.path}
                        className="flex items-center gap-3.5 p-2.5 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/40 transition-all group"
                      >
                        <div className="size-10 rounded-xl bg-[#F8FAFC] border border-slate-200/90 text-[#0052cb] group-hover:bg-[#0052cb] group-hover:text-white group-hover:border-[#0052cb] flex items-center justify-center shrink-0 transition-colors">
                          <Icon className="size-4.5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-bricolage text-[13.5px] font-bold text-[#0A1628] group-hover:text-[#0052cb] truncate transition-colors">
                            {item.title}
                          </div>
                          <div className="text-[11.5px] text-slate-500 line-clamp-2 leading-snug mt-0.5">
                            {item.subtitle}
                          </div>
                        </div>
                        <ChevronRight
                          className="size-4 text-slate-400 group-hover:text-[#0052cb] group-hover:translate-x-0.5 transition-all shrink-0"
                          aria-hidden="true"
                        />
                      </SmartLink>
                    )
                  })}
                </div>

                <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/70 text-center">
                  <SmartLink
                    href="/services"
                    className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] hover:underline"
                  >
                    <span>View All Capabilities &amp; Pages</span>
                    <HoverArrow />
                  </SmartLink>
                </div>
              </motion.div>
            </div>
          </div>

          {/* 5-Audience Buyer Pathways Strip (Roadmap Section 5) */}
          <div className="mt-9 lg:mt-11 rounded-2xl bg-white vercel-grid-frame overflow-hidden">
            <div className="px-5 py-2.5 border-b border-slate-200/80 bg-[#F8FAFC] flex items-center justify-between text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500">
              <span>Start by Role — Tailored Buying Paths</span>
              <span className="hidden sm:inline text-[#0052cb]">5 Dedicated Pathways</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 lg:divide-x lg:divide-dashed divide-slate-200">
              {AUDIENCE_PATHWAYS.map((item) => {
                const Icon = item.icon
                return (
                  <SmartLink
                    key={item.audience}
                    href={item.href}
                    className="group p-4 sm:p-5 hover:bg-[#F8FAFC] transition-colors flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="size-7 rounded-lg bg-blue-50 border border-blue-100 text-[#0052cb] flex items-center justify-center shrink-0">
                          <Icon className="size-3.5" aria-hidden="true" />
                        </span>
                        <span className="font-bricolage text-[13px] font-bold text-[#0A1628] group-hover:text-[#0052cb] transition-colors leading-tight">
                          {item.audience}
                        </span>
                      </div>
                      <p className="text-[11.5px] text-[#425466] leading-snug">{item.need}</p>
                    </div>
                    <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0052cb]">
                      <span>{item.cta}</span>
                      <HoverArrow />
                    </div>
                  </SmartLink>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Section 3: Verified Delivery Trust Strip (Roadmap Section 7) */}
      <div className="bg-white py-8 sm:py-9 border-b border-slate-200/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-center font-bricolage text-base sm:text-lg font-semibold text-[#0A1628] mb-5">
            Built on clear accountability, clean engineering, and{' '}
            <span className="font-editorial italic font-normal text-[#0052cb]">
              undivided client ownership
            </span>
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {TRUST_PILLARS.map((pillar) => {
              const Icon = pillar.icon
              return (
                <div
                  key={pillar.title}
                  className="flex items-start gap-3.5 p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200/80"
                >
                  <div className="size-10 rounded-xl bg-white border border-slate-200 text-[#0052cb] flex items-center justify-center shrink-0">
                    <Icon className="size-4.5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="font-bricolage text-sm font-bold text-[#0A1628]">
                      {pillar.title}
                    </div>
                    <div className="text-xs text-[#425466] mt-0.5 leading-snug">
                      {pillar.subtitle}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
