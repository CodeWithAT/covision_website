import React, { useEffect, useId, useRef, useState } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { AlertCircle, ArrowRight, Check, Info, Loader2, Mail, X } from 'lucide-react'
import { trackAnalyticsEvent } from '../../lib/analytics'
import { COOKIE_BANNER_VISIBILITY_EVENT } from '../../lib/cookie-consent'
import { MOBILE_CONTACT_BAR_EVENT } from '../layout/MobileQuickContactBar'
import { SmartLink } from '../ui/SmartLink'

interface SupportTopic {
  id: 'project' | 'demo' | 'security' | 'support'
  label: string
  answer: string
  ctaLabel: string
  ctaHref: string
}

const SUPPORT_TOPICS: SupportTopic[] = [
  {
    id: 'project',
    label: 'Software & AI delivery',
    answer:
      'Solutions Engineering reviews architecture specs, delivery timelines, and engagement scope with 1-business-day turnaround (Mon–Fri, 09:00–18:00 IST).',
    ctaLabel: 'Open Project Intake',
    ctaHref: '/contact?intent=project',
  },
  {
    id: 'demo',
    label: 'SaaS demos & pricing',
    answer:
      'Guided walkthroughs are available for Multi-Tenant CRM, Enterprise HRMS & ATS, and Wealthfound. Commercial pricing is scoped by tenant seats and modules.',
    ctaLabel: 'Request Product Demo',
    ctaHref: '/contact?intent=demo',
  },
  {
    id: 'security',
    label: 'Security & Mutual NDA',
    answer:
      'Our Security & Trust Center documents encryption, OWASP/ASVS baselines, Zoho Mail TLS transport, and privacy storage controls. Mutual NDA is available before deep dives.',
    ctaLabel: 'View Security Center',
    ctaHref: '/security',
  },
  {
    id: 'support',
    label: 'Talk to Human Support',
    answer:
      'Automated helper cannot access customer accounts or live tickets. Submit your message below or open the Client Support Desk for a specialist reply within 1 business day.',
    ctaLabel: 'Open Support Desk',
    ctaHref: '/contact?intent=support',
  },
]

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const SupportAssistantWidget: React.FC = () => {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const titleId = useId()
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const closeBtnRef = useRef<HTMLButtonElement | null>(null)

  const [mounted, setMounted] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [cookieBarVisible, setCookieBarVisible] = useState(false)
  const [mobileBarVisible, setMobileBarVisible] = useState(false)
  const [selectedTopicId, setSelectedTopicId] = useState<SupportTopic['id']>('project')
  const [showHandoffForm, setShowHandoffForm] = useState(false)

  const [fullName, setFullName] = useState('')
  const [workEmail, setWorkEmail] = useState('')
  const [message, setMessage] = useState('')
  const [consentAccepted, setConsentAccepted] = useState(false)
  const [websiteUrl, setWebsiteUrl] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submittedRef, setSubmittedRef] = useState<string | null>(null)

  const isSuppressedRoute =
    pathname === '/contact' ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/preview')

  useEffect(() => {
    const syncChromeState = () => {
      setMounted(true)
      setCookieBarVisible(document.body.dataset.cookieBarVisible === 'true')
      setMobileBarVisible(document.body.dataset.mobileContactBarVisible === 'true')
    }
    const raf = window.requestAnimationFrame(syncChromeState)
    window.addEventListener(COOKIE_BANNER_VISIBILITY_EVENT, syncChromeState)
    window.addEventListener(MOBILE_CONTACT_BAR_EVENT, syncChromeState)
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener(COOKIE_BANNER_VISIBILITY_EVENT, syncChromeState)
      window.removeEventListener(MOBILE_CONTACT_BAR_EVENT, syncChromeState)
    }
  }, [])

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false)
        triggerRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    const raf = window.requestAnimationFrame(() => closeBtnRef.current?.focus())
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen])

  if (!mounted || isSuppressedRoute || cookieBarVisible) {
    return null
  }

  const activeTopic =
    SUPPORT_TOPICS.find((t) => t.id === selectedTopicId) ?? SUPPORT_TOPICS[0]

  const bottomOffsetClass = mobileBarVisible ? 'bottom-20 lg:bottom-5' : 'bottom-5'

  const toggleOpen = () => {
    const next = !isOpen
    setIsOpen(next)
    if (next) {
      trackAnalyticsEvent('cta_clicked', {
        cta_location: 'support_assistant_open',
        page_path: pathname || '/',
      })
    }
  }

  const handleHandoffSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)
    const cleanName = fullName.trim()
    const cleanEmail = workEmail.trim()
    const cleanMsg = message.trim()

    if (cleanName.length < 2) {
      setSubmitError('Please enter your name (at least 2 characters).')
      return
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setSubmitError('Please enter a valid work email address.')
      return
    }
    if (cleanMsg.length < 10) {
      setSubmitError('Please enter a brief note (at least 10 characters).')
      return
    }
    if (!consentAccepted) {
      setSubmitError('Please confirm consent to send your message to human support.')
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: cleanName,
          workEmail: cleanEmail,
          serviceInterest: '[Support] Automated Assistant Human Handoff',
          message: cleanMsg,
          consentAccepted: true,
          sourcePath: pathname || '/',
          websiteUrl,
        }),
      })
      const data = (await response.json().catch(() => ({}))) as {
        lead?: { referenceCode?: string }
        error?: { message?: string }
      }
      if (!response.ok || !data.lead?.referenceCode) {
        setSubmitError(
          data.error?.message ||
            'Unable to send request right now. Email contact@covisioninfotech.com directly.',
        )
        return
      }
      setSubmittedRef(data.lead.referenceCode)
      trackAnalyticsEvent('lead_form_submitted', {
        intent: 'support',
        cta_location: 'support_assistant_handoff',
        page_path: pathname || '/',
      })
      setFullName('')
      setWorkEmail('')
      setMessage('')
    } catch {
      setSubmitError(
        'Network error while contacting support desk. Please email contact@covisioninfotech.com.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className={`fixed right-4 sm:right-5 ${bottomOffsetClass} z-30 flex flex-col items-end gap-2.5 font-inter-tight`}
    >
      {isOpen ? (
        <div
          id="covision-support-assistant-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-slate-200/95 dark:border-[#3A506B] bg-white/95 dark:bg-[#1C2541]/95 backdrop-blur-xl shadow-2xl overflow-hidden"
        >
          <div className="bg-[#0A1628] dark:bg-[#0B132B] px-4 py-3.5 text-white border-b border-slate-800/80 flex items-start justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/20 px-2.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-[#7CD5C7]">
                <Info className="size-3 shrink-0" aria-hidden="true" />
                <span>Automated Guide · Not a Human Agent</span>
              </div>
              <h2 id={titleId} className="text-sm font-bold tracking-tight text-white">
                CoVision Quick Support Guide
              </h2>
              <p className="text-[0.72rem] leading-relaxed text-slate-300">
                Instant scripted guidance below. Human engineers respond via email within 1
                business day (Mon–Fri, IST).
              </p>
            </div>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={() => {
                setIsOpen(false)
                triggerRef.current?.focus()
              }}
              aria-label="Close support guide"
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          <div className="p-4 space-y-3.5 max-h-[65vh] overflow-y-auto">
            {!showHandoffForm ? (
              <>
                <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Common topics">
                  {SUPPORT_TOPICS.map((topic) => {
                    const active = topic.id === selectedTopicId
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => {
                          setSelectedTopicId(topic.id)
                          if (topic.id === 'support') {
                            setShowHandoffForm(false)
                          }
                        }}
                        className={`text-left rounded-lg border px-2.5 py-2 text-[0.73rem] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-[#0052cb] dark:border-[#7CD5C7] bg-[#0052cb]/8 dark:bg-[#7CD5C7]/12 text-[#0052cb] dark:text-[#7CD5C7] font-semibold'
                            : 'border-slate-200 dark:border-[#3A506B] text-[#0A1628] dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-500'
                        }`}
                      >
                        {topic.label}
                      </button>
                    )
                  })}
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-[#3A506B]/85 bg-[#F8FAFC] dark:bg-[#0B132B] p-3.5 space-y-2.5">
                  <div className="text-[0.66rem] font-mono uppercase tracking-[0.14em] text-slate-500 dark:text-slate-300">
                    Automated Response
                  </div>
                  <p className="text-xs leading-relaxed text-[#0A1628] dark:text-slate-200">
                    {activeTopic.answer}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <SmartLink
                      href={activeTopic.ctaHref}
                      onClick={() => setIsOpen(false)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#0052cb] hover:bg-[#003da8] text-white dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] dark:text-[#0B132B] px-3 py-1.5 text-xs font-semibold transition-colors"
                    >
                      <span>{activeTopic.ctaLabel}</span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </SmartLink>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedRef(null)
                        setSubmitError(null)
                        setShowHandoffForm(true)
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-[#3A506B] px-2.5 py-1.5 text-xs font-semibold text-[#0A1628] dark:text-slate-200 hover:border-[#0052cb] dark:hover:border-[#7CD5C7] transition-colors cursor-pointer"
                    >
                      <Mail className="size-3.5" aria-hidden="true" />
                      <span>Message Human Team</span>
                    </button>
                  </div>
                </div>
              </>
            ) : submittedRef ? (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-700/50 bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                  <Check className="size-4 shrink-0" aria-hidden="true" />
                  <span>Routed to Human Client Support ({submittedRef})</span>
                </div>
                <p className="text-xs leading-relaxed text-emerald-900/90 dark:text-emerald-200/90">
                  A human specialist will reply to your work email within 1 business day. No
                  automated chatbot Follow-ups will be sent.
                </p>
                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowHandoffForm(false)
                      setSubmittedRef(null)
                    }}
                    className="text-xs font-semibold text-[#0052cb] dark:text-[#7CD5C7] hover:underline cursor-pointer"
                  >
                    Back to topics
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={(e) => void handleHandoffSubmit(e)} className="space-y-2.5" noValidate>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0A1628] dark:text-white">
                    Hand off to Human Specialist
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowHandoffForm(false)}
                    className="text-[0.72rem] font-semibold text-[#0052cb] dark:text-[#7CD5C7] hover:underline cursor-pointer"
                  >
                    Back
                  </button>
                </div>

                {submitError ? (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 dark:border-red-700/60 bg-red-50 dark:bg-red-950/40 px-2.5 py-2 text-[0.73rem] text-red-800 dark:text-red-200 flex items-start gap-1.5"
                  >
                    <AlertCircle className="size-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{submitError}</span>
                  </div>
                ) : null}

                <input
                  type="text"
                  name="websiteUrl"
                  tabIndex={-1}
                  autoComplete="off"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  className="hidden"
                  aria-hidden="true"
                />

                <div>
                  <label htmlFor="support-widget-name" className="sr-only">
                    Full name
                  </label>
                  <input
                    id="support-widget-name"
                    type="text"
                    required
                    placeholder="Your name *"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] px-2.5 py-1.5 text-xs text-[#0A1628] dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400"
                  />
                </div>

                <div>
                  <label htmlFor="support-widget-email" className="sr-only">
                    Work email
                  </label>
                  <input
                    id="support-widget-email"
                    type="email"
                    required
                    placeholder="Work email *"
                    value={workEmail}
                    onChange={(e) => setWorkEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] px-2.5 py-1.5 text-xs text-[#0A1628] dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400"
                  />
                </div>

                <div>
                  <label htmlFor="support-widget-message" className="sr-only">
                    How can our human team help?
                  </label>
                  <textarea
                    id="support-widget-message"
                    required
                    rows={3}
                    placeholder="Briefly describe your request for our human team *"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-[#3A506B] bg-[#F8FAFC] dark:bg-[#0B132B] px-2.5 py-1.5 text-xs text-[#0A1628] dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 resize-none"
                  />
                </div>

                <label className="flex items-start gap-2 text-[0.72rem] leading-snug text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 dark:border-[#3A506B]"
                  />
                  <span>
                    Send to CoVision Human Support per our{' '}
                    <SmartLink
                      href="/legal/privacy-policy"
                      onClick={() => setIsOpen(false)}
                      className="underline text-[#0052cb] dark:text-[#7CD5C7]"
                    >
                      Privacy Policy
                    </SmartLink>
                    .
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0052cb] hover:bg-[#003da8] disabled:opacity-60 text-white dark:bg-[#7CD5C7] dark:hover:bg-[#91DFD3] dark:text-[#0B132B] px-3 py-2 text-xs font-semibold transition-colors cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Mail className="size-3.5" aria-hidden="true" />
                  )}
                  <span>{submitting ? 'Routing to human team…' : 'Send to Human Support'}</span>
                </button>
              </form>
            )}

            <div className="pt-1 border-t border-slate-200/80 dark:border-[#3A506B]/70 flex items-center justify-between text-[0.68rem] text-slate-500 dark:text-slate-300">
              <span>Direct: contact@covisioninfotech.com</span>
              <SmartLink
                href="/contact?intent=support"
                onClick={() => setIsOpen(false)}
                className="font-semibold text-[#0052cb] dark:text-[#7CD5C7] hover:underline"
              >
                Full form
              </SmartLink>
            </div>
          </div>
        </div>
      ) : null}

      <button
        ref={triggerRef}
        type="button"
        onClick={toggleOpen}
        aria-label={isOpen ? 'Close support assistant' : 'Open automated support guide'}
        aria-expanded={isOpen}
        aria-controls={isOpen ? 'covision-support-assistant-dialog' : undefined}
        title="Support Guide (Automated Helper · Not Live Chat)"
        className="size-11 rounded-full border border-slate-300/90 dark:border-[#3A506B] bg-white/95 dark:bg-[#1C2541]/95 hover:border-[#0052cb] dark:hover:border-[#7CD5C7] text-[#0A1628] dark:text-white shadow-[0_8px_24px_-6px_rgba(10,22,40,0.2)] backdrop-blur-md inline-flex items-center justify-center transition-colors cursor-pointer"
      >
        {isOpen ? (
          <X className="size-4" aria-hidden="true" />
        ) : (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-4.5"
            aria-hidden="true"
          >
            <path d="M21 12a8 8 0 0 1-8 8H5l-2 2v-6a8 8 0 1 1 18-4Z" />
            <circle cx="9" cy="12" r="0.8" fill="currentColor" />
            <circle cx="12" cy="12" r="0.8" fill="currentColor" />
            <circle cx="15" cy="12" r="0.8" fill="currentColor" />
          </svg>
        )}
      </button>
    </div>
  )
}
