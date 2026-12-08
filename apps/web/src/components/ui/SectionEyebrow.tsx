import React from 'react'

interface SectionEyebrowProps {
  number?: string
  label: string
  tone?: 'light' | 'dark'
  className?: string
}

export const SectionEyebrow: React.FC<SectionEyebrowProps> = ({
  number,
  label,
  tone = 'dark',
  className = '',
}) => {
  const isDarkTone = tone === 'dark'

  return (
    <div
      className={`flex items-center gap-3 md:gap-4 font-inter-tight text-xs md:text-[13px] uppercase tracking-[0.22em] ${
        isDarkTone ? 'text-neutral-500' : 'text-white/70'
      } ${className}`}
    >
      {number ? (
        <span className="tabular-nums text-[#0052cb] font-semibold">({number})</span>
      ) : null}
      <span
        aria-hidden="true"
        className={`h-px w-8 md:w-14 shrink-0 ${
          isDarkTone ? 'bg-neutral-300' : 'bg-white/30'
        }`}
      />
      <span className="font-semibold tracking-[0.2em]">{label}</span>
    </div>
  )
}
