import React from 'react'

interface SectionEyebrowProps {
  number?: string
  label: string
  tone?: 'light' | 'dark'
  className?: string
  /** Render as a real `h2` (identical look) when the eyebrow is the only heading of its section (WCAG heading order). */
  as?: 'div' | 'h2'
}

export const SectionEyebrow: React.FC<SectionEyebrowProps> = ({
  label,
  tone = 'dark',
  className = '',
  as: Tag = 'div',
}) => {
  const isDarkTone = tone === 'dark'

  return (
    <Tag
      className={`inline-flex items-center gap-3 font-inter-tight text-xs md:text-[0.78125rem] uppercase tracking-[0.2em] ${
        isDarkTone ? 'text-slate-600 dark:text-slate-300' : 'text-slate-200'
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className={`h-[2px] w-7 rounded-full shrink-0 ${
          isDarkTone ? 'bg-[#0052cb] dark:bg-[#7CD5C7]' : 'bg-[#7CD5C7]'
        }`}
      />
      <span className="font-semibold tracking-[0.18em]">{label}</span>
    </Tag>
  )
}
