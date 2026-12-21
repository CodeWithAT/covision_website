import React from 'react'

interface HoverArrowProps {
  className?: string
  strokeWidth?: number
}

/**
 * Stripe-inspired inline micro-interaction arrow:
 * requires parent container to carry Tailwind's `group` class so hovering
 * extends the horizontal stem while shifting the chevron head forward.
 */
export const HoverArrow: React.FC<HoverArrowProps> = ({
  className = '',
  strokeWidth = 1.75,
}) => {
  return (
    <svg
      aria-hidden="true"
      width="12"
      height="10"
      viewBox="0 0 12 10"
      fill="none"
      className={`inline-block shrink-0 overflow-visible w-[0.75rem] h-[0.625rem] ${className}`}
    >
      <path
        d="M1 5H9.5"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        className="opacity-0 -translate-x-1.5 transition-all duration-200 ease-premium group-hover:opacity-100 group-hover:translate-x-0"
      />
      <path
        d="M5.5 1.5L9 5L5.5 8.5"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="transition-transform duration-200 ease-premium group-hover:translate-x-1"
      />
    </svg>
  )
}
