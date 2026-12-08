import React from 'react'
import { ArrowUpRight } from 'lucide-react'
import { sanitizeLinkUrl } from '../../lib/security'
import { SmartLink } from './SmartLink'

interface CtaPillProps {
  href?: string | null
  onClick?: () => void
  children: React.ReactNode
  variant?: 'light' | 'dark' | 'brand' | 'glass'
  className?: string
  icon?: React.ReactNode
}

export const CtaPill: React.FC<CtaPillProps> = ({
  href,
  onClick,
  children,
  variant = 'dark',
  className = '',
  icon,
}) => {
  const variantStyles = {
    dark: 'bg-ink text-white hover:bg-[#0052cb]',
    light: 'bg-white text-ink hover:bg-neutral-100 shadow-sm border border-neutral-200',
    brand: 'btn-shimmer-cobalt text-white',
    glass: 'bg-white/15 text-white backdrop-blur-xl hover:bg-white/25 border border-white/25',
  }

  const iconContainerStyles = {
    dark: 'bg-white text-ink',
    light: 'bg-ink text-white',
    brand: 'bg-white text-[#0052cb]',
    glass: 'bg-white text-ink',
  }

  const baseStyles = `group relative inline-flex h-12 md:h-14 items-center justify-between gap-3 md:gap-4 overflow-hidden rounded-full pl-6 pr-2 font-inter-tight text-[14px] md:text-[15px] font-semibold tracking-tight transition-all duration-500 ease-premium cursor-pointer ${variantStyles[variant]} ${className}`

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
      <SmartLink href={safeHref} className={baseStyles}>
        {innerContent}
      </SmartLink>
    )
  }

  return (
    <button onClick={onClick} type="button" className={baseStyles}>
      {innerContent}
    </button>
  )
}
