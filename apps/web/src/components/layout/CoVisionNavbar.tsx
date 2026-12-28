import React, { useEffect, useRef, useState } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, Menu, Search, X } from 'lucide-react'
import type {
  NavigationGlobalDto,
  SaaSProductDto,
  WebsiteSettingsGlobalDto,
} from '@covision/shared'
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
  { label: 'Software Engineering', href: '/services/software-engineering' },
  { label: 'Application Development', href: '/services/app-development' },
  { label: 'Data & Analytics', href: '/services/data-analytics' },
  { label: 'Cloud & Infrastructure', href: '/services/cloud-infrastructure' },
  { label: 'AI & ML Integration', href: '/services/ai-ml-integration' },
  { label: 'Product Design & UX/UI', href: '/services/ux-ui-design' },
  { label: 'AI & Automation Practice', href: '/ai' },
]

const SERVICE_LABEL_BY_HREF = new Map(FALLBACK_SERVICES.map((s) => [s.href, s.label]))

function normalizeNavServiceItem(rawLabel: string, rawHref: string) {
  const safeHref = sanitizeLinkUrl(rawHref) || '/services'
  const canonical = SERVICE_LABEL_BY_HREF.get(safeHref)
  const strippedLabel = rawLabel.replace(/^\d+\.\s*/, '').trim()
  return {
    label: canonical || strippedLabel,
    href: safeHref,
  }
}

const ABOUT_LINKS = [
  { label: 'About CoVision', href: '/about' },
  { label: 'Partner With Us', href: '/partners' },
  { label: 'Security & Trust', href: '/security' },
  { label: 'Careers', href: '/careers' },
]

const CASE_STUDY_LINKS = [
  { label: 'Case Studies', href: '/case-studies' },
  { label: 'Client Impact', href: '/clients' },
  { label: 'Living Technology', href: '/living-tech' },
]

const RESOURCES_LINKS = [
  { label: 'Insights Hub', href: '/insights' },
  { label: 'Technical Articles', href: '/blog' },
  { label: 'Guides & Playbooks', href: '/resources' },
  { label: 'Video Briefings', href: '/videos' },
  { label: 'FAQs', href: '/about#faq' },
]

const DARK_HERO_ROUTE_PATTERN =
  /^\/(services|saas|ai|industries|case-studies|clients|living-tech|about|partners|careers|insights|blog|resources|videos|security|legal|categories|authors)(\/|$)/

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
  const setDropdown = (key: string | null) => setOpenMenu(key ? { key, path: pathname } : null)
  const closeMenuOnBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setDropdown(null)
    }
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpenMenu(null)
        setMobileOpenPath(null)
        setSearchOpen((prev) => !prev)
      }
      if (e.key === 'Escape') {
        setOpenMenu(null)
        setMobileOpenPath(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    if (!activeDropdown && !mobileOpen) return
    const handleOutsideClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null)
        setMobileOpenPath(null)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [activeDropdown, mobileOpen])

  const openSearch = () => {
    setOpenMenu(null)
    setMobileOpenPath(null)
    setSearchOpen(true)
  }

  const siteName = websiteSettings?.siteName || 'CoVision Infotech'
  const { prefix, suffix } = splitBrandName(siteName)
  const ctaHref = sanitizeLinkUrl(navigation?.headerCtaHref) || '/contact'

  const cmsServicesNav = (navigation?.primaryItems || []).find((item) =>
    item.label.toLowerCase().includes('service'),
  )
  const rawServiceLinks =
    cmsServicesNav?.children && cmsServicesNav.children.length > 0
      ? cmsServicesNav.children.map((child) => normalizeNavServiceItem(child.label, child.href))
      : FALLBACK_SERVICES.slice(0, 6)
  const serviceLinks = rawServiceLinks.some((s) => s.href === '/ai')
    ? rawServiceLinks
    : [...rawServiceLinks, { label: 'AI & Automation Practice', href: '/ai' }]

  const productLinks =
    saasProducts.length > 0
      ? [
          ...saasProducts.slice(0, 5).map((p) => ({ label: p.name, href: `/saas/${p.slug}` })),
          { label: 'Compare All Platforms', href: '/saas#compare' },
        ]
      : [{ label: 'Explore SaaS Platforms', href: '/saas' }]

  const hasDarkHero = pathname === '/' || DARK_HERO_ROUTE_PATTERN.test(pathname)
  const isTransparent = hasDarkHero && !scrolled && !mobileOpen

  const isHomeActive = pathname === '/'
  const isAboutActive =
    pathname === '/about' ||
    pathname === '/partners' ||
    pathname === '/security' ||
    pathname === '/careers' ||
    pathname.startsWith('/legal/')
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

  const navLinkCls = (active: boolean) =>
    `inline-flex items-center gap-1 px-2.5 py-2 text-[0.875rem] font-medium transition-colors whitespace-nowrap rounded-md ${
      isTransparent
        ? active
          ? 'text-white font-semibold'
          : 'text-white/85 hover:text-white'
        : active
          ? 'text-[#0052cb] dark:text-[#7CD5C7] font-semibold'
          : 'text-slate-700 dark:text-slate-300 hover:text-[#0A1628] dark:hover:text-white'
    }`

  const dropdownPanelCls =
    'bg-white dark:bg-[#1C2541] rounded-lg shadow-[0_18px_40px_-12px_rgba(10,22,40,0.22)] border border-slate-200/80 dark:border-[#3A506B]/85 py-2'
  const dropdownItemCls =
    'block px-4 py-2.5 text-[0.875rem] font-medium text-[#0A1628] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#3A506B]/50 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors leading-snug'

  return (
    <header
      ref={navRef}
      className={`fixed inset-x-0 top-0 ${mobileOpen ? 'z-[80]' : 'z-50'} transition-all duration-300 font-inter-tight ${
        isTransparent
          ? 'bg-transparent border-b border-transparent'
          : 'bg-white/95 dark:bg-[#0B132B]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-[#3A506B]/65 shadow-[0_4px_20px_-12px_rgba(10,22,40,0.12)]'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-[4.5rem] items-center justify-between gap-4">
          {/* Brand Mark */}
          <Link
            to="/"
            aria-label={`${prefix}${suffix ? ` ${suffix}` : ''} — Home`}
            className="flex items-center gap-2.5 group min-w-0 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cb] dark:focus-visible:ring-[#7CD5C7] rounded-md"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 36 24"
              className={`h-5 w-8 sm:h-6 sm:w-9 transition-colors shrink-0 ${
                isTransparent ? 'text-white' : 'text-[#0052cb] dark:text-[#7CD5C7]'
              }`}
              fill="none"
            >
              <path
                d="M11 4C6.58 4 3 7.58 3 12C3 16.42 6.58 20 11 20C14.12 20 16.82 18.21 18.14 15.6L15.86 12C14.88 14.35 13.08 16 11 16C8.79 16 7 14.21 7 12C7 9.79 8.79 8 11 8C13.38 8 15.05 9.86 16.56 12.22C18.35 15.02 20.66 20 25 20C29.42 20 33 16.42 33 12C33 7.58 29.42 4 25 4C21.88 4 19.18 5.79 17.86 8.4L20.14 12C21.12 9.65 22.92 8 25 8C27.21 8 29 9.79 29 12C29 14.21 27.21 16 25 16C22.62 16 20.95 14.14 19.44 11.78C17.65 8.98 15.34 4 11 4Z"
                fill="currentColor"
              />
            </svg>
            <div className="flex flex-col leading-none">
              <span
                className={`font-bricolage text-[1.125rem] sm:text-[1.25rem] font-bold tracking-tight transition-colors ${
                  isTransparent ? 'text-white' : 'text-[#0A1628] dark:text-white'
                }`}
              >
                {prefix}
              </span>
              {suffix ? (
                <span
                  className={`text-[0.5625rem] uppercase tracking-[0.24em] font-semibold mt-0.5 transition-colors ${
                    isTransparent ? 'text-white/75' : 'text-slate-500 dark:text-slate-300'
                  }`}
                >
                  {suffix}
                </span>
              ) : null}
            </div>
          </Link>

          {/* Clean Single-Row Primary Navigation (Bondist-Minimal) */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-1 xl:gap-2"
          >
            <SmartLink href="/" aria-current={isHomeActive ? 'page' : undefined} className={navLinkCls(isHomeActive)}>
              Home
            </SmartLink>

            {/* About Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setDropdown('about')}
              onMouseLeave={() => setDropdown(null)}
              onFocus={() => setDropdown('about')}
              onBlur={closeMenuOnBlur}
            >
              <SmartLink
                href="/about"
                onClick={() => setDropdown(null)}
                aria-expanded={activeDropdown === 'about'}
                aria-haspopup="true"
                className={navLinkCls(isAboutActive)}
              >
                <span>About</span>
                <ChevronDown
                  className={`size-3.5 opacity-75 transition-transform duration-150 ${
                    activeDropdown === 'about' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </SmartLink>
              <AnimatePresence>
                {activeDropdown === 'about' ? (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.12 }}
                    className="absolute left-0 top-full pt-2 w-52 z-50"
                  >
                    <div className={dropdownPanelCls}>
                      {ABOUT_LINKS.map((item) => (
                        <SmartLink
                          key={item.href}
                          href={item.href}
                          onClick={() => setDropdown(null)}
                          className={dropdownItemCls}
                        >
                          {item.label}
                        </SmartLink>
                      ))}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            {/* Services Dropdown */}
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
                className={navLinkCls(isServicesActive)}
              >
                <span>Services</span>
                <ChevronDown
                  className={`size-3.5 opacity-75 transition-transform duration-150 ${
                    activeDropdown === 'services' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </SmartLink>
              <AnimatePresence>
                {activeDropdown === 'services' ? (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.12 }}
                    className="absolute left-0 top-full pt-2 w-60 z-50"
                  >
                    <div className={dropdownPanelCls}>
                      {serviceLinks.map((child, idx) => (
                        <SmartLink
                          key={`${child.href}-${idx}`}
                          href={child.href}
                          onClick={() => setDropdown(null)}
                          className={dropdownItemCls}
                        >
                          {child.label}
                        </SmartLink>
                      ))}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            {/* Products Dropdown */}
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
                className={navLinkCls(isProductsActive)}
              >
                <span>Products</span>
                <ChevronDown
                  className={`size-3.5 opacity-75 transition-transform duration-150 ${
                    activeDropdown === 'products' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </SmartLink>
              <AnimatePresence>
                {activeDropdown === 'products' ? (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.12 }}
                    className="absolute left-0 top-full pt-2 w-72 z-50"
                  >
                    <div className={dropdownPanelCls}>
                      {productLinks.map((item) => (
                        <SmartLink
                          key={item.href}
                          href={item.href}
                          onClick={() => setDropdown(null)}
                          className={dropdownItemCls}
                        >
                          {item.label}
                        </SmartLink>
                      ))}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            {/* Industries Direct Link */}
            <SmartLink
              href="/industries"
              aria-current={isIndustriesActive ? 'page' : undefined}
              className={navLinkCls(isIndustriesActive)}
            >
              Industries
            </SmartLink>

            {/* Case Studies Dropdown */}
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
                className={navLinkCls(isWorkActive)}
              >
                <span>Case Studies</span>
                <ChevronDown
                  className={`size-3.5 opacity-75 transition-transform duration-150 ${
                    activeDropdown === 'work' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </SmartLink>
              <AnimatePresence>
                {activeDropdown === 'work' ? (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.12 }}
                    className="absolute left-0 top-full pt-2 w-52 z-50"
                  >
                    <div className={dropdownPanelCls}>
                      {CASE_STUDY_LINKS.map((item) => (
                        <SmartLink
                          key={item.href}
                          href={item.href}
                          onClick={() => setDropdown(null)}
                          className={dropdownItemCls}
                        >
                          {item.label}
                        </SmartLink>
                      ))}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            {/* Resources Dropdown */}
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
                className={navLinkCls(isResourcesActive)}
              >
                <span>Resources</span>
                <ChevronDown
                  className={`size-3.5 opacity-75 transition-transform duration-150 ${
                    activeDropdown === 'resources' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </SmartLink>
              <AnimatePresence>
                {activeDropdown === 'resources' ? (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.12 }}
                    className="absolute right-0 top-full pt-2 w-52 z-50"
                  >
                    <div className={dropdownPanelCls}>
                      {RESOURCES_LINKS.map((item) => (
                        <SmartLink
                          key={item.href}
                          href={item.href}
                          onClick={() => setDropdown(null)}
                          className={dropdownItemCls}
                        >
                          {item.label}
                        </SmartLink>
                      ))}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </nav>

          {/* Minimal Right Controls: Quiet Search + Quiet Theme Toggle + Sharp CTA */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={openSearch}
              aria-label="Open global search"
              title="Search (⌘K)"
              className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:size-9 rounded-md transition-colors cursor-pointer ${
                isTransparent
                  ? 'text-white/85 hover:text-white hover:bg-white/10'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#0A1628] dark:hover:text-[#7CD5C7] hover:bg-slate-100 dark:hover:bg-[#3A506B]/60'
              }`}
            >
              <Search className="size-4" aria-hidden="true" />
            </button>

            <ThemeToggleButton
              variant="icon"
              onDark={isTransparent}
              className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:size-9"
            />

            <SmartLink
              href={ctaHref}
              className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#0052cb] hover:bg-[#003da8] text-white dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] dark:text-[#0B132B] font-semibold text-[0.875rem] transition-colors group whitespace-nowrap ml-1"
            >
              <span>Talk to Us</span>
              <HoverArrow />
            </SmartLink>

            <button
              type="button"
              onClick={() => setMobileOpenPath((prev) => (prev === pathname ? null : pathname))}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation-drawer"
              className={`lg:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-md p-2 transition-colors cursor-pointer ${
                isTransparent
                  ? 'text-white hover:bg-white/10'
                  : 'text-[#0A1628] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#3A506B]'
              }`}
            >
              {mobileOpen ? (
                <X className="size-5" aria-hidden="true" />
              ) : (
                <Menu className="size-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Clean Mobile Navigation Drawer (All tap targets >= 44px) */}
        <AnimatePresence>
          {mobileOpen ? (
            <motion.div
              id="mobile-navigation-drawer"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.15 }}
              className="lg:hidden pb-5 pt-2 border-t border-slate-100 dark:border-[#3A506B]/65 space-y-3 mobile-drawer-scroll overflow-y-auto overscroll-contain"
            >
              <nav aria-label="Mobile navigation" className="space-y-2">
                <SmartLink
                  href="/"
                  onClick={() => setMobileOpenPath(null)}
                  className="flex items-center justify-between min-h-[44px] rounded-md px-2.5 py-2 text-sm font-semibold text-[#0A1628] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#3A506B]/45"
                >
                  Home
                </SmartLink>

                <div className="space-y-0.5">
                  <SmartLink
                    href="/services"
                    onClick={() => setMobileOpenPath(null)}
                    className="flex items-center justify-between min-h-[44px] rounded-md px-2.5 py-2 text-sm font-semibold text-[#0A1628] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#3A506B]/45"
                  >
                    Services
                  </SmartLink>
                  <div className="pl-3 ml-2 border-l border-slate-200 dark:border-[#3A506B]/85 space-y-0.5">
                    {serviceLinks.map((child, idx) => (
                      <SmartLink
                        key={`m-srv-${idx}`}
                        href={child.href}
                        onClick={() => setMobileOpenPath(null)}
                        className="flex items-center min-h-[44px] rounded-md px-2.5 py-2 text-sm text-slate-700 dark:text-slate-300 hover:text-[#0052cb] dark:hover:text-[#7CD5C7]"
                      >
                        {child.label}
                      </SmartLink>
                    ))}
                  </div>
                </div>

                <div className="space-y-0.5">
                  <SmartLink
                    href="/saas"
                    onClick={() => setMobileOpenPath(null)}
                    className="flex items-center justify-between min-h-[44px] rounded-md px-2.5 py-2 text-sm font-semibold text-[#0A1628] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#3A506B]/45"
                  >
                    Products
                  </SmartLink>
                  <div className="pl-3 ml-2 border-l border-slate-200 dark:border-[#3A506B]/85 space-y-0.5">
                    {productLinks.map((item) => (
                      <SmartLink
                        key={`m-prod-${item.href}`}
                        href={item.href}
                        onClick={() => setMobileOpenPath(null)}
                        className="flex items-center min-h-[44px] rounded-md px-2.5 py-2 text-sm text-slate-700 dark:text-slate-300 hover:text-[#0052cb] dark:hover:text-[#7CD5C7]"
                      >
                        {item.label}
                      </SmartLink>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1 pt-2 border-t border-slate-100 dark:border-[#3A506B]/65">
                  {[
                    { label: 'Industries', href: '/industries' },
                    { label: 'Case Studies', href: '/case-studies' },
                    { label: 'Client Impact', href: '/clients' },
                    { label: 'Living Technology', href: '/living-tech' },
                    { label: 'Insights Hub', href: '/insights' },
                    { label: 'Technical Articles', href: '/blog' },
                    { label: 'Guides & Playbooks', href: '/resources' },
                    { label: 'Video Briefings', href: '/videos' },
                    { label: 'About CoVision', href: '/about' },
                    { label: 'Security & Trust', href: '/security' },
                    { label: 'Partners', href: '/partners' },
                    { label: 'Careers', href: '/careers' },
                  ].map((item) => (
                    <SmartLink
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpenPath(null)}
                      className="flex items-center min-h-[44px] rounded-md px-2.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#3A506B]/45"
                    >
                      {item.label}
                    </SmartLink>
                  ))}
                </div>
              </nav>

              <div className="pt-2 border-t border-slate-100 dark:border-[#3A506B]/65 space-y-2">
                <ThemeToggleButton variant="row" />
                <SmartLink
                  href={ctaHref}
                  onClick={() => setMobileOpenPath(null)}
                  className="group w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-md bg-[#0052cb] dark:bg-[#7CD5C7] px-4 py-2.5 text-sm font-semibold text-white dark:text-[#0B132B] hover:bg-[#003da8] dark:hover:bg-[#91DFD3]"
                >
                  <span>Talk to Us</span>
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
