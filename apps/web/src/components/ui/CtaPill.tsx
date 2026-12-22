import React from 'react'
import { ArrowUpRight } from 'lucide-react'
import { trackAnalyticsEvent } from '../../lib/analytics'
import { sanitizeLinkUrl } from '../../lib/security'
import { SmartLink } from './SmartLink'

interface CtaPillProps {
  href?: string | null
  onClick?: () => void
  children: React.ReactNode
  variant?: 'light' | 'dark' | 'brand' | 'glass'
  className?: string
  icon?: React.ReactNode
  ctaLocation?: string
}

export const CtaPill: React.FC<CtaPillProps> = ({
  href,
  onClick,
  children,
  variant = 'dark',
  className = '',
  icon,
  ctaLocation,
}) => {
  const variantStyles = {
    dark: 'bg-[#0A1628] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B] hover:bg-[#0052cb] dark:hover:bg-[#91DFD3]',
    light: 'bg-white dark:bg-[#1C2541] text-[#0A1628] dark:text-slate-100 hover:bg-neutral-100 dark:hover:bg-[#3A506B] shadow-sm border border-neutral-200 dark:border-[#3A506B]',
    brand: 'btn-shimmer-cobalt text-white dark:!bg-[#7CD5C7] dark:hover:!bg-[#91DFD3] dark:!text-[#0B132B]',
    glass: 'bg-white/15 text-white backdrop-blur-xl hover:bg-white/25 border border-white/25',
  }

  const iconContainerStyles = {
    dark: 'bg-white dark:bg-[#0B132B] text-[#0A1628] dark:text-[#7CD5C7]',
    light: 'bg-[#0A1628] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B]',
    brand: 'bg-white text-[#0052cb] dark:bg-[#0B132B] dark:text-[#7CD5C7]',
    glass: 'bg-white text-[#0A1628]',
  }

  const baseStyles = `group relative inline-flex h-12 md:h-14 items-center justify-between gap-3 md:gap-4 overflow-hidden rounded-full pl-6 pr-2 font-inter-tight text-[0.875rem] md:text-[0.9375rem] font-semibold tracking-tight transition-all duration-500 ease-premium cursor-pointer ${variantStyles[variant]} ${className}`

  const handleCtaTrack = () => {
    const pagePath = typeof window !== 'undefined' ? window.location.pathname || '/' : '/'
    trackAnalyticsEvent('cta_clicked', {
      cta_location: ctaLocation || (typeof href === 'string' ? href.slice(0, 60) : 'cta_button'),
      page_path: pagePath,
    })
  }

  const innerContent = (
    <>
      <span className="whitespace-nowrap">{children}</span>
      <span
        aria-hidden="true"
        className={`relative grid size-9 md:size-10 place-items-center overflow-hidden rounded-full transition-transform duration-500 ease-premium shrink-0 ${iconContainerStyles[variant]}`}
      >
        {icon ? (
          icon
        ) : (
          <>
            <ArrowUpRight className="size-4 transition-transform duration-500 ease-premium group-hover:translate-x-5 group-hover:-translate-y-5" />
            <ArrowUpRight className="absolute size-4 -translate-x-5 translate-y-5 transition-transform duration-500 ease-premium group-hover:translate-x-0 group-hover:translate-y-0" />
          </>
        )}
      </span>
    </>
  )

  const safeHref = sanitizeLinkUrl(href)
  if (safeHref) {
    return (
      <SmartLink href={safeHref} className={baseStyles} onClick={handleCtaTrack}>
        {innerContent}
      </SmartLink>
    )
  }

  return (
    <button
      onClick={() => {
        handleCtaTrack()
        onClick?.()
      }}
      type="button"
      className={baseStyles}
    >
      {innerContent}
    </button>
  )
}
