import React, { useEffect } from 'react'
import { ArrowRight, CheckCircle2, Layers, X } from 'lucide-react'
import type { ServiceDto } from '@covision/shared'
import { LexicalRenderer } from '../LexicalRenderer'
import { filterPublicTechnologies, sanitizePublicClaimText } from '../../lib/credibility-governance'
import { getServicePageStandard } from '../../lib/service-page-standard'
import { SmartLink } from '../ui/SmartLink'

interface ServiceDetailModalProps {
  service: ServiceDto | null
  publicMediaBaseUrl?: string
  onClose: () => void
}

export const ServiceDetailModal: React.FC<ServiceDetailModalProps> = ({
  service,
  onClose,
}) => {
  useEffect(() => {
    if (!service) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [service, onClose])

  if (!service) return null

  const techs = filterPublicTechnologies(service.technologies).filter(
    (t): t is Exclude<typeof t, string | number> => Boolean(t) && typeof t === 'object',
  )

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-modal-title"
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-slate-900/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-white dark:bg-[#1C2541] rounded-3xl shadow-2xl border border-blue-100 dark:border-[#3A506B]/85 overflow-hidden z-10 my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Original Blue-to-White Gradient Header */}
        <div className="bg-gradient-to-r from-blue-50/90 via-white to-blue-50/60 dark:from-[#1C2541] dark:via-[#1C2541] dark:to-[#1C2541] p-6 sm:p-8 border-b border-blue-100 dark:border-[#3A506B]/85 relative">
          <button
            type="button"
            aria-label="Close service dossier"
            onClick={onClose}
            className="absolute top-6 right-6 p-2 rounded-full bg-white dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 text-slate-500 dark:text-slate-300 hover:text-slate-800 dark:hover:text-[#7CD5C7] hover:bg-slate-50 dark:hover:bg-[#3A506B] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0052cb]/10 dark:bg-[#3A506B]/45 text-[#0052cb] dark:text-slate-300 text-xs font-mono font-bold uppercase tracking-wider mb-3">
            <Layers className="size-3.5" aria-hidden="true" />
            <span>Practice {service.serviceNumber || '01'} • Enterprise Practice</span>
          </div>

          <h2
            id="service-modal-title"
            className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-bricolage pr-10"
          >
            {service.title}
          </h2>
          {service.tagline ? (
            <p className="mt-2 text-slate-700 dark:text-slate-300 font-semibold text-sm sm:text-base font-inter-tight">
              {sanitizePublicClaimText(service.tagline)}
            </p>
          ) : null}
        </div>

        {/* Scrollable Body */}
        <div className="p-6 sm:p-8 space-y-6 max-h-[64vh] overflow-y-auto font-inter-tight">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2 font-mono">
              Executive Overview &amp; Philosophy
            </h3>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed text-sm sm:text-base">
              {sanitizePublicClaimText(service.summary)}
            </p>
          </div>

          {service.deliverables && service.deliverables.length > 0 ? (
            <div className="bg-slate-50 dark:bg-[#1C2541] rounded-2xl p-5 border border-slate-200 dark:border-[#3A506B]/85">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-200 mb-3">
                Core Engineering Deliverables
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {service.deliverables.map((deliv, idx) => (
                  <div
                    key={`${deliv.label}-${idx}`}
                    className="p-3.5 rounded-xl bg-white dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 space-y-1"
                  >
                    <div className="flex items-center gap-1.5 font-bold text-sm text-slate-900 dark:text-white">
                      <CheckCircle2 className="size-4 text-[#0052cb] dark:text-slate-200 shrink-0" aria-hidden="true" />
                      <span>{sanitizePublicClaimText(deliv.label)}</span>
                    </div>
                    {deliv.detail ? (
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{sanitizePublicClaimText(deliv.detail)}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {service.detailedModalBody ? (
            <div className="bg-slate-50 dark:bg-[#1C2541] rounded-2xl p-5 border border-slate-200 dark:border-[#3A506B]/85 space-y-2">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-200">
                Implementation Blueprint
              </h3>
              <LexicalRenderer content={service.detailedModalBody} />
            </div>
          ) : null}

          {techs.length > 0 ? (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2 font-mono">
                Core Technologies &amp; Frameworks
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {techs.map((t) => (
                  <span
                    key={t.slug}
                    className="px-2.5 py-1 rounded-md bg-blue-50/70 dark:bg-[#3A506B]/45 text-xs font-medium text-[#0052cb] dark:text-slate-300 border border-blue-100 dark:border-[#3A506B]/85"
                  >
                    {t.name}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* Sticky Bottom Footer Bar matching Original ServiceDetailModal */}
        <div className="p-5 sm:px-8 sm:py-5 bg-slate-50 dark:bg-[#0B132B] border-t border-slate-200 dark:border-[#3A506B]/85 flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-inter-tight">
          <p className="text-xs text-slate-500 dark:text-slate-300">
            Includes enterprise architecture review &amp; NDA execution prior to kickoff.
          </p>
          <SmartLink
            href={`/contact?intent=${getServicePageStandard(service.slug).nextStep.intent}&service=${encodeURIComponent(service.title)}`}
            onClick={onClose}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#0052cb] hover:bg-[#003da8] text-white dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] dark:text-[#0B132B] text-xs sm:text-sm font-bold shadow-md shadow-blue-600/20 dark:shadow-none transition-all shrink-0"
          >
            <span>Request Scope for this Service</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </SmartLink>
        </div>
      </div>
    </div>
  )
}
