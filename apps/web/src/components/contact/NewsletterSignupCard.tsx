import React, { useState } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { AlertCircle, Check, Loader2 } from 'lucide-react'
import { trackAnalyticsEvent } from '../../lib/analytics'
import { HoverArrow } from '../ui/HoverArrow'

interface NewsletterSignupCardProps {
  tone?: 'light' | 'dark'
}

const NEWSLETTER_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const NewsletterSignupCard: React.FC<NewsletterSignupCardProps> = ({
  tone = 'dark',
}) => {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [honeypotWebsite, setHoneypotWebsite] = useState('')
  const [consentAccepted, setConsentAccepted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [statusData, setStatusData] = useState<{ status: string } | null>(null)

  const isDark = tone === 'dark'

  const clearFeedback = () => {
    if (errorMsg) setErrorMsg(null)
    if (statusData) setStatusData(null)
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setErrorMsg(null)

    if (honeypotWebsite.trim().length > 0) {
      setErrorMsg('Unable to process automated submission. Please contact us directly by email.')
      return
    }
    if (!NEWSLETTER_EMAIL_REGEX.test(email.trim())) {
      setErrorMsg('Please enter a valid business email address.')
      return
    }
    if (!consentAccepted) {
      setErrorMsg('Please accept email briefing updates before subscribing.')
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          fullName: fullName.trim() || null,
          sourcePath: pathname || '/',
          topics: ['engineering', 'ai-architecture'],
          websiteUrl: honeypotWebsite.trim() || null,
          consentAccepted: true,
        }),
      })

      const json = (await response.json().catch(() => null)) as {
        ok?: boolean
        error?: { message?: string } | string
        subscription?: { id: string; status: string }
      } | null

      if (!response.ok || !json?.ok || !json.subscription) {
        const msg =
          typeof json?.error === 'string'
            ? json.error
            : json?.error?.message || 'Unable to register subscription right now.'
        setErrorMsg(msg)
        return
      }

      setStatusData({ status: json.subscription.status })
      trackAnalyticsEvent(
        'newsletter_subscribed',
        {
          page_path: pathname || '/',
          category: 'newsletter',
        },
        { dedupeKey: `nl:${json.subscription.id}` },
      )
      setEmail('')
      setFullName('')
      setHoneypotWebsite('')
      setConsentAccepted(false)
    } catch {
      setErrorMsg('Network error submitting subscription. Please retry.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className={`rounded-3xl border p-6 sm:p-8 space-y-5 ${
        isDark
          ? 'bg-[#0B132B] border-white/10 text-white'
          : 'bg-white dark:bg-[#1C2541] border-neutral-200 dark:border-[#3A506B]/85 text-ink shadow-xs'
      }`}
    >
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0052cb] dark:text-[#7CD5C7]">
          CoVision Architecture Dispatch
        </p>
        <h3 className="font-bricolage text-xl sm:text-2xl font-bold">
          Subscribe to Executive &amp; AI Briefings
        </h3>
        <p className={`text-xs sm:text-sm ${isDark ? 'text-neutral-300' : 'text-neutral-600 dark:text-slate-300'}`}>
          Receive verified insights, AI strategy perspectives, and platform release notes from CoVision Infotech.
        </p>
      </div>

      {statusData ? (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-2xl border px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm ${
            isDark
              ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-100'
              : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-500/40 text-emerald-950 dark:text-emerald-100'
          }`}
        >
          <Check
            className={`size-4 shrink-0 mt-0.5 ${
              isDark ? 'text-emerald-400' : 'text-emerald-600 dark:text-emerald-400'
            }`}
            aria-hidden="true"
          />
          <span>
            Subscription queued cleanly (status:{' '}
            <code className="font-mono font-semibold">{statusData.status}</code>). Check your inbox to complete verification.
          </span>
        </div>
      ) : null}

      {errorMsg ? (
        <div
          role="alert"
          aria-live="assertive"
          className={`rounded-2xl border px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm ${
            isDark
              ? 'bg-rose-950/70 border-rose-500/40 text-rose-100'
              : 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-500/40 text-rose-900 dark:text-rose-100'
          }`}
        >
          <AlertCircle
            className={`size-4 shrink-0 mt-0.5 ${
              isDark ? 'text-rose-400' : 'text-rose-600 dark:text-rose-400'
            }`}
            aria-hidden="true"
          />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        <div aria-hidden="true" className="hidden">
          <label htmlFor={`newsletter-website-${tone}`}>Website</label>
          <input
            id={`newsletter-website-${tone}`}
            name="websiteUrl"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypotWebsite}
            onChange={(e) => setHoneypotWebsite(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            name="fullName"
            aria-label="Your name"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value)
              clearFeedback()
            }}
            placeholder="Your name (optional)"
            className={`stripe-input rounded-xl border px-3.5 py-2.5 text-base sm:text-sm ${
              isDark
                ? 'border-white/15 bg-white/5 text-white placeholder:text-neutral-400 focus:bg-white/10'
                : 'border-neutral-300 dark:border-[#3A506B]/85 bg-[#F8FAFC] dark:bg-[#1C2541] text-ink dark:placeholder:text-slate-400'
            }`}
          />
          <input
            type="email"
            name="email"
            required
            aria-label="Work email for newsletter"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              clearFeedback()
            }}
            placeholder="you@company.com *"
            className={`stripe-input rounded-xl border px-3.5 py-2.5 text-base sm:text-sm ${
              isDark
                ? 'border-white/15 bg-white/5 text-white placeholder:text-neutral-400 focus:bg-white/10'
                : 'border-neutral-300 dark:border-[#3A506B]/85 bg-[#F8FAFC] dark:bg-[#1C2541] text-ink dark:placeholder:text-slate-400'
            }`}
          />
        </div>

        <label
          className={`flex items-start gap-2.5 text-xs cursor-pointer ${
            isDark ? 'text-neutral-300' : 'text-neutral-600 dark:text-slate-300'
          }`}
        >
          <input
            type="checkbox"
            checked={consentAccepted}
            onChange={(e) => {
              setConsentAccepted(e.target.checked)
              clearFeedback()
            }}
            className="mt-0.5 size-4 rounded border-neutral-400 text-[#0052cb] dark:text-[#7CD5C7] accent-[#0052cb] dark:accent-[#7CD5C7]"
          />
          <span>I agree to receive technical briefings from CoVision Infotech (unsubscribe anytime).</span>
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="group inline-flex items-center justify-center gap-2 rounded-full bg-[#0052cb] dark:bg-[#7CD5C7] hover:bg-[#0066ff] dark:hover:bg-[#91DFD3] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white dark:text-[#0B132B] transition-colors disabled:opacity-60 cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Subscribing...</span>
            </>
          ) : (
            <>
              <span>Subscribe to Briefings</span>
              <HoverArrow />
            </>
          )}
        </button>
      </form>
    </div>
  )
}
