import React from 'react'
import { AlertTriangle, Info } from 'lucide-react'

export const CmsErrorBanner: React.FC<{
  title?: string
  message?: string
}> = ({
  title = 'Content Service Temporarily Unavailable',
  message = 'Live editorial content is temporarily unreachable. Please retry shortly.',
}) => (
  <div
    role="alert"
    className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6"
  >
    <div className="rounded-2xl border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/40 px-5 py-4 flex items-start gap-3 text-amber-950 dark:text-amber-100">
      <AlertTriangle className="size-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="space-y-1">
        <p className="font-bricolage text-sm font-semibold">{title}</p>
        <p className="font-inter-tight text-xs md:text-sm text-amber-900/90">{message}</p>
      </div>
    </div>
  </div>
)

export const CmsEmptyState: React.FC<{
  badge?: string
  title: string
  description: string
  action?: React.ReactNode
}> = ({ badge = 'CoVision Editorial Desk', title, description, action }) => (
  <div className="rounded-3xl border border-neutral-200/90 dark:border-[#3A506B]/85 bg-white/85 dark:bg-[#1C2541]/90 p-8 md:p-10 text-center space-y-4 shadow-sm">
    <div className="inline-flex items-center gap-2 rounded-full bg-neutral-100 dark:bg-[#1C2541] border border-neutral-200 dark:border-[#3A506B]/85 px-3.5 py-1 text-[0.6875rem] font-mono uppercase tracking-wider text-neutral-600 dark:text-slate-300">
      <Info className="size-3.5 text-[#0052cb] dark:text-slate-200" aria-hidden="true" />
      <span>{badge}</span>
    </div>
    {/* h2 (not h3): empty states replace a whole section directly under the page h1 (WCAG heading order). */}
    <h2 className="font-bricolage text-xl md:text-2xl font-bold text-ink">{title}</h2>
    <p className="mx-auto max-w-2xl font-inter-tight text-sm md:text-base text-neutral-600 dark:text-slate-300 leading-relaxed">
      {description}
    </p>
    {action ? <div className="pt-2 flex justify-center">{action}</div> : null}
  </div>
)
