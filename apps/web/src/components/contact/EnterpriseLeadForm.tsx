import React, { useMemo, useRef, useState } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Clock,
  Handshake,
  LifeBuoy,
  Loader2,
  Presentation,
  Send,
  ShieldCheck,
} from 'lucide-react'
import type { SaaSProductDto, ServiceDto } from '@covision/shared'
import { trackAnalyticsEvent } from '../../lib/analytics'

export type LeadIntent = 'project' | 'demo' | 'technical' | 'partner' | 'support'
type InvalidLeadField = 'fullName' | 'workEmail' | 'company' | 'message' | 'consentAccepted' | null
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function normalizeLeadIntent(raw?: string | null): LeadIntent {
  const clean = (raw || '').trim().toLowerCase()
  if (clean === 'demo' || clean === 'product') return 'demo'
  if (clean === 'technical' || clean === 'security') return 'technical'
  if (clean === 'partner' || clean === 'partnership') return 'partner'
  if (clean === 'support' || clean === 'help') return 'support'
  return 'project'
}

const PRODUCT_SLUG_TO_NAME: Record<string, string> = {
  cocommerce: 'CoCommerce™',
  'cogniflow-ai': 'CogniFlow AI™',
  'coedge-fabric': 'CoEdge Fabric™',
  'coui-studio': 'CoVision Lattice Studio™',
  'datapulse-bi': 'DataPulse BI™',
}

interface IntentConfig {
  id: LeadIntent
  shortLabel: string
  heading: string
  deskName: string
  responseSla: string
  submitLabel: string
  messageLabel: string
  messagePlaceholder: string
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>
}

const INTENT_CONFIGS: IntentConfig[] = [
  {
    id: 'project',
    shortLabel: 'Discuss a project',
    heading: 'Discuss a Software or AI Project',
    deskName: 'Solutions Engineering Desk',
    responseSla: 'Within 1 business day (Mon–Fri, 09:00–18:00 IST / UTC+5:30; EU & US overlap)',
    submitLabel: 'Submit Engineering Inquiry',
    messageLabel: 'Project Summary & Objectives *',
    messagePlaceholder:
      'Describe the business problem, target systems, key milestones, or technical goals you want to discuss...',
    icon: Briefcase,
  },
  {
    id: 'demo',
    shortLabel: 'Request a demo',
    heading: 'Request a Guided Product Demo',
    deskName: 'Product Specialists Desk',
    responseSla: 'Within 1 business day with tailored walkthrough agenda & calendar invite',
    submitLabel: 'Request Product Demo',
    messageLabel: 'Target Use Case & Walkthrough Goals *',
    messagePlaceholder:
      'Tell us which workflows, integrations, or team roles you would like to see during the live walkthrough...',
    icon: Presentation,
  },
  {
    id: 'technical',
    shortLabel: 'Technical / security',
    heading: 'Request Technical & Security Information',
    deskName: 'Architecture & Security Desk',
    responseSla: 'Within 1 business day with requested specifications or mutual NDA options',
    submitLabel: 'Request Technical Information',
    messageLabel: 'Specific Questions or Review Scope *',
    messagePlaceholder:
      'Share your architecture review questions, hosting constraints, data residency requirements, or security checklist...',
    icon: ShieldCheck,
  },
  {
    id: 'partner',
    shortLabel: 'Partner with us',
    heading: 'Explore a CoVision Partnership',
    deskName: 'Partnerships & Ecosystem Desk',
    responseSla: 'Within 2 business days for initial partner alignment conversation',
    submitLabel: 'Submit Partnership Inquiry',
    messageLabel: 'Collaboration Idea & Mutual Fit *',
    messagePlaceholder:
      'Outline your market focus, co-delivery or integration concept, and how our teams could collaborate...',
    icon: Handshake,
  },
  {
    id: 'support',
    shortLabel: 'Get support',
    heading: 'Contact Product & Client Support',
    deskName: 'Client Support Queue',
    responseSla: 'Within 1 business day; production-impacting issues are flagged for priority triage',
    submitLabel: 'Submit Support Request',
    messageLabel: 'Issue Details & Steps Observed *',
    messagePlaceholder:
      'Describe what happened, affected environment or module, and any error codes or timestamps...',
    icon: LifeBuoy,
  },
]

interface EnterpriseLeadFormProps {
  services?: ServiceDto[]
  products?: SaaSProductDto[]
  defaultIntent?: LeadIntent
  defaultProduct?: string
  defaultService?: string
  defaultEmail?: string
  heading?: string
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `lead-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export const EnterpriseLeadForm: React.FC<EnterpriseLeadFormProps> = ({
  services = [],
  products = [],
  defaultIntent = 'project',
  defaultProduct = '',
  defaultService = '',
  defaultEmail = '',
  heading,
}) => {
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  const resolvedDefaultProduct =
    PRODUCT_SLUG_TO_NAME[defaultProduct.trim().toLowerCase()] ||
    defaultProduct.trim() ||
    (defaultIntent === 'demo' && defaultService ? defaultService : '')

  const [intent, setIntent] = useState<LeadIntent>(defaultIntent)
  const [fullName, setFullName] = useState('')
  const [workEmail, setWorkEmail] = useState(defaultEmail)
  const [phone, setPhone] = useState('')
  const [company, setCompany] = useState('')

  // Intent-specific structured fields (Roadmap Section 14)
  const [serviceInterest, setServiceInterest] = useState(defaultService)
  const [timeline, setTimeline] = useState('')
  const [budgetRange, setBudgetRange] = useState('')
  const [selectedProduct, setSelectedProduct] = useState(resolvedDefaultProduct)
  const [meetingWindow, setMeetingWindow] = useState('')
  const [technicalTopic, setTechnicalTopic] = useState('')
  const [requestedDoc, setRequestedDoc] = useState('')
  const [partnerType, setPartnerType] = useState('')
  const [geography, setGeography] = useState('')
  const [supportCategory, setSupportCategory] = useState('')
  const [supportImpact, setSupportImpact] = useState('')

  const [message, setMessage] = useState('')
  const [honeypotWebsite, setHoneypotWebsite] = useState('')
  const [consentAccepted, setConsentAccepted] = useState(false)
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => generateIdempotencyKey())

  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [invalidField, setInvalidField] = useState<InvalidLeadField>(null)
  const alertBannerRef = useRef<HTMLDivElement | null>(null)
  const statusBannerRef = useRef<HTMLDivElement | null>(null)
  const [successData, setSuccessData] = useState<{
    referenceCode: string
    status: string
    replayed: boolean
    deskName: string
    responseSla: string
  } | null>(null)

  const activeConfig =
    INTENT_CONFIGS.find((cfg) => cfg.id === intent) ?? INTENT_CONFIGS[0]

  const serviceOptions = useMemo(() => {
    const names = services.map((s) => s.title).filter(Boolean)
    const extras = [
      'AI & Automation Practice',
      'Custom Software Engineering',
      'SaaS Platform Architecture',
      'General Architecture Scoping',
    ]
    return Array.from(new Set([...names, ...extras]))
  }, [services])

  const productOptions = useMemo(() => {
    const cmsNames = products.map((p) => p.name).filter(Boolean)
    const defaults = Object.values(PRODUCT_SLUG_TO_NAME)
    return Array.from(new Set([...cmsNames, ...defaults, 'Full CoVision SaaS Suite']))
  }, [products])

  const handleFieldChange = () => {
    if (errorMsg) setErrorMsg(null)
    if (invalidField) setInvalidField(null)
    if (successData) setSuccessData(null)
  }

  const handleIntentChange = (nextIntent: LeadIntent) => {
    setIntent(nextIntent)
    trackAnalyticsEvent('lead_intent_selected', { intent: nextIntent })
    if (errorMsg) setErrorMsg(null)
    if (invalidField) setInvalidField(null)
    if (successData) setSuccessData(null)
  }

  const failValidation = (messageText: string, field: InvalidLeadField = null) => {
    setErrorMsg(messageText)
    setInvalidField(field)
    trackAnalyticsEvent('lead_form_validation_error', {
      intent,
      field: field || 'server_rejected',
    })
    if (typeof window !== 'undefined') {
      requestAnimationFrame(() => {
        alertBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      })
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setErrorMsg(null)
    setInvalidField(null)

    // Silent anti-spam honeypot check
    if (honeypotWebsite.trim().length > 0) {
      failValidation('Unable to process automated submission. Please contact us directly by email.')
      return
    }

    if (fullName.trim().length < 2) {
      failValidation('Please enter your full name (at least 2 characters).', 'fullName')
      return
    }
    if (!EMAIL_REGEX.test(workEmail.trim())) {
      failValidation('Please enter a valid business email address.', 'workEmail')
      return
    }
    if (intent === 'partner' && company.trim().length < 2) {
      failValidation('Please enter your organisation name for partnership enquiries.', 'company')
      return
    }
    if (message.trim().length < 10) {
      failValidation(
        'Please provide at least 10 characters so our team can route your request accurately.',
        'message',
      )
      return
    }
    if (!consentAccepted) {
      failValidation(
        'Please confirm consent so our team can store and respond to your enquiry.',
        'consentAccepted',
      )
      return
    }

    // Compose clean structured metadata so every Section 14 field persists cleanly in PostgreSQL + outbox
    const metaPairs: string[] = [`Intent: ${activeConfig.shortLabel}`]
    let computedServiceInterest = serviceInterest.trim()
    let computedBudgetSlot = budgetRange.trim()

    if (intent === 'project') {
      computedServiceInterest = `[Project] ${serviceInterest.trim() || 'General Software / AI Project'}`
      if (timeline) metaPairs.push(`Expected Timeline: ${timeline}`)
      if (budgetRange) metaPairs.push(`Budget Range: ${budgetRange}`)
    } else if (intent === 'demo') {
      const prod = selectedProduct.trim() || serviceInterest.trim() || 'Full CoVision SaaS Suite'
      computedServiceInterest = `[Demo] ${prod}`
      computedBudgetSlot = meetingWindow.trim() || 'Flexible calendar slot'
      metaPairs.push(`Product: ${prod}`)
      if (meetingWindow) metaPairs.push(`Preferred Meeting Window: ${meetingWindow}`)
    } else if (intent === 'technical') {
      const topic = technicalTopic.trim() || 'Architecture & Security Overview'
      computedServiceInterest = `[Technical Review] ${topic}`
      computedBudgetSlot = requestedDoc.trim() || 'Technical Q&A'
      metaPairs.push(`Review Topic: ${topic}`)
      if (requestedDoc) metaPairs.push(`Requested Document: ${requestedDoc}`)
    } else if (intent === 'partner') {
      const pType = partnerType.trim() || 'Ecosystem Partnership'
      computedServiceInterest = `[Partnership] ${pType}`
      computedBudgetSlot = geography.trim() || 'Multi-Region'
      metaPairs.push(`Partner Type: ${pType}`)
      if (geography) metaPairs.push(`Geography: ${geography}`)
    } else if (intent === 'support') {
      const prod = selectedProduct.trim() || serviceInterest.trim() || 'Existing Platform / Service'
      computedServiceInterest = `[Support] ${prod}${supportCategory ? ` — ${supportCategory}` : ''}`
      computedBudgetSlot = supportImpact.trim() || 'Standard Priority'
      metaPairs.push(`Product/Service: ${prod}`)
      if (supportCategory) metaPairs.push(`Category: ${supportCategory}`)
      if (supportImpact) metaPairs.push(`Impact: ${supportImpact}`)
    }

    const structuredMessage = `[${metaPairs.join(' | ')}]\n\n${message.trim()}`.slice(0, 5000)

    setSubmitting(true)
    try {
      const searchParams =
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null

      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify({
          fullName: fullName.trim(),
          workEmail: workEmail.trim(),
          phone: phone.trim() || null,
          company: company.trim() || null,
          serviceInterest: computedServiceInterest.slice(0, 160) || null,
          budgetRange: computedBudgetSlot.slice(0, 80) || null,
          message: structuredMessage,
          sourcePath: pathname || '/contact',
          referrerUrl:
            typeof document !== 'undefined' && document.referrer ? document.referrer : null,
          utmSource: searchParams?.get('utm_source') || null,
          utmMedium: searchParams?.get('utm_medium') || null,
          utmCampaign: searchParams?.get('utm_campaign') || null,
          consentAccepted: true,
        }),
      })

      const json = (await response.json().catch(() => null)) as {
        ok?: boolean
        replayed?: boolean
        error?: { message?: string; details?: Array<{ path?: string; message?: string }> } | string
        lead?: { referenceCode: string; status: string }
      } | null

      if (!response.ok || !json?.ok || !json.lead) {
        const firstDetail =
          typeof json?.error === 'object' && Array.isArray(json.error?.details)
            ? json.error.details[0]?.message
            : null
        const baseMsg =
          typeof json?.error === 'string'
            ? json.error
            : json?.error?.message ||
              (response.status === 429
                ? 'Too many enquiries submitted recently. Please wait before retrying.'
                : 'Unable to submit enquiry. Please verify your entries and try again.')
        failValidation(firstDetail ? `${baseMsg} (${firstDetail})` : baseMsg)
        return
      }

      setSuccessData({
        referenceCode: json.lead.referenceCode,
        status: json.lead.status,
        replayed: Boolean(json.replayed),
        deskName: activeConfig.deskName,
        responseSla: activeConfig.responseSla,
      })

      trackAnalyticsEvent('lead_form_submitted', {
        intent,
        product_slug:
          (intent === 'demo' || intent === 'support') && selectedProduct
            ? selectedProduct
            : undefined,
        replayed: Boolean(json.replayed),
      })

      if (typeof window !== 'undefined') {
        requestAnimationFrame(() => {
          statusBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        })
      }

      import('canvas-confetti')
        .then(({ default: confetti }) => {
          if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            confetti({ particleCount: 40, spread: 55, origin: { y: 0.7 } })
          }
        })
        .catch(() => {})

      setFullName('')
      setWorkEmail('')
      setPhone('')
      setCompany('')
      setTimeline('')
      setBudgetRange('')
      setMeetingWindow('')
      setTechnicalTopic('')
      setRequestedDoc('')
      setPartnerType('')
      setGeography('')
      setSupportCategory('')
      setSupportImpact('')
      setMessage('')
      setHoneypotWebsite('')
      setConsentAccepted(false)
      setInvalidField(null)
      setIdempotencyKey(generateIdempotencyKey())
    } catch {
      failValidation('Network error submitting enquiry. Your input has been preserved for retry.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="rounded-3xl bg-white stripe-card p-6 sm:p-8 md:p-10 space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#0052cb] font-bold">
            <ShieldCheck className="size-4" aria-hidden="true" />
            <span>Confidential • Routed by Intent</span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-500">
            <Clock className="size-3.5 text-[#0052cb]" aria-hidden="true" />
            <span>Reply within 1 business day</span>
          </span>
        </div>

        <h2 className="font-bricolage text-2xl sm:text-3xl font-extrabold text-ink">
          {intent === 'project' && heading ? heading : activeConfig.heading}
        </h2>

        {/* 5-Intent Visitor Route Switcher (Roadmap Section 14) */}
        <div
          role="tablist"
          aria-label="Select enquiry intent"
          className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-[#F8FAFC] border border-slate-200/90"
        >
          {INTENT_CONFIGS.map((cfg) => {
            const Icon = cfg.icon
            const isSelected = intent === cfg.id
            return (
              <button
                key={cfg.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleIntentChange(cfg.id)}
                className={`relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  isSelected ? 'text-white' : 'text-slate-600 hover:text-[#0A1628]'
                }`}
              >
                {isSelected ? (
                  <motion.span
                    layoutId="lead-intent-pill"
                    transition={{ duration: 0.18 }}
                    className="absolute inset-0 rounded-xl bg-[#0052cb] shadow-xs"
                  />
                ) : null}
                <Icon className="relative z-10 size-3.5 shrink-0" aria-hidden="true" />
                <span className="relative z-10">{cfg.shortLabel}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Signature subtle divider */}
      <div
        aria-hidden="true"
        className="w-full h-2 opacity-60"
        style={{
          backgroundImage:
            'radial-gradient(circle, rgba(14, 17, 22, 0.25) 0.9px, transparent 0.9px)',
          backgroundSize: '6px 100%',
          maskImage:
            'linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)',
        }}
      />

      {successData ? (
        <div
          ref={statusBannerRef}
          role="status"
          aria-live="polite"
          className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 space-y-2 text-emerald-950"
        >
          <div className="flex items-center gap-2 font-bricolage font-bold text-base">
            <CheckCircle2 className="size-5 text-emerald-600 shrink-0" aria-hidden="true" />
            <span>Enquiry Received — Reference {successData.referenceCode}</span>
          </div>
          <p className="text-xs sm:text-sm text-emerald-900 leading-relaxed">
            Routed to <strong className="font-semibold">{successData.deskName}</strong>. Please keep
            reference code{' '}
            <code className="font-mono font-semibold">{successData.referenceCode}</code> for follow-up.{' '}
            Expected response: <strong className="font-semibold">{successData.responseSla}</strong>.
          </p>
        </div>
      ) : null}

      {errorMsg ? (
        <div
          ref={alertBannerRef}
          role="alert"
          aria-live="assertive"
          className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-2.5 text-rose-900 text-xs sm:text-sm"
        >
          <AlertCircle className="size-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {/* Silent anti-spam honeypot field */}
        <div aria-hidden="true" className="hidden">
          <label htmlFor="lead-website-url">Website</label>
          <input
            id="lead-website-url"
            name="websiteUrl"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypotWebsite}
            onChange={(e) => setHoneypotWebsite(e.target.value)}
          />
        </div>

        {/* Core Identity Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="lead-fullName" className="block text-xs font-semibold text-ink">
              Full Name *
            </label>
            <input
              id="lead-fullName"
              name="fullName"
              type="text"
              required
              minLength={2}
              maxLength={160}
              aria-invalid={invalidField === 'fullName'}
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value)
                handleFieldChange()
              }}
              placeholder="Aarav Mehta"
              className={`stripe-input w-full rounded-xl border bg-[#F8FAFC] px-4 py-2.5 text-base sm:text-sm text-ink ${
                invalidField === 'fullName' ? 'border-rose-500 ring-2 ring-rose-200' : 'border-neutral-300'
              }`}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="lead-workEmail" className="block text-xs font-semibold text-ink">
              Business Email *
            </label>
            <input
              id="lead-workEmail"
              name="workEmail"
              type="email"
              required
              maxLength={320}
              aria-invalid={invalidField === 'workEmail'}
              value={workEmail}
              onChange={(e) => {
                setWorkEmail(e.target.value)
                handleFieldChange()
              }}
              placeholder="name@company.com"
              className={`stripe-input w-full rounded-xl border bg-[#F8FAFC] px-4 py-2.5 text-base sm:text-sm text-ink ${
                invalidField === 'workEmail' ? 'border-rose-500 ring-2 ring-rose-200' : 'border-neutral-300'
              }`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="lead-company" className="block text-xs font-semibold text-ink">
              {intent === 'partner' ? 'Organisation *' : 'Company / Organisation'}
            </label>
            <input
              id="lead-company"
              name="company"
              type="text"
              required={intent === 'partner'}
              aria-invalid={invalidField === 'company'}
              maxLength={200}
              value={company}
              onChange={(e) => {
                setCompany(e.target.value)
                handleFieldChange()
              }}
              placeholder="Organisation name"
              className={`stripe-input w-full rounded-xl border bg-[#F8FAFC] px-4 py-2.5 text-base sm:text-sm text-ink ${
                invalidField === 'company' ? 'border-rose-500 ring-2 ring-rose-200' : 'border-neutral-300'
              }`}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="lead-phone" className="block text-xs font-semibold text-ink">
              Phone (Optional)
            </label>
            <input
              id="lead-phone"
              name="phone"
              type="tel"
              maxLength={40}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value)
                handleFieldChange()
              }}
              placeholder="+91 / +1 / +44 ..."
              className="stripe-input w-full rounded-xl border border-neutral-300 bg-[#F8FAFC] px-4 py-2.5 text-base sm:text-sm text-ink"
            />
          </div>
        </div>

        {/* Intent-Specific Tailored Fields */}
        {intent === 'project' ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="lead-serviceInterest" className="block text-xs font-semibold text-ink">
                Service Area
              </label>
              <select
                id="lead-serviceInterest"
                name="serviceInterest"
                value={serviceInterest}
                onChange={(e) => {
                  setServiceInterest(e.target.value)
                  handleFieldChange()
                }}
                className="stripe-input w-full rounded-xl border border-neutral-300 bg-[#F8FAFC] px-3.5 py-2.5 text-base sm:text-sm text-ink"
              >
                <option value="">Select primary area</option>
                {serviceOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="lead-timeline" className="block text-xs font-semibold text-ink">
                Expected Timeline
              </label>
              <select
                id="lead-timeline"
                name="timeline"
                value={timeline}
                onChange={(e) => {
                  setTimeline(e.target.value)
                  handleFieldChange()
                }}
                className="stripe-input w-full rounded-xl border border-neutral-300 bg-[#F8FAFC] px-3.5 py-2.5 text-base sm:text-sm text-ink"
              >
                <option value="">Select timeline</option>
                <option value="Immediate (< 1 month)">Immediate (&lt; 1 month)</option>
                <option value="1–3 months">1–3 months</option>
                <option value="3–6 months">3–6 months</option>
                <option value="Discovery / Planning">Discovery / Planning</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="lead-budgetRange" className="block text-xs font-semibold text-ink">
                Budget Range (Optional)
              </label>
              <select
                id="lead-budgetRange"
                name="budgetRange"
                value={budgetRange}
                onChange={(e) => {
                  setBudgetRange(e.target.value)
                  handleFieldChange()
                }}
                className="stripe-input w-full rounded-xl border border-neutral-300 bg-[#F8FAFC] px-3.5 py-2.5 text-base sm:text-sm text-ink"
              >
                <option value="">Prefer not to specify yet</option>
                <option value="Discovery / Scoping">Discovery / Scoping First</option>
                <option value="$25k - $75k">$25k – $75k (Focused Delivery)</option>
                <option value="$75k - $150k">$75k – $150k (Platform Build)</option>
                <option value="$150k - $300k">$150k – $300k (Enterprise Ecosystem)</option>
                <option value="$300k+">$300k+ (Multi-Quarter Programme)</option>
              </select>
            </div>
          </div>
        ) : null}

        {intent === 'demo' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="lead-product" className="block text-xs font-semibold text-ink">
                Product of Interest
              </label>
              <select
                id="lead-product"
                name="product"
                value={selectedProduct}
                onChange={(e) => {
                  setSelectedProduct(e.target.value)
                  handleFieldChange()
                }}
                className="stripe-input w-full rounded-xl border border-neutral-300 bg-[#F8FAFC] px-4 py-2.5 text-base sm:text-sm text-ink"
              >
                <option value="">Select a CoVision platform</option>
                {productOptions.map((prod) => (
                  <option key={prod} value={prod}>
                    {prod}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="lead-meetingWindow" className="block text-xs font-semibold text-ink">
                Preferred Meeting Window
              </label>
              <select
                id="lead-meetingWindow"
                name="meetingWindow"
                value={meetingWindow}
                onChange={(e) => {
                  setMeetingWindow(e.target.value)
                  handleFieldChange()
                }}
                className="stripe-input w-full rounded-xl border border-neutral-300 bg-[#F8FAFC] px-4 py-2.5 text-base sm:text-sm text-ink"
              >
                <option value="">Select preferred time window</option>
                <option value="Europe / UK Morning (08:00–12:00 UTC)">
                  Europe / UK Morning (08:00–12:00 UTC)
                </option>
                <option value="Europe Afternoon / US East Morning (12:00–16:00 UTC)">
                  EU Afternoon / US East Morning (12:00–16:00 UTC)
                </option>
                <option value="India / APAC Business Hours (10:00–18:00 IST)">
                  India / APAC Hours (10:00–18:00 IST)
                </option>
                <option value="Flexible — send calendar slots">
                  Flexible — email suggested calendar slots
                </option>
              </select>
            </div>
          </div>
        ) : null}

        {intent === 'technical' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="lead-technicalTopic" className="block text-xs font-semibold text-ink">
                Review Topic
              </label>
              <select
                id="lead-technicalTopic"
                name="technicalTopic"
                value={technicalTopic}
                onChange={(e) => {
                  setTechnicalTopic(e.target.value)
                  handleFieldChange()
                }}
                className="stripe-input w-full rounded-xl border border-neutral-300 bg-[#F8FAFC] px-4 py-2.5 text-base sm:text-sm text-ink"
              >
                <option value="">Select primary topic</option>
                <option value="Architecture & Integration Specs">Architecture &amp; Integration Specs</option>
                <option value="Security & Data Handling">Security &amp; Data Handling</option>
                <option value="Compliance Alignment & NDA">Compliance Alignment &amp; NDA</option>
                <option value="Cloud Hosting & Private VPC">Cloud Hosting &amp; Private VPC</option>
                <option value="AI Privacy & Human Guardrails">AI Privacy &amp; Human Guardrails</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="lead-requestedDoc" className="block text-xs font-semibold text-ink">
                Requested Document / Session
              </label>
              <select
                id="lead-requestedDoc"
                name="requestedDoc"
                value={requestedDoc}
                onChange={(e) => {
                  setRequestedDoc(e.target.value)
                  handleFieldChange()
                }}
                className="stripe-input w-full rounded-xl border border-neutral-300 bg-[#F8FAFC] px-4 py-2.5 text-base sm:text-sm text-ink"
              >
                <option value="">Select requested information</option>
                <option value="Security & Architecture Overview">Security &amp; Architecture Overview</option>
                <option value="Mutual NDA Pack">Mutual NDA &amp; Confidentiality Pack</option>
                <option value="Product Integration Specification">Product Integration Specification</option>
                <option value="Lead Architect Consultation">1:1 Technical Consultation Call</option>
              </select>
            </div>
          </div>
        ) : null}

        {intent === 'partner' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="lead-partnerType" className="block text-xs font-semibold text-ink">
                Partner Type
              </label>
              <select
                id="lead-partnerType"
                name="partnerType"
                value={partnerType}
                onChange={(e) => {
                  setPartnerType(e.target.value)
                  handleFieldChange()
                }}
                className="stripe-input w-full rounded-xl border border-neutral-300 bg-[#F8FAFC] px-4 py-2.5 text-base sm:text-sm text-ink"
              >
                <option value="">Select partnership model</option>
                <option value="Technology / ISV Partner">Technology / ISV Partner</option>
                <option value="Consulting / Agency Co-Delivery">Consulting / Agency Co-Delivery</option>
                <option value="Regional Reseller / Channel">Regional Reseller / Channel</option>
                <option value="Cloud / Infrastructure Ecosystem">Cloud / Infrastructure Ecosystem</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="lead-geography" className="block text-xs font-semibold text-ink">
                Primary Geography
              </label>
              <select
                id="lead-geography"
                name="geography"
                value={geography}
                onChange={(e) => {
                  setGeography(e.target.value)
                  handleFieldChange()
                }}
                className="stripe-input w-full rounded-xl border border-neutral-300 bg-[#F8FAFC] px-4 py-2.5 text-base sm:text-sm text-ink"
              >
                <option value="">Select primary market</option>
                <option value="North America">North America</option>
                <option value="UK & Europe">UK &amp; Europe</option>
                <option value="Middle East">Middle East</option>
                <option value="India & APAC">India &amp; APAC</option>
                <option value="Global / Multi-Region">Global / Multi-Region</option>
              </select>
            </div>
          </div>
        ) : null}

        {intent === 'support' ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="lead-supportProduct" className="block text-xs font-semibold text-ink">
                Product / Service
              </label>
              <select
                id="lead-supportProduct"
                name="supportProduct"
                value={selectedProduct}
                onChange={(e) => {
                  setSelectedProduct(e.target.value)
                  handleFieldChange()
                }}
                className="stripe-input w-full rounded-xl border border-neutral-300 bg-[#F8FAFC] px-3.5 py-2.5 text-base sm:text-sm text-ink"
              >
                <option value="">Select product or service</option>
                {productOptions.map((prod) => (
                  <option key={prod} value={prod}>
                    {prod}
                  </option>
                ))}
                <option value="Custom Software / Managed Service">
                  Custom Software / Managed Service
                </option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="lead-supportCategory" className="block text-xs font-semibold text-ink">
                Issue Category
              </label>
              <select
                id="lead-supportCategory"
                name="supportCategory"
                value={supportCategory}
                onChange={(e) => {
                  setSupportCategory(e.target.value)
                  handleFieldChange()
                }}
                className="stripe-input w-full rounded-xl border border-neutral-300 bg-[#F8FAFC] px-3.5 py-2.5 text-base sm:text-sm text-ink"
              >
                <option value="">Select category</option>
                <option value="Access / Account">Access / Account</option>
                <option value="Integration / API">Integration / API</option>
                <option value="Performance / Availability">Performance / Availability</option>
                <option value="Billing / Licensing">Billing / Licensing</option>
                <option value="General Support">General Support</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="lead-supportImpact" className="block text-xs font-semibold text-ink">
                Business Impact
              </label>
              <select
                id="lead-supportImpact"
                name="supportImpact"
                value={supportImpact}
                onChange={(e) => {
                  setSupportImpact(e.target.value)
                  handleFieldChange()
                }}
                className="stripe-input w-full rounded-xl border border-neutral-300 bg-[#F8FAFC] px-3.5 py-2.5 text-base sm:text-sm text-ink"
              >
                <option value="">Select impact</option>
                <option value="Low — General question">Low — General question</option>
                <option value="Medium — Non-blocking">Medium — Non-blocking</option>
                <option value="High — Workflow impact">High — Workflow impact</option>
                <option value="Urgent — Production disruption">Urgent — Production issue</option>
              </select>
            </div>
          </div>
        ) : null}

        <div className="space-y-1.5">
          <label htmlFor="lead-message" className="block text-xs font-semibold text-ink">
            {activeConfig.messageLabel}
          </label>
          <textarea
            id="lead-message"
            name="message"
            required
            minLength={10}
            maxLength={5000}
            aria-invalid={invalidField === 'message'}
            rows={4}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value)
              handleFieldChange()
            }}
            placeholder={activeConfig.messagePlaceholder}
            className={`stripe-input w-full rounded-xl border bg-[#F8FAFC] px-4 py-2.5 text-base sm:text-sm text-ink focus:bg-white ${
              invalidField === 'message' ? 'border-rose-500 ring-2 ring-rose-200' : 'border-neutral-300'
            }`}
          />
        </div>

        <label className="flex items-start gap-3 cursor-pointer text-xs text-neutral-600 leading-relaxed">
          <input
            type="checkbox"
            name="consentAccepted"
            aria-invalid={invalidField === 'consentAccepted'}
            checked={consentAccepted}
            onChange={(e) => {
              setConsentAccepted(e.target.checked)
              handleFieldChange()
            }}
            className={`mt-0.5 size-4 rounded text-[#0052cb] focus:ring-[#0052cb] ${
              invalidField === 'consentAccepted' ? 'border-rose-500 ring-2 ring-rose-200' : 'border-neutral-300'
            }`}
          />
          <span>
            I authorise CoVision Infotech to store my enquiry securely and respond via the{' '}
            <strong className="font-semibold text-[#0A1628]">{activeConfig.deskName}</strong>.
          </span>
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="submit"
            disabled={submitting}
            className="btn-shimmer-cobalt w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold text-white transition-all disabled:opacity-60 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>Submitting Request...</span>
              </>
            ) : (
              <>
                <span>{activeConfig.submitLabel}</span>
                <Send className="size-4" aria-hidden="true" />
              </>
            )}
          </button>

          <span className="text-[11px] font-mono text-slate-500">
            Queue: {activeConfig.deskName}
          </span>
        </div>
      </form>
    </div>
  )
}
