import React, { useEffect, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { motion, useScroll, useTransform } from 'framer-motion'
import { Mail, Phone } from 'lucide-react'
import type {
  CompanyInformationGlobalDto,
  FooterGlobalDto,
  WebsiteSettingsGlobalDto,
} from '@covision/shared'
import {
  COOKIE_BANNER_VISIBILITY_EVENT,
  openCookiePreferences,
} from '../../lib/cookie-consent'
import { sanitizePublicClaimText } from '../../lib/credibility-governance'
import { LEGAL_POLICY_LINKS } from '../../lib/legal-policies'
import { getLenisInstance } from '../../lib/lenis'
import { sanitizeLinkUrl } from '../../lib/security'
import { SmartLink } from '../ui/SmartLink'
import { ThemeToggleButton } from '../ui/ThemeToggleButton'

interface CoVisionFooterProps {
  footer: FooterGlobalDto | null
  companyInfo: CompanyInformationGlobalDto | null
  websiteSettings: WebsiteSettingsGlobalDto | null
}

function cleanPublicFooterLabel(raw: string): string {
  const cleaned = raw
    .replace(/\s*\(Draft\)/gi, '')
    .replace(/\s*\(Needs Owner Confirmation\)/gi, '')
    .trim()
  const lower = cleaned.toLowerCase()
  if (lower.includes('executive team')) return 'Ownership & Governance'
  if (lower.includes('enterprise terms') || lower.includes('terms-and-sla')) return 'Terms of Use'
  if (lower === 'privacy & data security') return 'Privacy Policy'
  return cleaned
}

function normalizeFooterHref(rawHref: string, rawLabel: string): string {
  const lowerHref = rawHref.toLowerCase()
  const lowerLabel = rawLabel.toLowerCase()
  if (lowerHref.includes('terms-and-sla') || lowerLabel.includes('enterprise terms')) {
    return '/legal/terms-of-use'
  }
  if (lowerLabel.includes('executive team')) {
    return '/about#ownership'
  }
  if (lowerLabel.includes('global edge') || lowerLabel.includes('edge network')) {
    return '/services/cloud-infrastructure'
  }
  if (lowerLabel.includes('why choose')) {
    return '/#why-choose-us'
  }
  if (lowerLabel.includes('case stud')) {
    return '/case-studies'
  }
  return rawHref
}

function normalizeFooterColumnLabel(rawLabel: string): string {
  const cleaned = cleanPublicFooterLabel(rawLabel)
  if (/global\s+edge\s+network/i.test(cleaned)) return 'Cloud & Edge Infrastructure'
  return sanitizePublicClaimText(cleaned)
}

export const CoVisionFooter: React.FC<CoVisionFooterProps> = ({
  footer,
  companyInfo,
  websiteSettings,
}) => {
  const footerRef = useRef<HTMLElement>(null)
  const [cookieBarVisible, setCookieBarVisible] = useState(false)

  useEffect(() => {
    const syncCookieBar = () => {
      setCookieBarVisible(document.body.dataset.cookieBarVisible === 'true')
    }
    const raf = window.requestAnimationFrame(syncCookieBar)
    window.addEventListener(COOKIE_BANNER_VISIBILITY_EVENT, syncCookieBar)
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener(COOKIE_BANNER_VISIBILITY_EVENT, syncCookieBar)
    }
  }, [])
  const { scrollYProgress } = useScroll({
    target: footerRef,
    offset: ['start end', 'end end'],
  })

  const watermarkScale = useTransform(scrollYProgress, [0, 1], [0.92, 1.03])
  const watermarkOpacity = useTransform(scrollYProgress, [0, 0.7, 1], [0.45, 0.75, 0.95])
  const watermarkY = useTransform(scrollYProgress, [0, 1], [24, 0])

  const siteName = websiteSettings?.siteName || 'CoVision Infotech'
  const tagline =
    websiteSettings?.siteTagline || 'Living Technology • Enterprise Digital Engineering'
  const brandStatement =
    footer?.brandStatement ||
    'Partnering with forward-thinking organisations to modernise their digital core, apply AI responsibly and deliver measurable business outcomes.'
  const rawColumns = footer?.columns || []
  const columns = [
    rawColumns[0] || {
      heading: 'Services',
      links: [
        { label: 'Software Engineering', href: '/services/software-engineering' },
        { label: 'App Development', href: '/services/app-development' },
        { label: 'Cloud & Infrastructure', href: '/services/cloud-infrastructure' },
        { label: 'AI & Automation Practice', href: '/ai' },
        { label: 'Data Analytics & BI', href: '/services/data-analytics' },
        { label: 'UX/UI & CoVision Lattice™', href: '/services/ux-ui-design' },
      ],
    },
    {
      heading: 'Ecosystem & Work',
      links: [
        { label: 'Case Studies', href: '/case-studies' },
        { label: 'Client Impact', href: '/clients' },
        { label: 'Living Technology', href: '/living-tech' },
        { label: 'Industries We Serve', href: '/industries' },
        { label: 'Product Comparison', href: '/saas#compare' },
        { label: 'Why CoVision', href: '/#why-choose-us' },
        { label: 'Ownership & Governance', href: '/about#ownership' },
      ],
    },
    {
      heading: 'Explore',
      links: [
        { label: 'Home', href: '/' },
        { label: 'All Services', href: '/services' },
        { label: 'SaaS Platforms', href: '/saas' },
        { label: 'Insights & Guides', href: '/insights' },
        { label: 'Partnerships', href: '/partners' },
        { label: 'About Us', href: '/about' },
        { label: 'FAQs', href: '/about#faq' },
        { label: 'Contact & Consultation', href: '/contact' },
      ],
    },
  ]
  const verifiedPhones = (companyInfo?.phones || []).filter(
    (p) => p.verificationStatus === 'VERIFIED',
  )
  const verifiedSocials = (companyInfo?.socialProfiles || []).filter(
    (s) => s.verificationStatus === 'VERIFIED' && sanitizeLinkUrl(s.url),
  )

  const handleBackToTop = () => {
    if (typeof window !== 'undefined') {
      const lenis = getLenisInstance()
      if (lenis) {
        lenis.scrollTo(0)
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    }
  }

  return (
    <footer
      ref={footerRef}
      className="relative overflow-hidden border-t border-ink-line bg-paper-deep text-ink"
    >
      <div className="mx-auto max-w-7xl px-4 md:px-6 pt-10 md:pt-12 pb-6">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Brand Info (5 cols matching original Footer.tsx) */}
          <div className="lg:col-span-5">
            <Link to="/" className="mb-3 inline-flex items-center gap-2.5 group">
              <div className="size-5 rounded-full bg-[#0052cb] dark:bg-[#7CD5C7] transition-transform group-hover:scale-110" />
              <span className="font-bricolage text-2xl font-bold tracking-tight text-ink">
                {siteName}
              </span>
            </Link>

            <p className="mb-5 max-w-sm font-inter-tight text-sm md:text-base leading-relaxed text-neutral-600 dark:text-slate-300">
              {brandStatement}
            </p>

            <div className="space-y-3 font-inter-tight">
              {companyInfo?.primaryContactEmail ? (
                <a
                  href={`mailto:${companyInfo.primaryContactEmail}`}
                  className="flex w-fit items-center gap-3 text-neutral-600 dark:text-slate-300 transition-colors hover:text-ink"
                >
                  <Mail className="size-4 text-[#0052cb] dark:text-slate-200" aria-hidden="true" />
                  <span className="text-sm font-medium">{companyInfo.primaryContactEmail}</span>
                </a>
              ) : null}

              {verifiedPhones.map((phone, idx) => (
                <div
                  key={`${phone.label}-${idx}`}
                  className="flex items-center gap-3 text-neutral-600 dark:text-slate-300 text-sm"
                >
                  <Phone className="size-4 text-[#0052cb] dark:text-slate-200" aria-hidden="true" />
                  <span>{phone.phoneNumber}</span>
                </div>
              ))}

              {verifiedSocials.length > 0 ? (
                <div className="flex flex-wrap gap-2.5 pt-2">
                  {verifiedSocials.map((profile, idx) => {
                    const safeUrl = sanitizeLinkUrl(profile.url)
                    if (!safeUrl) return null
                    return (
                      <a
                        key={`${profile.platform}-${idx}`}
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full border border-ink-line bg-white dark:bg-[#1C2541] px-3.5 py-1 text-xs font-medium text-neutral-700 dark:text-slate-200 hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors"
                      >
                        {profile.platform}
                      </a>
                    )
                  })}
                </div>
              ) : null}
            </div>
          </div>

          {/* 3 Non-Overlapping Link Columns (compact spacing) */}
          <div className="lg:col-span-7 lg:col-start-6 grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
            {columns.map((column, colIdx) => (
              <div key={`${column.heading}-${colIdx}`}>
                <h2 className="mb-3 font-inter-tight text-xs font-bold uppercase tracking-[0.18em] text-neutral-500 dark:text-slate-300">
                  {column.heading}
                </h2>
                <ul className="grid grid-cols-1 gap-2 font-inter-tight text-sm">
                  {column.links.map((linkItem, linkIdx) => {
                    const normalizedHref = normalizeFooterHref(linkItem.href, linkItem.label)
                    const safeHref = sanitizeLinkUrl(normalizedHref)
                    if (!safeHref) return null
                    return (
                      <li key={`${safeHref}-${linkIdx}`}>
                        <SmartLink
                          href={safeHref}
                          className="inline-block text-neutral-600 dark:text-slate-300 transition-colors duration-200 hover:text-[#0052cb] dark:hover:text-[#7CD5C7]"
                        >
                          {normalizeFooterColumnLabel(linkItem.label)}
                        </SmartLink>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Direct Enquiry Routes with concise sub-details & compact spacing */}
        <nav
          aria-label="Contact routes"
          className="mt-7 pt-5 border-t border-dashed border-slate-300/80 dark:border-[#3A506B]/85 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"
        >
          {[
            { label: 'Discuss a project', detail: 'Custom software, AI & cloud scope', href: '/contact?intent=project' },
            { label: 'Request a demo', detail: 'Walkthrough of our SaaS platforms', href: '/contact?intent=demo' },
            { label: 'Partner with us', detail: 'Co-delivery & channel alliances', href: '/contact?intent=partner' },
            { label: 'Get support', detail: 'Existing client support desk', href: '/contact?intent=support' },
          ].map((route) => (
            <SmartLink
              key={route.href}
              href={route.href}
              className="group flex items-center justify-between gap-2 rounded-xl border border-ink-line bg-white dark:bg-[#0B132B] px-3.5 py-2 hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 hover:bg-blue-50/40 dark:hover:bg-[#1C2541] transition-colors"
            >
              <div className="min-w-0">
                <div className="text-[0.8125rem] font-semibold text-[#0A1628] dark:text-slate-100 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7]">
                  {route.label}
                </div>
                <div className="text-[0.6875rem] text-slate-500 dark:text-slate-300 truncate">{route.detail}</div>
              </div>
              <span className="text-sm text-slate-400 dark:text-slate-300 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] shrink-0" aria-hidden="true">
                &rarr;
              </span>
            </SmartLink>
          ))}
        </nav>
      </div>

      {/* Subtle Architectural Brand Strip */}
      <div className="relative overflow-hidden py-3 sm:py-4 px-4 border-t border-dashed border-slate-200/80 dark:border-[#3A506B]/65">
        <motion.div
          style={{
            scale: watermarkScale,
            opacity: watermarkOpacity,
            y: watermarkY,
          }}
          className="flex flex-col items-center justify-center text-center select-none"
        >
          <p
            aria-hidden="true"
            className="whitespace-nowrap font-bricolage text-[clamp(1.5rem,4.4vw,3.6rem)] font-black leading-[0.95] tracking-[-0.03em] text-ink/[0.06] dark:text-white/[0.06]"
          >
            {siteName}
          </p>
          <div className="text-[0.6875rem] sm:text-xs font-mono tracking-[0.16em] sm:tracking-[0.22em] uppercase text-neutral-500 dark:text-slate-300 mt-1">
            {tagline}
          </div>
        </motion.div>
      </div>

      {/* Sub-Footer Copyright & Legal Row (Clears cookie banner or mobile quick-contact bar) */}
      <div
        className={`border-t border-ink/10 dark:border-[#3A506B]/65 bg-white/40 dark:bg-[#0B132B]/70 transition-all ${
          cookieBarVisible ? 'pb-36 sm:pb-28 lg:pb-20' : 'pb-16 lg:pb-0'
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 md:px-6 py-4">
          <div className="flex flex-col items-start justify-between gap-4 font-inter-tight lg:flex-row lg:items-center">
            {(() => {
              const legalEntity = companyInfo?.legalEntityName?.trim() || 'CoVision Infotech Private Limited'
              const copyrightText = footer?.copyrightNotice || `© 2026 ${legalEntity}. All rights reserved.`
              const includesLegal = copyrightText.toLowerCase().includes(legalEntity.toLowerCase())
              return (
                <div className="space-y-1 text-xs sm:text-sm text-neutral-500 dark:text-slate-300">
                  <p>{copyrightText}</p>
                  <p className="text-xs text-neutral-500 dark:text-slate-300">
                    {!includesLegal ? (
                      <>
                        Legal Entity: <span className="font-medium text-neutral-700 dark:text-slate-200">{legalEntity}</span> ·{' '}
                      </>
                    ) : null}
                    Operating Hours: Mon–Fri, 09:00–18:00 IST (UTC+5:30)
                  </p>
                </div>
              )
            })()}
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[0.8125rem]">
              <ThemeToggleButton variant="pill" />
              <SmartLink
                href="/industries"
                className="text-neutral-500 dark:text-slate-300 transition-colors duration-300 hover:text-ink"
              >
                Industries
              </SmartLink>
              <SmartLink
                href="/careers"
                className="text-neutral-500 dark:text-slate-300 transition-colors duration-300 hover:text-ink"
              >
                Careers
              </SmartLink>
              <SmartLink
                href="/insights"
                className="text-neutral-500 dark:text-slate-300 transition-colors duration-300 hover:text-ink"
              >
                Insights &amp; Briefings
              </SmartLink>
              <SmartLink
                href="/security"
                className="text-neutral-500 dark:text-slate-300 transition-colors duration-300 hover:text-ink font-medium"
              >
                Security &amp; Trust
              </SmartLink>
              <button
                type="button"
                onClick={openCookiePreferences}
                className="text-neutral-500 dark:text-slate-300 transition-colors duration-300 hover:text-ink cursor-pointer bg-transparent border-0 p-0 text-sm"
              >
                Cookie Settings
              </button>
              {(() => {
                const seenHrefs = new Set<string>(['/security'])
                const canonicalPolicies = LEGAL_POLICY_LINKS.map((item) => ({
                  href: item.href,
                  label: item.slug === 'accessibility-statement' ? 'Accessibility' : item.label,
                }))
                const cmsNormalized = (footer?.legalLinks || []).flatMap((legalItem) => {
                  const normalized = normalizeFooterHref(legalItem.href, legalItem.label)
                  const safeHref = sanitizeLinkUrl(normalized)
                  if (!safeHref) return []
                  return [
                    {
                      href: safeHref,
                      label: cleanPublicFooterLabel(legalItem.label),
                    },
                  ]
                })
                const combined = [...canonicalPolicies, ...cmsNormalized].filter((item) => {
                  const key = item.href.toLowerCase()
                  if (seenHrefs.has(key)) return false
                  seenHrefs.add(key)
                  return true
                })
                return combined.map((legalItem, idx) => (
                  <SmartLink
                    key={`${legalItem.href}-${idx}`}
                    href={legalItem.href}
                    className="text-neutral-500 dark:text-slate-300 transition-colors duration-300 hover:text-ink"
                  >
                    {sanitizePublicClaimText(legalItem.label)}
                  </SmartLink>
                ))
              })()}
              <button
                type="button"
                onClick={handleBackToTop}
                className="text-[#0052cb] dark:text-slate-200 hover:underline font-bold cursor-pointer bg-transparent border-0 p-0 text-sm"
              >
                Back to Top ↑
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
