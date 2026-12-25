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
import { trackAnalyticsEvent } from '../../lib/analytics'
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
      className="relative bg-white dark:bg-[#0B132B] text-[#0A1628] dark:text-slate-100 pt-[4.375rem] overflow-hidden selection:bg-[#0052cb] selection:text-white dark:selection:bg-[#7CD5C7] dark:selection:text-[#0B132B]"
    >
      {/* Top Executive Split Canvas with Subtle Architectural Guide Grid */}
      <div className="relative overflow-hidden border-b border-slate-200/80 dark:border-[#3A506B]/65 stripe-guide-bg">
        {/* Crisp Architectural Backdrop (Zero Blue Spotlight Glow in Dark Mode) */}
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none z-0">
          {heroMedia ? (
            <SafeMediaImage
              media={heroMedia}
              publicMediaBaseUrl={publicMediaBaseUrl}
              fallbackAlt={rawHeadline}
              priority
              className="w-full h-full object-cover object-right opacity-[0.08] dark:opacity-[0.09] dark:grayscale-[40%]"
            />
          ) : null}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(0,82,203,0.09),transparent_55%)] dark:bg-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-white via-white/95 to-[#F8FAFC]/80 dark:from-[#0B132B] dark:via-[#0B132B]/95 dark:to-[#1C2541]/85" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Buyer-Focused Messaging Column */}
            <div className="lg:col-span-7 min-w-0 space-y-6">
              <div className="inline-flex items-center gap-3">
                <span className="h-[2px] w-7 bg-[#0052cb] dark:bg-[#7CD5C7] rounded-full" aria-hidden="true" />
                <span className="font-mono text-[0.6875rem] sm:text-xs font-semibold uppercase tracking-[0.2em] text-[#0052cb] dark:text-slate-300">
                  {eyebrowText}
                </span>
              </div>

              <h1 className="font-bricolage text-4xl sm:text-5xl lg:text-[4rem] xl:text-[4.35rem] font-bold tracking-[-0.035em] text-[#0A1628] dark:text-white leading-[1.03]">
                {lead}{' '}
                {highlight ? (
                  <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#7CD5C7]">
                    {highlight}
                  </span>
                ) : null}
              </h1>

              <p className="text-base sm:text-[1.125rem] text-[#425466] dark:text-slate-300 leading-relaxed max-w-xl xl:max-w-2xl">
                CoVision Infotech designs and builds intelligent software, AI-enabled workflows and cloud platforms that help organisations modernise operations, launch digital products and scale with confidence.
              </p>

              {/* Concise Core Offerings Strip */}
              <div className="pt-1 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs sm:text-[0.8125rem] text-[#0A1628] dark:text-slate-200 font-medium">
                {[
                  'Custom Software & SaaS Products',
                  'Practical AI & Smart Automation',
                  'Secure, Portable Cloud Systems',
                ].map((label) => (
                  <span key={label} className="inline-flex items-center gap-2">
                    <CheckCircle2 className="size-4 2xl:size-5 text-[#0052cb] dark:text-[#7CD5C7]" aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Right Executive "Recently Viewed" Command Card (Vercel-sharp hairline frame) */}
            <div className="lg:col-span-5 min-w-0 flex lg:justify-end">
              <motion.div
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="w-full max-w-[26rem] xl:max-w-[28.5rem] rounded-2xl bg-white dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B]/75 shadow-[0_24px_60px_-15px_rgba(10,22,40,0.12)] dark:shadow-[0_24px_60px_-15px_rgba(4,9,24,0.75)] overflow-hidden"
              >
                <div className="px-5 py-3.5 bg-[#0A1628] dark:bg-[#0B132B] text-white flex items-center justify-between border-b border-white/10 dark:border-[#3A506B]/75">
                  <div className="flex items-center gap-2">
                    <span className="size-2 rounded-full bg-emerald-400 shrink-0" aria-hidden="true" />
                    <History className="size-4 2xl:size-4.5 text-slate-300 dark:text-[#7CD5C7]" aria-hidden="true" />
                    <span className="font-bricolage text-sm font-bold text-white">
                      Recently Viewed
                    </span>
                  </div>
                  {hasUserHistory ? (
                    <button
                      type="button"
                      onClick={handleClearRecent}
                      className="text-xs font-semibold text-[#7CD5C7] hover:text-white cursor-pointer bg-transparent border-0 p-0 transition-colors"
                    >
                      Clear All
                    </button>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-white/10 dark:bg-[#3A506B]/55 border border-white/15 dark:border-[#3A506B] font-mono text-[0.625rem] uppercase tracking-wider text-slate-200">
                      Quick Access
                    </span>
                  )}
                </div>

                <div className="p-3 space-y-2 bg-white dark:bg-[#1C2541]">
                  {recentItems.slice(0, 3).map((item) => {
                    const Icon = getHeroRecentIcon(item.category)
                    return (
                      <SmartLink
                        key={item.path}
                        href={item.path}
                        onClick={() =>
                          trackAnalyticsEvent('recently_viewed_clicked', {
                            category: item.category,
                            page_path: item.path,
                            cta_location: 'hero_recently_viewed',
                          })
                        }
                        className="flex items-center gap-3.5 p-2.5 rounded-xl border border-slate-100 dark:border-[#3A506B]/65 dark:bg-[#0B132B]/45 hover:border-blue-200 dark:hover:border-[#7CD5C7]/70 hover:bg-blue-50/40 dark:hover:bg-[#3A506B]/65 transition-all group"
                      >
                        <div className="size-10 2xl:size-11 rounded-xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200/90 dark:border-[#3A506B] text-[#0052cb] dark:text-[#7CD5C7] group-hover:bg-[#0052cb] dark:group-hover:bg-[#7CD5C7] group-hover:text-white dark:group-hover:text-[#0B132B] group-hover:border-[#0052cb] dark:group-hover:border-[#7CD5C7] flex items-center justify-center shrink-0 transition-colors">
                          <Icon className="size-4.5 2xl:size-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-bricolage text-[0.84375rem] font-bold text-[#0A1628] dark:text-slate-100 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] truncate transition-colors">
                            {item.title}
                          </div>
                          <div className="text-[0.71875rem] text-slate-500 dark:text-slate-300 line-clamp-1 leading-snug mt-0.5">
                            {item.subtitle}
                          </div>
                        </div>
                        <ChevronRight
                          className="size-4 2xl:size-4.5 text-slate-400 dark:text-slate-400 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] group-hover:translate-x-0.5 transition-all shrink-0"
                          aria-hidden="true"
                        />
                      </SmartLink>
                    )
                  })}
                </div>

                <div className="px-5 py-3 border-t border-slate-100 dark:border-[#3A506B]/65 bg-[#F8FAFC] dark:bg-[#0B132B] text-center">
                  <SmartLink
                    href="/services"
                    className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-[#7CD5C7] hover:underline dark:hover:text-slate-100"
                  >
                    <span>View All Capabilities &amp; Pages</span>
                    <HoverArrow />
                  </SmartLink>
                </div>
              </motion.div>
            </div>
          </div>

          {/* Sleek Stripe-Style Buyer Pathways Dock */}
          <div className="mt-9 lg:mt-11 rounded-2xl bg-white/95 dark:bg-[#1C2541]/95 backdrop-blur-md border border-slate-200/90 dark:border-[#3A506B]/75 shadow-xs overflow-hidden">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-px bg-slate-200/80 dark:bg-[#3A506B]/60">
              {AUDIENCE_PATHWAYS.map((item, idx) => {
                const Icon = item.icon
                return (
                  <SmartLink
                    key={item.audience}
                    href={item.href}
                    className={`group bg-white dark:bg-[#1C2541] px-4 py-3.5 sm:px-5 sm:py-4 hover:bg-blue-50/35 dark:hover:bg-[#3A506B]/55 transition-colors flex flex-col justify-between gap-2 ${
                      idx === 4 ? 'sm:col-span-2 lg:col-span-1' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="size-7 2xl:size-9 rounded-lg bg-blue-50 dark:bg-[#0B132B]/70 border border-blue-100 dark:border-[#3A506B] text-[#0052cb] dark:text-[#7CD5C7] flex items-center justify-center shrink-0">
                        <Icon className="size-3.5 2xl:size-4.5" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-300 group-hover:text-[#0A1628] dark:group-hover:text-slate-100 transition-colors leading-tight">
                        {item.audience}
                      </span>
                    </div>
                    <div className="inline-flex items-center justify-between gap-2 font-bricolage text-[0.8125rem] font-bold text-[#0A1628] dark:text-slate-100 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors">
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

      {/* High-Contrast Dark Enterprise Commitments Band */}
      <div className="bg-[#0A1628] dark:bg-[#1C2541] text-white py-9 sm:py-10 border-b border-white/10 dark:border-[#3A506B]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 divide-y sm:divide-y-0 lg:divide-x lg:divide-white/10 dark:lg:divide-[#3A506B]">
            {TRUST_PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon
              return (
                <div
                  key={pillar.title}
                  className={`flex items-start gap-3.5 pt-4 pb-2 sm:py-0 ${idx > 0 ? 'lg:pl-7' : ''}`}
                >
                  <div className="size-10 2xl:size-12 rounded-xl bg-white/[0.07] dark:bg-[#0B132B]/70 border border-white/15 dark:border-[#3A506B] text-[#7CD5C7] flex items-center justify-center shrink-0">
                    <Icon className="size-4.5 2xl:size-5.5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="font-bricolage text-sm font-bold text-white">
                      {pillar.title}
                    </div>
                    <div className="text-xs text-slate-300 dark:text-slate-300 mt-1 leading-snug">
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
