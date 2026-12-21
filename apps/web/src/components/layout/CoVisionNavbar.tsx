import React, { useEffect, useRef, useState } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ChevronDown,
  ChevronRight,
  Cpu,
  Layers,
  Menu,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import type {
  NavigationGlobalDto,
  SaaSProductDto,
  WebsiteSettingsGlobalDto,
} from '@covision/shared'
import { getProductMaturity } from '../../lib/credibility-governance'
import { sanitizeLinkUrl } from '../../lib/security'
import { GlobalSearchModal } from './GlobalSearchModal'
import { HoverArrow } from '../ui/HoverArrow'
import { SmartLink } from '../ui/SmartLink'
import { ThemeToggleButton } from '../ui/ThemeToggleButton'

interface CoVisionNavbarProps {
  navigation: NavigationGlobalDto | null
  websiteSettings: WebsiteSettingsGlobalDto | null
  saasProducts?: SaaSProductDto[]
}

const FALLBACK_SERVICES = [
  { label: 'Software Engineering', href: '/services/software-engineering', desc: 'Core business systems, ERP & APIs' },
  { label: 'Application Development', href: '/services/app-development', desc: 'iOS, Android, cross-platform & web apps' },
  { label: 'Data & Analytics', href: '/services/data-analytics', desc: 'Pipelines, warehouses, BI & telemetry' },
  { label: 'Cloud & Infrastructure', href: '/services/cloud-infrastructure', desc: 'Portable cloud architecture & DevOps' },
  { label: 'AI & ML Integration', href: '/services/ai-ml-integration', desc: 'Workflow agents & private RAG' },
  { label: 'Product Design & UX/UI', href: '/services/ux-ui-design', desc: 'Design systems & UX research' },
]

const SERVICE_META_BY_HREF = new Map(FALLBACK_SERVICES.map((s) => [s.href, s]))

function normalizeNavServiceItem(rawLabel: string, rawHref: string, rawSummary?: string | null) {
  const safeHref = sanitizeLinkUrl(rawHref) || '/services'
  const canonical = SERVICE_META_BY_HREF.get(safeHref)
  const strippedLabel = rawLabel.replace(/^\d+\.\s*/, '').trim()
  const cleanSummary = rawSummary && !/monolith|cognitive science/i.test(rawSummary) ? rawSummary.trim() : ''
  return {
    label: canonical?.label || strippedLabel,
    href: safeHref,
    desc: canonical?.desc || cleanSummary || 'Enterprise engineering capability & delivery',
  }
}

const OUR_WORK_LINKS = [
  { label: 'Case Studies', href: '/case-studies', desc: 'Selected projects & measurable outcomes' },
  { label: 'Client Impact', href: '/clients', desc: 'Sector coverage & delivery proof' },
  { label: 'Living Technology', href: '/living-tech', desc: 'Our delivery philosophy & engineering model' },
]

const RESOURCES_LINKS = [
  { label: 'Insights Hub', href: '/insights', desc: 'All engineering briefings & updates' },
  { label: 'Technical Articles', href: '/blog', desc: 'Architecture notes & implementation lessons' },
  { label: 'Guides & Playbooks', href: '/resources', desc: 'Checklists, whitepapers & reference specs' },
  { label: 'Video Briefings', href: '/videos', desc: 'Walkthroughs & product sessions' },
  { label: 'FAQs', href: '/about#faq', desc: 'Common pre-sales & delivery questions' },
]

const COMPANY_LINKS = [
  { label: 'About CoVision', href: '/about', desc: 'Vision, governance & company facts' },
  { label: 'Security & Trust', href: '/security', desc: 'Data handling, responsible disclosure & privacy' },
  { label: 'Careers', href: '/careers', desc: 'Open roles across our engineering teams' },
  { label: 'Partner With Us', href: '/contact?intent=partner', desc: 'Co-delivery & ecosystem partnerships' },
  { label: 'Contact', href: '/contact', desc: 'Project enquiry, demo & support routes' },
]

function splitBrandName(rawName: string): { prefix: string; suffix: string } {
  const trimmed = rawName.trim()
  if (trimmed === 'CoVision Infotech') {
    return { prefix: 'CoVision', suffix: 'Infotech' }
  }
  const parts = trimmed.split(/\s+/)
  if (parts.length > 1) {
    return { prefix: parts.slice(0, -1).join(' '), suffix: parts[parts.length - 1] }
  }
  return { prefix: trimmed, suffix: '' }
}

export const CoVisionNavbar: React.FC<CoVisionNavbarProps> = ({
  navigation,
  websiteSettings,
  saasProducts = [],
}) => {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const [scrolled, setScrolled] = useState(false)
  const [openMenu, setOpenMenu] = useState<{ key: string; path: string } | null>(null)
  const [mobileOpenPath, setMobileOpenPath] = useState<string | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const navRef = useRef<HTMLElement>(null)

  const activeDropdown = openMenu && openMenu.path === pathname ? openMenu.key : null
  const mobileOpen = mobileOpenPath === pathname

  const setDropdown = (key: string | null) => {
    setOpenMenu(key ? { key, path: pathname } : null)
  }

  const openSearch = () => {
    setOpenMenu(null)
    setMobileOpenPath(null)
    setSearchOpen(true)
  }

  const toggleMobileOpen = () => {
    setMobileOpenPath((prev) => (prev === pathname ? null : pathname))
  }

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 16)
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase()
        if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
          e.preventDefault()
          setOpenMenu(null)
          setMobileOpenPath(null)
          setSearchOpen((prev) => !prev)
        }
        return
      }
      if (e.key === 'Escape') {
        setOpenMenu(null)
        setMobileOpenPath(null)
      }
    }
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const { prefix, suffix } = splitBrandName(websiteSettings?.siteName || 'CoVision Infotech')
  const cmsServicesNav = (navigation?.primaryItems || []).find(
    (item) =>
      sanitizeLinkUrl(item.href) === '/services' &&
      Array.isArray(item.children) &&
      item.children.length > 0,
  )

  const serviceLinks =
    cmsServicesNav?.children && cmsServicesNav.children.length > 0
      ? cmsServicesNav.children.map((child) => {
          const summaryVal =
            'summary' in child && typeof (child as { summary?: unknown }).summary === 'string'
              ? ((child as { summary?: string }).summary ?? '')
              : ''
          return normalizeNavServiceItem(child.label, child.href, summaryVal)
        })
      : FALLBACK_SERVICES

  const closeMenuOnBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    const nextTarget = e.relatedTarget as Node | null
    if (!nextTarget || !e.currentTarget.contains(nextTarget)) {
      setDropdown(null)
    }
  }

  const ctaHref = sanitizeLinkUrl(navigation?.headerCtaHref) || '/contact'

  const isServicesActive =
    pathname === '/services' || pathname.startsWith('/services/') || pathname === '/ai'
  const isProductsActive = pathname === '/saas' || pathname.startsWith('/saas/')
  const isIndustriesActive = pathname === '/industries'
  const isWorkActive =
    pathname === '/case-studies' ||
    pathname.startsWith('/case-studies/') ||
    pathname === '/clients' ||
    pathname === '/living-tech'
  const isResourcesActive =
    pathname === '/insights' ||
    pathname === '/blog' ||
    pathname.startsWith('/blog/') ||
    pathname === '/videos' ||
    pathname.startsWith('/videos/') ||
    pathname === '/resources' ||
    pathname.startsWith('/resources/') ||
    pathname.startsWith('/authors/') ||
    pathname.startsWith('/categories/')
  const isCompanyActive =
    pathname === '/about' ||
    pathname === '/security' ||
    pathname === '/careers' ||
    pathname === '/contact' ||
    pathname.startsWith('/legal/')

  return (
    <header
      ref={navRef}
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 font-inter-tight ${
        scrolled
          ? 'bg-white/95 dark:bg-[#0B132B]/95 backdrop-blur-xl border-b border-slate-200/90 dark:border-[#3A506B]/65 shadow-[0_6px_28px_-12px_rgba(10,22,40,0.12)]'
          : 'bg-white/90 dark:bg-[#0B132B]/90 backdrop-blur-md border-b border-slate-200/60 dark:border-[#3A506B]/65'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-[4.375rem] items-center justify-between gap-2 sm:gap-4">
          {/* Brand Mark */}
          <Link
            to="/"
            aria-label={`${prefix}${suffix ? ` ${suffix}` : ''} — Home`}
            className="flex items-center gap-2 sm:gap-2.5 group min-w-0 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cb] dark:focus-visible:ring-[#7CD5C7] rounded-lg"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 36 24"
              className="h-5 w-8 sm:h-6 sm:w-9 2xl:h-7 2xl:w-[2.625rem] text-[#0052cb] dark:text-[#7CD5C7] transition-transform duration-300 group-hover:scale-105 shrink-0"
              fill="none"
            >
              <path
                d="M11 4C6.58 4 3 7.58 3 12C3 16.42 6.58 20 11 20C14.12 20 16.82 18.21 18.14 15.6L15.86 12C14.88 14.35 13.08 16 11 16C8.79 16 7 14.21 7 12C7 9.79 8.79 8 11 8C13.38 8 15.05 9.86 16.56 12.22C18.35 15.02 20.66 20 25 20C29.42 20 33 16.42 33 12C33 7.58 29.42 4 25 4C21.88 4 19.18 5.79 17.86 8.4L20.14 12C21.12 9.65 22.92 8 25 8C27.21 8 29 9.79 29 12C29 14.21 27.21 16 25 16C22.62 16 20.95 14.14 19.44 11.78C17.65 8.98 15.34 4 11 4Z"
                fill="currentColor"
              />
            </svg>
            <div className="flex flex-col leading-none">
              <span className="font-bricolage text-[1.125rem] sm:text-[1.3125rem] font-bold tracking-tight text-[#0A1628] dark:text-slate-100">
                {prefix}
              </span>
              {suffix ? (
                <span className="text-[0.625rem] font-mono uppercase tracking-[0.18em] text-[#0052cb] dark:text-slate-200 font-semibold mt-0.5">
                  {suffix}
                </span>
              ) : null}
            </div>
          </Link>

          {/* 6 Top-Level Enterprise Navigation Choices */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-0.5 xl:gap-1 text-[0.8125rem] xl:text-[0.875rem] font-medium text-slate-700 dark:text-slate-300"
          >
            {/* 1. Services Mega Menu */}
            <div
              className="relative"
              onMouseEnter={() => setDropdown('services')}
              onMouseLeave={() => setDropdown(null)}
              onFocus={() => setDropdown('services')}
              onBlur={closeMenuOnBlur}
            >
              <SmartLink
                href="/services"
                onClick={() => setDropdown(null)}
                aria-expanded={activeDropdown === 'services'}
                aria-haspopup="true"
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                  isServicesActive
                    ? 'text-[#0052cb] dark:text-[#7CD5C7] font-semibold bg-blue-50/70 dark:bg-[#3A506B]/65'
                    : 'hover:text-[#0A1628] dark:hover:text-[#7CD5C7] hover:bg-slate-100/70 dark:hover:bg-[#3A506B]/45'
                }`}
              >
                <span>Services</span>
                <ChevronDown
                  className={`size-3.5 2xl:size-4 transition-transform duration-200 ${
                    activeDropdown === 'services' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </SmartLink>

              <AnimatePresence>
                {activeDropdown === 'services' ? (
                  <motion.div
                    initial={{ opacity: 0.95, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.12, ease: 'easeOut' }}
                    className="absolute left-0 top-full pt-1.5 w-[31.25rem] z-50"
                  >
                    <div className="bg-white dark:bg-[#1C2541] rounded-xl shadow-[0_24px_48px_-14px_rgba(10,22,40,0.2),0_12px_28px_-16px_rgba(0,82,203,0.16)] border border-slate-200/90 dark:border-[#3A506B]/85 p-2.5 space-y-2">
                      <div className="flex items-center justify-between px-2 pb-1.5 border-b border-dashed border-slate-200 dark:border-[#3A506B]/85">
                        <span className="inline-flex items-center gap-1.5 text-[0.6875rem] font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-200">
                          <Layers className="size-3.5" aria-hidden="true" />
                          Engineering Services
                        </span>
                        <SmartLink
                          href="/services"
                          onClick={() => setDropdown(null)}
                          className="text-[0.6875rem] font-semibold text-slate-500 dark:text-slate-300 hover:text-[#0052cb] dark:hover:text-[#7CD5C7]"
                        >
                          All Services &rarr;
                        </SmartLink>
                      </div>

                      <div className="grid grid-cols-2 gap-1">
                        {serviceLinks.map((child, idx) => (
                          <SmartLink
                            key={`${child.href}-${idx}`}
                            href={child.href}
                            onClick={() => setDropdown(null)}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-blue-50/70 dark:hover:bg-[#3A506B]/45 transition-colors group"
                          >
                            <div className="min-w-0">
                              <div className="text-[0.8125rem] font-semibold text-[#0A1628] dark:text-slate-100 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors truncate">
                                {child.label}
                              </div>
                              <div className="text-[0.6875rem] text-slate-500 dark:text-slate-300 truncate">{child.desc}</div>
                            </div>
                            <ChevronRight
                              className="size-3.5 text-slate-300 dark:text-slate-300 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] group-hover:translate-x-0.5 transition-all shrink-0"
                              aria-hidden="true"
                            />
                          </SmartLink>
                        ))}
                      </div>

                      <div className="pt-1.5 border-t border-slate-100 dark:border-[#3A506B]/65">
                        <SmartLink
                          href="/ai"
                          onClick={() => setDropdown(null)}
                          className="group flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#1C2541] hover:bg-blue-50/80 dark:hover:bg-[#3A506B] border border-slate-200/80 dark:border-[#3A506B]/65 transition-colors"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="size-6 rounded-md bg-[#0052cb]/10 dark:bg-white/[0.08] text-[#0052cb] dark:text-slate-200 flex items-center justify-center shrink-0">
                              <Cpu className="size-3.5" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#0A1628] dark:text-slate-100 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7]">
                                AI &amp; Automation Practice
                              </div>
                              <div className="text-[0.6875rem] text-slate-500 dark:text-slate-300 truncate">
                                Private knowledge systems, workflow agents &amp; governance
                              </div>
                            </div>
                          </div>
                          <HoverArrow />
                        </SmartLink>
                      </div>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            {/* 2. Products Mega Menu */}
            <div
              className="relative"
              onMouseEnter={() => setDropdown('products')}
              onMouseLeave={() => setDropdown(null)}
              onFocus={() => setDropdown('products')}
              onBlur={closeMenuOnBlur}
            >
              <SmartLink
                href="/saas"
                onClick={() => setDropdown(null)}
                aria-expanded={activeDropdown === 'products'}
                aria-haspopup="true"
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                  isProductsActive
                    ? 'text-[#0052cb] dark:text-[#7CD5C7] font-semibold bg-blue-50/70 dark:bg-[#3A506B]/65'
                    : 'hover:text-[#0A1628] dark:hover:text-[#7CD5C7] hover:bg-slate-100/70 dark:hover:bg-[#3A506B]/45'
                }`}
              >
                <span>Products</span>
                <ChevronDown
                  className={`size-3.5 2xl:size-4 transition-transform duration-200 ${
                    activeDropdown === 'products' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </SmartLink>

              <AnimatePresence>
                {activeDropdown === 'products' ? (
                  <motion.div
                    initial={{ opacity: 0.95, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.12, ease: 'easeOut' }}
                    className="absolute left-1/2 -translate-x-1/2 top-full pt-1.5 w-[24.75rem] z-50"
                  >
                    <div className="bg-white dark:bg-[#1C2541] rounded-xl shadow-[0_24px_48px_-14px_rgba(10,22,40,0.2),0_12px_28px_-16px_rgba(0,82,203,0.16)] border border-slate-200/90 dark:border-[#3A506B]/85 p-2.5 space-y-2">
                      <div className="flex items-center justify-between px-2 pb-1.5 border-b border-dashed border-slate-200 dark:border-[#3A506B]/85">
                        <span className="inline-flex items-center gap-1.5 text-[0.6875rem] font-mono font-bold uppercase tracking-wider text-[#0A1628] dark:text-slate-100">
                          <Sparkles className="size-3.5 text-[#0052cb] dark:text-slate-200" aria-hidden="true" />
                          SaaS Portfolio
                        </span>
                        <SmartLink
                          href="/saas#compare"
                          onClick={() => setDropdown(null)}
                          className="text-[0.6875rem] font-semibold text-[#0052cb] dark:text-slate-200 hover:underline"
                        >
                          Compare Products &rarr;
                        </SmartLink>
                      </div>

                      <div className="space-y-0.5">
                        {saasProducts.length > 0 ? (
                          saasProducts.slice(0, 5).map((prod) => {
                            const maturity = getProductMaturity(prod.slug)
                            return (
                              <SmartLink
                                key={prod.slug}
                                href={`/saas/${prod.slug}`}
                                onClick={() => setDropdown(null)}
                                className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-[#3A506B]/45 transition-colors group border border-transparent hover:border-slate-200/70 dark:hover:border-white/10"
                              >
                                <div className="min-w-0">
                                  <div className="text-[0.8125rem] font-semibold text-[#0A1628] dark:text-slate-100 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors truncate">
                                    {prod.name}
                                  </div>
                                  <div className="text-[0.6875rem] text-slate-500 dark:text-slate-300 truncate">
                                    {maturity.offeringType}
                                  </div>
                                </div>
                                <ChevronRight
                                  className="size-3.5 text-slate-300 dark:text-slate-300 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] group-hover:translate-x-0.5 transition-all shrink-0"
                                  aria-hidden="true"
                                />
                              </SmartLink>
                            )
                          })
                        ) : (
                          <SmartLink
                            href="/saas"
                            onClick={() => setDropdown(null)}
                            className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-[#3A506B]/45 transition-colors group"
                          >
                            <span className="text-[0.8125rem] font-medium text-[#0A1628] dark:text-slate-100 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7]">
                              Explore SaaS Products
                            </span>
                            <ChevronRight className="size-3.5 text-slate-300 dark:text-slate-300" aria-hidden="true" />
                          </SmartLink>
                        )}
                      </div>

                      <SmartLink
                        href="/saas"
                        onClick={() => setDropdown(null)}
                        className="group flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#1C2541] hover:bg-blue-50 dark:hover:bg-[#3A506B] text-xs font-semibold text-[#0052cb] dark:text-slate-200 border border-slate-200/80 dark:border-[#3A506B]/65 transition-colors"
                      >
                        <span>Explore All Products</span>
                        <HoverArrow />
                      </SmartLink>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            {/* 3. Industries Direct Link */}
            <SmartLink
              href="/industries"
              aria-current={isIndustriesActive ? 'page' : undefined}
              className={`px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                isIndustriesActive
                  ? 'text-[#0052cb] dark:text-[#7CD5C7] font-semibold bg-blue-50/70 dark:bg-[#3A506B]/65'
                  : 'hover:text-[#0A1628] dark:hover:text-[#7CD5C7] hover:bg-slate-100/70 dark:hover:bg-[#3A506B]/45'
              }`}
            >
              Industries
            </SmartLink>

            {/* 4. Our Work Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setDropdown('work')}
              onMouseLeave={() => setDropdown(null)}
              onFocus={() => setDropdown('work')}
              onBlur={closeMenuOnBlur}
            >
              <SmartLink
                href="/case-studies"
                onClick={() => setDropdown(null)}
                aria-expanded={activeDropdown === 'work'}
                aria-haspopup="true"
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                  isWorkActive
                    ? 'text-[#0052cb] dark:text-[#7CD5C7] font-semibold bg-blue-50/70 dark:bg-[#3A506B]/65'
                    : 'hover:text-[#0A1628] dark:hover:text-[#7CD5C7] hover:bg-slate-100/70 dark:hover:bg-[#3A506B]/45'
                }`}
              >
                <span>Our Work</span>
                <ChevronDown
                  className={`size-3.5 2xl:size-4 transition-transform duration-200 ${
                    activeDropdown === 'work' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </SmartLink>

              <AnimatePresence>
                {activeDropdown === 'work' ? (
                  <motion.div
                    initial={{ opacity: 0.95, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.12, ease: 'easeOut' }}
                    className="absolute left-0 top-full pt-1.5 w-60 z-50"
                  >
                    <div className="bg-white dark:bg-[#1C2541] rounded-xl shadow-[0_24px_48px_-14px_rgba(10,22,40,0.2),0_12px_28px_-16px_rgba(0,82,203,0.16)] border border-slate-200/90 dark:border-[#3A506B]/85 p-1.5 space-y-0.5">
                      {OUR_WORK_LINKS.map((item) => (
                        <SmartLink
                          key={item.href}
                          href={item.href}
                          onClick={() => setDropdown(null)}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-blue-50/70 dark:hover:bg-[#3A506B]/45 transition-colors group"
                        >
                          <div className="min-w-0">
                            <div className="text-[0.8125rem] font-semibold text-[#0A1628] dark:text-slate-100 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors">
                              {item.label}
                            </div>
                            <div className="text-[0.6875rem] text-slate-500 dark:text-slate-300 truncate">{item.desc}</div>
                          </div>
                          <ChevronRight
                            className="size-3.5 text-slate-300 dark:text-slate-300 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] group-hover:translate-x-0.5 transition-all shrink-0"
                            aria-hidden="true"
                          />
                        </SmartLink>
                      ))}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            {/* 5. Resources Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setDropdown('resources')}
              onMouseLeave={() => setDropdown(null)}
              onFocus={() => setDropdown('resources')}
              onBlur={closeMenuOnBlur}
            >
              <SmartLink
                href="/insights"
                onClick={() => setDropdown(null)}
                aria-expanded={activeDropdown === 'resources'}
                aria-haspopup="true"
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                  isResourcesActive
                    ? 'text-[#0052cb] dark:text-[#7CD5C7] font-semibold bg-blue-50/70 dark:bg-[#3A506B]/65'
                    : 'hover:text-[#0A1628] dark:hover:text-[#7CD5C7] hover:bg-slate-100/70 dark:hover:bg-[#3A506B]/45'
                }`}
              >
                <span>Resources</span>
                <ChevronDown
                  className={`size-3.5 2xl:size-4 transition-transform duration-200 ${
                    activeDropdown === 'resources' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </SmartLink>

              <AnimatePresence>
                {activeDropdown === 'resources' ? (
                  <motion.div
                    initial={{ opacity: 0.95, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.12, ease: 'easeOut' }}
                    className="absolute right-0 top-full pt-1.5 w-64 z-50"
                  >
                    <div className="bg-white dark:bg-[#1C2541] rounded-xl shadow-[0_24px_48px_-14px_rgba(10,22,40,0.2),0_12px_28px_-16px_rgba(0,82,203,0.16)] border border-slate-200/90 dark:border-[#3A506B]/85 p-1.5 space-y-0.5">
                      {RESOURCES_LINKS.map((item) => (
                        <SmartLink
                          key={item.href}
                          href={item.href}
                          onClick={() => setDropdown(null)}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-blue-50/70 dark:hover:bg-[#3A506B]/45 transition-colors group"
                        >
                          <div className="min-w-0">
                            <div className="text-[0.8125rem] font-semibold text-[#0A1628] dark:text-slate-100 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors">
                              {item.label}
                            </div>
                            <div className="text-[0.6875rem] text-slate-500 dark:text-slate-300 truncate">{item.desc}</div>
                          </div>
                          <ChevronRight
                            className="size-3.5 text-slate-300 dark:text-slate-300 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] group-hover:translate-x-0.5 transition-all shrink-0"
                            aria-hidden="true"
                          />
                        </SmartLink>
                      ))}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            {/* 6. Company Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setDropdown('company')}
              onMouseLeave={() => setDropdown(null)}
              onFocus={() => setDropdown('company')}
              onBlur={closeMenuOnBlur}
            >
              <SmartLink
                href="/about"
                onClick={() => setDropdown(null)}
                aria-expanded={activeDropdown === 'company'}
                aria-haspopup="true"
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                  isCompanyActive
                    ? 'text-[#0052cb] dark:text-[#7CD5C7] font-semibold bg-blue-50/70 dark:bg-[#3A506B]/65'
                    : 'hover:text-[#0A1628] dark:hover:text-[#7CD5C7] hover:bg-slate-100/70 dark:hover:bg-[#3A506B]/45'
                }`}
              >
                <span>Company</span>
                <ChevronDown
                  className={`size-3.5 2xl:size-4 transition-transform duration-200 ${
                    activeDropdown === 'company' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </SmartLink>

              <AnimatePresence>
                {activeDropdown === 'company' ? (
                  <motion.div
                    initial={{ opacity: 0.95, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.12, ease: 'easeOut' }}
                    className="absolute right-0 top-full pt-1.5 w-60 z-50"
                  >
                    <div className="bg-white dark:bg-[#1C2541] rounded-xl shadow-[0_24px_48px_-14px_rgba(10,22,40,0.2),0_12px_28px_-16px_rgba(0,82,203,0.16)] border border-slate-200/90 dark:border-[#3A506B]/85 p-1.5 space-y-0.5">
                      {COMPANY_LINKS.map((item) => (
                        <SmartLink
                          key={item.href}
                          href={item.href}
                          onClick={() => setDropdown(null)}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-blue-50/70 dark:hover:bg-[#3A506B]/45 transition-colors group"
                        >
                          <div className="min-w-0">
                            <div className="text-[0.8125rem] font-semibold text-[#0A1628] dark:text-slate-100 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors">
                              {item.label}
                            </div>
                            <div className="text-[0.6875rem] text-slate-500 dark:text-slate-300 truncate">{item.desc}</div>
                          </div>
                          <ChevronRight
                            className="size-3.5 text-slate-300 dark:text-slate-300 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] group-hover:translate-x-0.5 transition-all shrink-0"
                            aria-hidden="true"
                          />
                        </SmartLink>
                      ))}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </nav>

          {/* Right Search Trigger (⌘K) + Theme Switcher + Action CTA */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={openSearch}
              aria-label="Open global search"
              className="hidden sm:inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200/90 dark:border-[#3A506B]/85 bg-[#F8FAFC] dark:bg-[#1C2541] hover:bg-white dark:hover:bg-[#3A506B] hover:border-[#0052cb]/50 dark:hover:border-[#7CD5C7]/70 text-slate-600 dark:text-slate-300 hover:text-[#0A1628] dark:hover:text-[#7CD5C7] text-xs font-medium transition-colors cursor-pointer"
            >
              <Search className="size-3.5 2xl:size-4 text-[#0052cb] dark:text-[#7CD5C7]" aria-hidden="true" />
              <span className="hidden xl:inline">Search</span>
              <kbd className="vercel-kbd text-[0.625rem]">⌘K</kbd>
            </button>

            <button
              type="button"
              onClick={openSearch}
              aria-label="Open global search"
              className="sm:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-2 text-[#0A1628] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#3A506B] cursor-pointer"
            >
              <Search className="size-4.5 text-[#0052cb] dark:text-[#7CD5C7]" aria-hidden="true" />
            </button>

            <ThemeToggleButton variant="icon" className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:size-9 2xl:size-10" />

            <SmartLink
              href={ctaHref}
              className="hidden sm:inline-flex items-center gap-2 px-4 md:px-5 py-2.5 rounded-lg bg-[#0052cb] hover:bg-[#003da8] text-white dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] dark:text-[#0B132B] font-semibold text-[0.8125rem] xl:text-[0.875rem] shadow-sm shadow-blue-600/25 dark:shadow-none transition-all group whitespace-nowrap"
            >
              <span>Let&apos;s talk</span>
              <HoverArrow />
            </SmartLink>

            <button
              type="button"
              onClick={toggleMobileOpen}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation-drawer"
              className="lg:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-2 text-[#0A1628] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#3A506B] cursor-pointer"
            >
              {mobileOpen ? (
                <X className="size-5" aria-hidden="true" />
              ) : (
                <Menu className="size-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Navigation Drawer */}
        <AnimatePresence>
          {mobileOpen ? (
            <motion.div
              id="mobile-navigation-drawer"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16 }}
              className="lg:hidden pb-4 pt-2 border-t border-slate-100 dark:border-[#3A506B]/65 space-y-2.5 mobile-drawer-scroll overflow-y-auto overscroll-contain"
            >
              <nav aria-label="Mobile navigation" className="space-y-2.5">
                {/* Services Group */}
                <div className="space-y-0.5">
                  <SmartLink
                    href="/services"
                    className="flex items-center justify-between min-h-[40px] rounded-lg px-2.5 py-1.5 text-sm font-bold text-[#0A1628] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#3A506B]/45"
                  >
                    <span>Services</span>
                    <ChevronRight className="size-4 text-slate-400" aria-hidden="true" />
                  </SmartLink>
                  <div className="pl-2.5 ml-2.5 border-l border-slate-200 dark:border-[#3A506B]/85 space-y-0.5">
                    {serviceLinks.map((child, idx) => (
                      <SmartLink
                        key={`m-srv-${idx}`}
                        href={child.href}
                        className="flex flex-col justify-center min-h-[40px] rounded-lg px-2.5 py-1.5 hover:bg-blue-50/70 dark:hover:bg-[#3A506B]/45 group"
                      >
                        <span className="text-xs font-semibold text-[#0A1628] dark:text-slate-100 group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7]">
                          {child.label}
                        </span>
                        <span className="text-[0.6875rem] text-slate-500 dark:text-slate-300 truncate">{child.desc}</span>
                      </SmartLink>
                    ))}
                    <SmartLink
                      href="/ai"
                      className="flex items-center min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#0052cb] dark:text-slate-200 hover:bg-blue-50/70 dark:hover:bg-[#3A506B]/45"
                    >
                      AI &amp; Automation Practice &rarr;
                    </SmartLink>
                  </div>
                </div>

                {/* Products Group */}
                <div className="space-y-0.5">
                  <SmartLink
                    href="/saas"
                    className="flex items-center justify-between min-h-[40px] rounded-lg px-2.5 py-1.5 text-sm font-bold text-[#0A1628] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#3A506B]/45"
                  >
                    <span>Products</span>
                    <ChevronRight className="size-4 text-slate-400" aria-hidden="true" />
                  </SmartLink>
                  <div className="pl-2.5 ml-2.5 border-l border-slate-200 dark:border-[#3A506B]/85 space-y-0.5">
                    {saasProducts.slice(0, 5).map((prod) => (
                      <SmartLink
                        key={`m-prod-${prod.slug}`}
                        href={`/saas/${prod.slug}`}
                        className="flex items-center justify-between min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-blue-50/70 dark:hover:bg-[#3A506B]/45 hover:text-[#0052cb] dark:hover:text-[#7CD5C7]"
                      >
                        <span>{prod.name}</span>
                        <span className="font-mono text-[0.625rem] text-slate-500 dark:text-slate-300">
                          {getProductMaturity(prod.slug).status}
                        </span>
                      </SmartLink>
                    ))}
                  </div>
                </div>

                {/* Our Work & Industries */}
                <div className="grid grid-cols-2 gap-1 pt-1.5 border-t border-slate-100 dark:border-[#3A506B]/65">
                  <SmartLink
                    href="/industries"
                    className="flex items-center min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#0A1628] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#3A506B]/45"
                  >
                    Industries
                  </SmartLink>
                  <SmartLink
                    href="/case-studies"
                    className="flex items-center min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#0A1628] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#3A506B]/45"
                  >
                    Case Studies
                  </SmartLink>
                  <SmartLink
                    href="/clients"
                    className="flex items-center min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#3A506B]/45"
                  >
                    Client Impact
                  </SmartLink>
                  <SmartLink
                    href="/living-tech"
                    className="flex items-center min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#3A506B]/45"
                  >
                    Living Technology
                  </SmartLink>
                </div>

                {/* Resources & Company */}
                <div className="grid grid-cols-2 gap-1 pt-1.5 border-t border-slate-100 dark:border-[#3A506B]/65">
                  <SmartLink
                    href="/insights"
                    className="flex items-center min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#3A506B]/45"
                  >
                    Insights Hub
                  </SmartLink>
                  <SmartLink
                    href="/blog"
                    className="flex items-center min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#3A506B]/45"
                  >
                    Technical Articles
                  </SmartLink>
                  <SmartLink
                    href="/resources"
                    className="flex items-center min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#3A506B]/45"
                  >
                    Guides &amp; Playbooks
                  </SmartLink>
                  <SmartLink
                    href="/videos"
                    className="flex items-center min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#3A506B]/45"
                  >
                    Video Briefings
                  </SmartLink>
                  <SmartLink
                    href="/about#faq"
                    className="flex items-center min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#3A506B]/45"
                  >
                    FAQs
                  </SmartLink>
                  <SmartLink
                    href="/about"
                    className="flex items-center min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#3A506B]/45"
                  >
                    About Company
                  </SmartLink>
                  <SmartLink
                    href="/security"
                    className="flex items-center min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#3A506B]/45"
                  >
                    Security &amp; Trust
                  </SmartLink>
                  <SmartLink
                    href="/careers"
                    className="flex items-center min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#3A506B]/45"
                  >
                    Careers
                  </SmartLink>
                  <SmartLink
                    href="/contact?intent=partner"
                    className="col-span-2 flex items-center min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#3A506B]/45"
                  >
                    Partner With Us
                  </SmartLink>
                </div>
              </nav>

              <div className="pt-2 border-t border-slate-100 dark:border-[#3A506B]/65 space-y-2">
                <ThemeToggleButton variant="row" />
                <SmartLink
                  href={ctaHref}
                  className="group w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#0052cb] dark:bg-[#7CD5C7] px-4 py-2.5 text-sm font-semibold text-white dark:text-[#0B132B] hover:bg-[#003da8] dark:hover:bg-[#91DFD3]"
                >
                  <span>Let&apos;s talk</span>
                  <HoverArrow />
                </SmartLink>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  )
}
