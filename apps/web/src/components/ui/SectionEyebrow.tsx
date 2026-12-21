import React from 'react'

interface SectionEyebrowProps {
  number?: string
  label: string
  tone?: 'light' | 'dark'
  className?: string
}

export const SectionEyebrow: React.FC<SectionEyebrowProps> = ({
  label,
  tone = 'dark',
  className = '',
}) => {
  const isDarkTone = tone === 'dark'

  return (
    <div
      className={`inline-flex items-center gap-3 font-inter-tight text-xs md:text-[0.78125rem] uppercase tracking-[0.2em] ${
        isDarkTone ? 'text-slate-600 dark:text-slate-300' : 'text-slate-200'
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className={`h-[2px] w-7 rounded-full shrink-0 ${
          isDarkTone ? 'bg-[#0052cb] dark:bg-[#5BC0BE]' : 'bg-[#5BC0BE]'
        }`}
      />
      <span className="font-semibold tracking-[0.18em]">{label}</span>
    </div>
  )
}
