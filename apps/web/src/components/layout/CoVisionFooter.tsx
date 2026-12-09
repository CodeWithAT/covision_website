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
  return rawHref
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
    'Partnering with forward-thinking organizations worldwide to modernize their digital core, apply AI responsibly, and deliver measurable 360° business value.'
  const rawColumns = footer?.columns || []
  const hasIndustriesLink = rawColumns.some((col) =>
    col.links.some((l) => sanitizeLinkUrl(l.href) === '/industries'),
  )
  const columns = hasIndustriesLink
    ? rawColumns
    : rawColumns.map((col, idx) =>
        idx === 1
          ? {
              ...col,
              links: [
                ...col.links.slice(0, 2),
                { label: 'Industries We Serve', href: '/industries' },
                ...col.links.slice(2),
              ],
            }
          : col,
      )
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
      <div className="mx-auto max-w-7xl px-4 md:px-6 pt-20 md:pt-24 pb-10">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Brand Info (5 cols matching original Footer.tsx) */}
          <div className="lg:col-span-5">
            <Link to="/" className="mb-6 inline-flex items-center gap-2.5 group">
              <div className="size-5 rounded-full bg-[#0052cb] transition-transform group-hover:scale-110" />
              <span className="font-bricolage text-2xl font-bold tracking-tight text-ink">
                {siteName}
              </span>
            </Link>

            <p className="mb-8 max-w-sm font-inter-tight text-base md:text-lg leading-relaxed text-neutral-600">
              {brandStatement}
            </p>

            <div className="space-y-3 font-inter-tight">
              {companyInfo?.primaryContactEmail ? (
                <a
                  href={`mailto:${companyInfo.primaryContactEmail}`}
                  className="flex w-fit items-center gap-3 text-neutral-600 transition-colors hover:text-ink"
                >
                  <Mail className="size-4 text-[#0052cb]" aria-hidden="true" />
                  <span className="text-sm font-medium">{companyInfo.primaryContactEmail}</span>
                </a>
              ) : null}

              {verifiedPhones.map((phone, idx) => (
                <div
                  key={`${phone.label}-${idx}`}
                  className="flex items-center gap-3 text-neutral-600 text-sm"
                >
                  <Phone className="size-4 text-[#0052cb]" aria-hidden="true" />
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
                        className="rounded-full border border-ink-line bg-white px-3.5 py-1 text-xs font-medium text-neutral-700 hover:border-[#0052cb] hover:text-[#0052cb] transition-colors"
                      >
                        {profile.platform}
                      </a>
                    )
                  })}
                </div>
              ) : null}
            </div>
          </div>

          {/* 3 Link Columns (matching original 12-col offset) */}
          <div className="lg:col-span-6 lg:col-start-7 grid grid-cols-1 sm:grid-cols-3 gap-10">
            {columns.map((column, colIdx) => (
              <div key={`${column.heading}-${colIdx}`}>
                <h2 className="mb-6 font-inter-tight text-xs uppercase tracking-[0.2em] text-neutral-400">
                  {column.heading}
                </h2>
                <ul className="grid grid-cols-1 gap-3 font-inter-tight text-sm md:text-[15px]">
                  {column.links.map((linkItem, linkIdx) => {
                    const normalizedHref = normalizeFooterHref(linkItem.href, linkItem.label)
                    const safeHref = sanitizeLinkUrl(normalizedHref)
                    if (!safeHref) return null
                    return (
                      <li key={`${safeHref}-${linkIdx}`}>
                        <SmartLink
                          href={safeHref}
                          className="inline-block text-neutral-600 transition-all duration-300 ease-premium hover:translate-x-1 hover:text-ink"
                        >
                          {sanitizePublicClaimText(cleanPublicFooterLabel(linkItem.label))}
                        </SmartLink>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Contact routes (Roadmap Section 6: project enquiry, product demo, partnership and support routes) */}
        <nav
          aria-label="Contact routes"
          className="mt-12 pt-8 border-t border-dashed border-slate-300/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          {[
            { label: 'Discuss a project', href: '/contact?intent=project' },
            { label: 'Request a demo', href: '/contact?intent=demo' },
            { label: 'Partner with us', href: '/contact?intent=partner' },
            { label: 'Get support', href: '/contact?intent=support' },
          ].map((route) => (
            <SmartLink
              key={route.href}
              href={route.href}
              className="inline-flex items-center justify-between gap-2 min-h-[44px] rounded-xl border border-ink-line bg-white px-4 py-2.5 text-sm font-semibold text-[#0A1628] hover:border-[#0052cb] hover:text-[#0052cb] transition-colors"
            >
              <span>{route.label}</span>
              <span aria-hidden="true">&rarr;</span>
            </SmartLink>
          ))}
        </nav>
      </div>

      {/* Signature Giant Brand Watermark matching Live site */}
      <div className="relative overflow-hidden py-8 sm:py-12 px-4 border-t border-dashed border-slate-200/80">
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
            className="whitespace-nowrap bg-gradient-to-b from-ink/30 via-ink/12 to-transparent bg-clip-text font-bricolage text-[clamp(2.5rem,9.2vw,8.75rem)] font-black leading-[0.88] tracking-[-0.03em] text-transparent"
          >
            {siteName}
          </p>
          <div className="text-[clamp(0.65rem,1.2vw,0.9rem)] font-mono tracking-[0.16em] sm:tracking-[0.26em] uppercase text-neutral-400 mt-1 sm:mt-2 mb-4">
            {tagline}
          </div>
        </motion.div>
      </div>

      {/* Sub-Footer Copyright & Legal Row (Clears cookie banner or mobile quick-contact bar) */}
      <div
        className={`border-t border-ink/10 bg-white/40 transition-all ${
          cookieBarVisible ? 'pb-40 sm:pb-32 lg:pb-24' : 'pb-20 lg:pb-0'
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 md:px-6 py-6">
          <div className="flex flex-col items-start justify-between gap-4 font-inter-tight lg:flex-row lg:items-center">
            {(() => {
              const legalEntity = companyInfo?.legalEntityName?.trim() || 'CoVision Infotech Private Limited'
              const copyrightText = footer?.copyrightNotice || `© 2026 ${legalEntity}. All rights reserved.`
              const includesLegal = copyrightText.toLowerCase().includes(legalEntity.toLowerCase())
              return (
                <div className="space-y-1 text-xs sm:text-sm text-neutral-500">
                  <p>{copyrightText}</p>
                  <p className="text-xs text-neutral-500">
                    {!includesLegal ? (
                      <>
                        Legal Entity: <span className="font-medium text-neutral-700">{legalEntity}</span> ·{' '}
                      </>
                    ) : null}
                    Operating Hours: Mon–Fri, 09:00–18:00 IST (UTC+5:30)
                  </p>
                </div>
              )
            })()}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <SmartLink
                href="/industries"
                className="text-neutral-500 transition-colors duration-300 hover:text-ink"
              >
                Industries
              </SmartLink>
              <SmartLink
                href="/careers"
                className="text-neutral-500 transition-colors duration-300 hover:text-ink"
              >
                Careers
              </SmartLink>
              <SmartLink
                href="/insights"
                className="text-neutral-500 transition-colors duration-300 hover:text-ink"
              >
                Insights &amp; Briefings
              </SmartLink>
              <SmartLink
                href="/security"
                className="text-neutral-500 transition-colors duration-300 hover:text-ink font-medium"
              >
                Security &amp; Trust
              </SmartLink>
              <button
                type="button"
                onClick={openCookiePreferences}
                className="text-neutral-500 transition-colors duration-300 hover:text-ink cursor-pointer bg-transparent border-0 p-0 text-sm"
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
                    className="text-neutral-500 transition-colors duration-300 hover:text-ink"
                  >
                    {sanitizePublicClaimText(legalItem.label)}
                  </SmartLink>
                ))
              })()}
              <button
                type="button"
                onClick={handleBackToTop}
                className="text-[#0052cb] hover:underline font-bold cursor-pointer bg-transparent border-0 p-0 text-sm"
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
