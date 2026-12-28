import React, { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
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
  if (lowerLabel.includes('global edge') || lowerLabel.includes('edge network')) {
    return '/services/cloud-infrastructure'
  }
  if (lowerLabel.includes('why choose')) {
    return '/living-tech'
  }
  if (lowerLabel.includes('case stud')) {
    return '/case-studies'
  }
  return rawHref
}

export const CoVisionFooter: React.FC<CoVisionFooterProps> = ({
  footer,
  companyInfo,
  websiteSettings,
}) => {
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

  const siteName = websiteSettings?.siteName || 'CoVision Infotech'
  const brandStatement =
    footer?.brandStatement ||
    'Designing and building intelligent software, practical AI workflows, and cloud platforms for modern organisations.'

  const columns = [
    {
      heading: 'Services',
      links: [
        { label: 'Software Engineering', href: '/services/software-engineering' },
        { label: 'Application Development', href: '/services/app-development' },
        { label: 'Cloud & Infrastructure', href: '/services/cloud-infrastructure' },
        { label: 'AI & Automation', href: '/ai' },
        { label: 'Data & Analytics', href: '/services/data-analytics' },
        { label: 'Product Design & UX/UI', href: '/services/ux-ui-design' },
      ],
    },
    {
      heading: 'Platforms & Work',
      links: [
        { label: 'SaaS Platforms', href: '/saas' },
        { label: 'Product Comparison', href: '/saas#compare' },
        { label: 'Industries', href: '/industries' },
        { label: 'Case Studies', href: '/case-studies' },
        { label: 'Living Technology', href: '/living-tech' },
        { label: 'Insights & Guides', href: '/insights' },
      ],
    },
    {
      heading: 'Company',
      links: [
        { label: 'About Us', href: '/about' },
        { label: 'Ownership & Governance', href: '/about#ownership' },
        { label: 'Partnerships', href: '/partners' },
        { label: 'Security & Trust', href: '/security' },
        { label: 'Careers', href: '/careers' },
        { label: 'Contact Us', href: '/contact' },
      ],
    },
  ]

  const verifiedPhones = (companyInfo?.phones || []).filter(
    (p) => p.verificationStatus === 'VERIFIED',
  )
  const verifiedSocials = (companyInfo?.socialProfiles || []).filter(
    (s) => s.verificationStatus === 'VERIFIED' && sanitizeLinkUrl(s.url),
  )

  const legalEntity = companyInfo?.legalEntityName?.trim() || 'CoVision Infotech Private Limited'
  const copyrightText = footer?.copyrightNotice || `© 2026 ${legalEntity}. All rights reserved.`

  const seenLegalHrefs = new Set<string>(['/security'])
  const canonicalPolicies = LEGAL_POLICY_LINKS.map((item) => ({
    href: item.href,
    label: item.slug === 'accessibility-statement' ? 'Accessibility' : item.label,
  }))
  const cmsNormalized = (footer?.legalLinks || []).flatMap((legalItem) => {
    const normalized = normalizeFooterHref(legalItem.href, legalItem.label)
    const safeHref = sanitizeLinkUrl(normalized)
    if (!safeHref) return []
    return [{ href: safeHref, label: cleanPublicFooterLabel(legalItem.label) }]
  })
  const legalItems = [...canonicalPolicies, ...cmsNormalized].filter((item) => {
    const key = item.href.toLowerCase()
    if (seenLegalHrefs.has(key)) return false
    seenLegalHrefs.add(key)
    return true
  })

  return (
    <footer className="border-t border-slate-200/80 dark:border-[#3A506B]/65 bg-white dark:bg-[#0B132B] text-ink font-inter-tight">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5 group">
              <span className="font-bricolage text-xl font-bold tracking-tight text-[#0A1628] dark:text-white">
                {siteName}
              </span>
            </Link>

            <p className="max-w-sm text-sm leading-relaxed text-[#425466] dark:text-slate-300">
              {brandStatement}
            </p>

            <div className="space-y-2 pt-1 text-sm text-[#425466] dark:text-slate-300">
              {companyInfo?.primaryContactEmail ? (
                <a
                  href={`mailto:${companyInfo.primaryContactEmail}`}
                  className="flex w-fit items-center gap-2.5 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors"
                >
                  <Mail className="size-4 text-[#0052cb] dark:text-[#7CD5C7]" aria-hidden="true" />
                  <span>{companyInfo.primaryContactEmail}</span>
                </a>
              ) : null}

              {verifiedPhones.map((phone, idx) => (
                <div key={`${phone.label}-${idx}`} className="flex items-center gap-2.5">
                  <Phone className="size-4 text-[#0052cb] dark:text-[#7CD5C7]" aria-hidden="true" />
                  <span>{phone.phoneNumber}</span>
                </div>
              ))}

              {verifiedSocials.length > 0 ? (
                <div className="flex flex-wrap gap-3 pt-2">
                  {verifiedSocials.map((profile, idx) => {
                    const safeUrl = sanitizeLinkUrl(profile.url)
                    if (!safeUrl) return null
                    return (
                      <a
                        key={`${profile.platform}-${idx}`}
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors"
                      >
                        {profile.platform}
                      </a>
                    )
                  })}
                </div>
              ) : null}
            </div>
          </div>

          {/* Right 3 Clean Link Columns */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-8">
            {columns.map((column) => (
              <div key={column.heading}>
                <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                  {column.heading}
                </h2>
                <ul className="space-y-2.5 text-sm">
                  {column.links.map((linkItem) => (
                    <li key={linkItem.href}>
                      <SmartLink
                        href={linkItem.href}
                        className="text-[#425466] dark:text-slate-300 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors"
                      >
                        {linkItem.label}
                      </SmartLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Clean Bottom Legal Row */}
      <div
        className={`border-t border-slate-200/80 dark:border-[#3A506B]/65 transition-all ${
          cookieBarVisible ? 'pb-36 sm:pb-28 lg:pb-20' : 'pb-16 lg:pb-0'
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between text-xs text-slate-500 dark:text-slate-400">
          <p>{copyrightText}</p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {legalItems.map((legalItem, idx) => (
              <SmartLink
                key={`${legalItem.href}-${idx}`}
                href={legalItem.href}
                className="hover:text-[#0A1628] dark:hover:text-white transition-colors"
              >
                {sanitizePublicClaimText(legalItem.label)}
              </SmartLink>
            ))}
            <button
              type="button"
              onClick={openCookiePreferences}
              className="hover:text-[#0A1628] dark:hover:text-white transition-colors cursor-pointer bg-transparent border-0 p-0 text-xs"
            >
              Cookie Settings
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}
