import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { AlertCircle, Calendar, Check, ExternalLink, Loader2 } from 'lucide-react'
import type { SaaSProductDto, ServiceDto } from '@covision/shared'
import { trackAnalyticsEvent } from '../../lib/analytics'
import {
  CALL_TIME_SLOTS,
  formatSelectedCallSlot,
  getConfiguredCalendarBookingUrl,
  getUpcomingBusinessDays,
  type BusinessDayOption,
} from '../../lib/booking-slots'
import { SmartLink } from '../ui/SmartLink'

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
  'multi-tenant-crm': 'Multi-Tenant CRM & Client Ticket Management Platform',
  'enterprise-hrms-ats': 'Enterprise HRMS & ATS Platform',
  wealthfound: 'Wealthfound — Mutual Fund & Investment Backend Engine',
}

interface IntentConfig {
  id: LeadIntent
  optionLabel: string
  deskName: string
  responseSla: string
  messagePlaceholder: string
}

const INTENT_CONFIGS: IntentConfig[] = [
  {
    id: 'project',
    optionLabel: 'Discuss a software or AI project',
    deskName: 'Solutions Engineering Desk',
    responseSla: 'Within 1 business day (Mon–Fri, IST)',
    messagePlaceholder: 'Share your project summary, expected timeline, and optional budget range...',
  },
  {
    id: 'demo',
    optionLabel: 'Request a product demo',
    deskName: 'Product Specialists Desk',
    responseSla: 'Within 1 business day with calendar slots',
    messagePlaceholder: 'Share your use case and what you would like to see in the demo...',
  },
  {
    id: 'technical',
    optionLabel: 'Request technical or security information',
    deskName: 'Architecture & Security Desk',
    responseSla: 'Within 1 business day',
    messagePlaceholder: 'Tell us the required document or your architecture/security question...',
  },
  {
    id: 'partner',
    optionLabel: 'Partner with CoVision',
    deskName: 'Partnerships & Ecosystem Desk',
    responseSla: 'Within 2 business days',
    messagePlaceholder: 'Share your geography/region and collaboration idea...',
  },
  {
    id: 'support',
    optionLabel: 'Existing client or product support',
    deskName: 'Client Support Queue',
    responseSla: 'Within 1 business day',
    messagePlaceholder: 'Share the product/service, issue category, and details...',
  },
]

interface EnterpriseLeadFormProps {
  services?: ServiceDto[]
  products?: SaaSProductDto[]
  defaultIntent?: LeadIntent
  defaultProduct?: string
  defaultService?: string
  defaultEmail?: string
  headingTag?: 'h2' | 'h3'
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `lead-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

const LABEL_CLASS = 'block text-[0.65625rem] font-medium uppercase tracking-[0.12em] text-slate-600 dark:text-slate-300'
const INPUT_BASE =
  'w-full rounded-xl border bg-white dark:bg-[#1C2541] border-slate-200 dark:border-[#3A506B]/85 px-3 py-2 text-base sm:text-sm text-[#0A1628] dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 transition-colors focus:border-[#0052cb] dark:focus:border-[#7CD5C7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cb]/20 dark:focus-visible:ring-[#7CD5C7]/30'

export const EnterpriseLeadForm: React.FC<EnterpriseLeadFormProps> = ({
  services = [],
  products = [],
  defaultIntent = 'project',
  defaultProduct = '',
  defaultService = '',
  defaultEmail = '',
  headingTag = 'h3',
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

  const [serviceInterest, setServiceInterest] = useState(defaultService)
  const [projectTimeline, setProjectTimeline] = useState('')
  const [projectBudget, setProjectBudget] = useState('')
  const [selectedProduct, setSelectedProduct] = useState(resolvedDefaultProduct)
  const [technicalTopic, setTechnicalTopic] = useState('')
  const [partnerType, setPartnerType] = useState('')
  const [partnerGeography, setPartnerGeography] = useState('')
  const [supportCategory, setSupportCategory] = useState('')
  const [supportImpact, setSupportImpact] = useState('')
  const [showSlotPicker, setShowSlotPicker] = useState(false)
  const [selectedDayIso, setSelectedDayIso] = useState('')
  const [selectedTimeSlotId, setSelectedTimeSlotId] = useState('')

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
    deskName: string
    responseSla: string
  } | null>(null)

  const activeConfig =
    INTENT_CONFIGS.find((cfg) => cfg.id === intent) ?? INTENT_CONFIGS[0]
  const FormHeading = headingTag

  const serviceOptions = useMemo(() => {
    const customDefault = defaultService.trim()
    const names = services.map((s) => s.title).filter(Boolean)
    const extras = [
      'AI & Automation Practice',
      'Custom Software Engineering',
      'SaaS Platform Architecture',
      'General Architecture Scoping',
    ]
    return Array.from(new Set([...(customDefault ? [customDefault] : []), ...names, ...extras]))
  }, [services, defaultService])

  const productOptions = useMemo(() => {
    const cmsNames = products.map((p) => p.name).filter(Boolean)
    const defaults = Object.values(PRODUCT_SLUG_TO_NAME)
    return Array.from(
      new Set([
        ...(resolvedDefaultProduct ? [resolvedDefaultProduct] : []),
        ...cmsNames,
        ...defaults,
        'Full CoVision SaaS Suite',
      ]),
    )
  }, [products, resolvedDefaultProduct])

  const [upcomingDays, setUpcomingDays] = useState<BusinessDayOption[]>([])
  const [visitorTz, setVisitorTz] = useState('UTC')
  const externalCalendarUrl = getConfiguredCalendarBookingUrl()

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setUpcomingDays(getUpcomingBusinessDays(5))
      if (typeof Intl !== 'undefined') {
        setVisitorTz(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC')
      }
    })
    return () => window.cancelAnimationFrame(raf)
  }, [])
  const selectedDayObj = upcomingDays.find((d) => d.isoDate === selectedDayIso)
  const selectedSlotObj = CALL_TIME_SLOTS.find((s) => s.id === selectedTimeSlotId)
  const formattedCallSlot =
    selectedDayObj && selectedSlotObj
      ? formatSelectedCallSlot(selectedDayObj, selectedSlotObj, visitorTz)
      : ''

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

    if (honeypotWebsite.trim().length > 0) {
      failValidation('Unable to process automated submission. Please contact us directly by email.')
      return
    }
    if (fullName.trim().length < 2) {
      failValidation('Please enter your name (at least 2 characters).', 'fullName')
      return
    }
    if (!EMAIL_REGEX.test(workEmail.trim())) {
      failValidation('Please enter a valid email address.', 'workEmail')
      return
    }
    if (intent === 'partner' && company.trim().length < 2) {
      failValidation('Please enter your organisation name for partnership enquiries.', 'company')
      return
    }
    if (message.trim().length < 10) {
      failValidation('Please tell us a little more about your enquiry (at least 10 characters).', 'message')
      return
    }
    if (!consentAccepted) {
      failValidation('Please accept the privacy terms so we can respond to your enquiry.', 'consentAccepted')
      return
    }

    const metaPairs: string[] = [`Intent: ${activeConfig.optionLabel}`]
    let computedServiceInterest = serviceInterest.trim()
    let computedBudgetSlot = ''

    if (intent === 'project') {
      computedServiceInterest = `[Project] ${serviceInterest.trim() || 'General Software / AI Project'}`
      if (projectTimeline) metaPairs.push(`Timeline: ${projectTimeline}`)
      if (projectBudget) metaPairs.push(`Budget: ${projectBudget}`)
      computedBudgetSlot = [projectTimeline, projectBudget].filter(Boolean).join(' · ')
    } else if (intent === 'demo') {
      const prod = selectedProduct.trim() || serviceInterest.trim() || 'Full CoVision SaaS Suite'
      computedServiceInterest = `[Demo] ${prod}`
      computedBudgetSlot = formattedCallSlot || 'Flexible calendar slot'
      metaPairs.push(`Product: ${prod}`)
    } else if (intent === 'technical') {
      const topic = technicalTopic.trim() || 'Architecture & Security Overview'
      computedServiceInterest = `[Technical Review] ${topic}`
      metaPairs.push(`Topic: ${topic}`)
    } else if (intent === 'partner') {
      const pType = partnerType.trim() || 'Ecosystem Partnership'
      computedServiceInterest = `[Partnership] ${pType}`
      metaPairs.push(`Partner Type: ${pType}`)
      if (partnerGeography) {
        metaPairs.push(`Geography: ${partnerGeography}`)
        computedBudgetSlot = partnerGeography
      }
    } else if (intent === 'support') {
      const prod = selectedProduct.trim() || serviceInterest.trim() || 'Existing Platform / Service'
      computedServiceInterest = `[Support] ${prod}`
      metaPairs.push(`Product/Service: ${prod}`)
      if (supportCategory) metaPairs.push(`Issue Category: ${supportCategory}`)
      if (supportImpact) metaPairs.push(`Impact: ${supportImpact}`)
      computedBudgetSlot =
        [supportCategory, supportImpact.trim()].filter(Boolean).join(' · ') || 'Standard Priority'
    }
    if (formattedCallSlot) {
      metaPairs.push(`Requested Call Slot: ${formattedCallSlot}`)
      if (!computedBudgetSlot) computedBudgetSlot = formattedCallSlot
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
        deskName: activeConfig.deskName,
        responseSla: activeConfig.responseSla,
      })

      const rawUtmSource = searchParams?.get('utm_source')?.trim() || ''
      const sourceChannel = rawUtmSource
        ? rawUtmSource.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40) || 'utm'
        : typeof document !== 'undefined' && document.referrer
          ? 'referral'
          : 'direct'
      const normalizedServiceSlug = serviceInterest
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 80)

      trackAnalyticsEvent(
        'lead_form_submitted',
        {
          intent,
          page_path: pathname || '/contact',
          service_slug: normalizedServiceSlug || undefined,
          source_channel: sourceChannel,
          product_slug:
            (intent === 'demo' || intent === 'support') && selectedProduct
              ? selectedProduct
              : undefined,
          replayed: Boolean(json.replayed),
        },
        { dedupeKey: `lead:${idempotencyKey}` },
      )

      if (
        intent === 'project' ||
        intent === 'demo' ||
        intent === 'technical' ||
        Boolean(formattedCallSlot)
      ) {
        trackAnalyticsEvent(
          'consultation_requested',
          {
            intent,
            page_path: pathname || '/contact',
            product_slug: intent === 'demo' && selectedProduct ? selectedProduct : undefined,
            replayed: Boolean(json.replayed),
          },
          { dedupeKey: `consult:${idempotencyKey}` },
        )
      }

      if (typeof window !== 'undefined') {
        requestAnimationFrame(() => {
          statusBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        })
      }

      setFullName('')
      setWorkEmail('')
      setPhone('')
      setCompany('')
      setProjectTimeline('')
      setProjectBudget('')
      setTechnicalTopic('')
      setPartnerType('')
      setPartnerGeography('')
      setSupportCategory('')
      setSupportImpact('')
      setShowSlotPicker(false)
      setSelectedDayIso('')
      setSelectedTimeSlotId('')
      setMessage('')
      setHoneypotWebsite('')
      setConsentAccepted(false)
      setInvalidField(null)
      setIdempotencyKey(generateIdempotencyKey())
    } catch {
      failValidation('Network error submitting enquiry. Your input has been preserved.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="rounded-3xl bg-white dark:bg-[#1C2541] border border-slate-200/80 dark:border-[#3A506B]/85 shadow-[0_8px_36px_-18px_rgba(10,22,40,0.08)] p-6 sm:p-7 space-y-4">
      <FormHeading className="font-bricolage text-xl sm:text-2xl font-bold tracking-tight text-[#0A1628] dark:text-white">
        Get in touch
      </FormHeading>

      {successData ? (
        <div
          ref={statusBannerRef}
          role="status"
          aria-live="polite"
          className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-500/30 p-3.5 space-y-1 text-emerald-950 dark:text-emerald-100"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-bricolage font-bold text-sm">
              <Check className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Message sent — {successData.referenceCode}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccessData(null)}
              className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:underline cursor-pointer shrink-0"
            >
              Send another
            </button>
          </div>
          <p className="text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed">
            Routed to <strong className="font-semibold">{successData.deskName}</strong>. Expected
            response: <strong className="font-semibold">{successData.responseSla}</strong>.
          </p>
          {externalCalendarUrl ? (
            <div className="pt-1">
              <a
                href={externalCalendarUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052cb] dark:text-slate-200 hover:underline"
              >
                <Calendar className="size-3.5" aria-hidden="true" />
                <span>Lock in an instant calendar slot</span>
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
            </div>
          ) : null}
        </div>
      ) : null}

      {errorMsg ? (
        <div
          id="lead-form-error"
          ref={alertBannerRef}
          role="alert"
          aria-live="assertive"
          className="rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/30 p-3 flex items-start gap-2 text-rose-900 dark:text-rose-200 text-xs"
        >
          <AlertCircle className="size-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-3">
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

        {/* Row 1: Name * | Company (or Organisation *) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="lead-fullName" className={LABEL_CLASS}>
              Name *
            </label>
            <input
              id="lead-fullName"
              name="fullName"
              type="text"
              required
              minLength={2}
              maxLength={160}
              aria-invalid={invalidField === 'fullName'}
              aria-describedby={errorMsg && invalidField === 'fullName' ? 'lead-form-error' : undefined}
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value)
                handleFieldChange()
              }}
              placeholder="Enter your name"
              className={`${INPUT_BASE} ${
                invalidField === 'fullName'
                  ? 'border-rose-500 ring-2 ring-rose-200'
                  : 'border-slate-200'
              }`}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="lead-company" className={LABEL_CLASS}>
              {intent === 'partner' ? 'Organisation *' : 'Company'}
            </label>
            <input
              id="lead-company"
              name="company"
              type="text"
              required={intent === 'partner'}
              aria-invalid={invalidField === 'company'}
              aria-describedby={errorMsg && invalidField === 'company' ? 'lead-form-error' : undefined}
              maxLength={200}
              value={company}
              onChange={(e) => {
                setCompany(e.target.value)
                handleFieldChange()
              }}
              placeholder={intent === 'partner' ? 'Organisation name' : 'Company name'}
              className={`${INPUT_BASE} ${
                invalidField === 'company'
                  ? 'border-rose-500 ring-2 ring-rose-200'
                  : 'border-slate-200'
              }`}
            />
          </div>
        </div>

        {/* Row 2: Email * | Phone Number */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="lead-workEmail" className={LABEL_CLASS}>
              Email *
            </label>
            <input
              id="lead-workEmail"
              name="workEmail"
              type="email"
              required
              maxLength={320}
              aria-invalid={invalidField === 'workEmail'}
              aria-describedby={errorMsg && invalidField === 'workEmail' ? 'lead-form-error' : undefined}
              value={workEmail}
              onChange={(e) => {
                setWorkEmail(e.target.value)
                handleFieldChange()
              }}
              placeholder="Enter your email"
              className={`${INPUT_BASE} ${
                invalidField === 'workEmail'
                  ? 'border-rose-500 ring-2 ring-rose-200'
                  : 'border-slate-200'
              }`}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="lead-phone" className={LABEL_CLASS}>
              Phone Number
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
              placeholder="Enter your phone number"
              className={`${INPUT_BASE} border-slate-200`}
            />
          </div>
        </div>

        {/* Row 3: Inquiry Type | Intent Context (Compact single row keeps entire form in 1 viewport!) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="lead-intent" className={LABEL_CLASS}>
              Inquiry Type
            </label>
            <select
              id="lead-intent"
              name="intent"
              value={intent}
              onChange={(e) => handleIntentChange(normalizeLeadIntent(e.target.value))}
              className={`${INPUT_BASE} border-slate-200`}
            >
              {INTENT_CONFIGS.map((cfg) => (
                <option key={cfg.id} value={cfg.id}>
                  {cfg.optionLabel}
                </option>
              ))}
            </select>
          </div>

          {intent === 'project' ? (
            <div className="space-y-1">
              <label htmlFor="lead-serviceInterest" className={LABEL_CLASS}>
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
                className={`${INPUT_BASE} border-slate-200`}
              >
                <option value="">Select service area</option>
                {serviceOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {intent === 'demo' ? (
            <div className="space-y-1">
              <label htmlFor="lead-product" className={LABEL_CLASS}>
                Product
              </label>
              <select
                id="lead-product"
                name="product"
                value={selectedProduct}
                onChange={(e) => {
                  setSelectedProduct(e.target.value)
                  handleFieldChange()
                }}
                className={`${INPUT_BASE} border-slate-200`}
              >
                <option value="">Select a product</option>
                {productOptions.map((prod) => (
                  <option key={prod} value={prod}>
                    {prod}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {intent === 'technical' ? (
            <div className="space-y-1">
              <label htmlFor="lead-technicalTopic" className={LABEL_CLASS}>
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
                className={`${INPUT_BASE} border-slate-200`}
              >
                <option value="">Select topic</option>
                <option value="Architecture & Integration Specs">Architecture &amp; Integration</option>
                <option value="Security & Data Handling">Security &amp; Data Handling</option>
                <option value="Compliance Alignment & NDA">Compliance &amp; NDA</option>
                <option value="Cloud Hosting & Private VPC">Cloud Hosting &amp; VPC</option>
              </select>
            </div>
          ) : null}

          {intent === 'partner' ? (
            <div className="space-y-1">
              <label htmlFor="lead-partnerType" className={LABEL_CLASS}>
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
                className={`${INPUT_BASE} border-slate-200`}
              >
                <option value="">Select partner type</option>
                <option value="Technology / ISV Partner">Technology / ISV</option>
                <option value="Consulting / Agency Co-Delivery">Co-Delivery Partner</option>
                <option value="Regional Reseller / Channel">Regional Channel</option>
                <option value="Cloud / Infrastructure Ecosystem">Cloud Ecosystem</option>
              </select>
            </div>
          ) : null}

          {intent === 'support' ? (
            <div className="space-y-1">
              <label htmlFor="lead-supportImpact" className={LABEL_CLASS}>
                Impact Level
              </label>
              <select
                id="lead-supportImpact"
                name="supportImpact"
                value={supportImpact}
                onChange={(e) => {
                  setSupportImpact(e.target.value)
                  handleFieldChange()
                }}
                className={`${INPUT_BASE} border-slate-200`}
              >
                <option value="">Select impact level</option>
                <option value="Low — General question">Low — General question</option>
                <option value="Medium — Non-blocking">Medium — Non-blocking</option>
                <option value="High — Workflow impact">High — Workflow impact</option>
                <option value="Urgent — Production disruption">Urgent — Production issue</option>
              </select>
            </div>
          ) : null}
        </div>

        {/* Intent-specific structured context row (Roadmap Section 9.2 & 14) */}
        {intent === 'project' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="lead-timeline" className={LABEL_CLASS}>
                Expected Timeline
              </label>
              <select
                id="lead-timeline"
                name="projectTimeline"
                value={projectTimeline}
                onChange={(e) => {
                  setProjectTimeline(e.target.value)
                  handleFieldChange()
                }}
                className={`${INPUT_BASE} border-slate-200`}
              >
                <option value="">Select timeline (optional)</option>
                <option value="Immediate (< 1 month)">Immediate (&lt; 1 month)</option>
                <option value="1–3 months">1–3 months</option>
                <option value="3–6 months">3–6 months</option>
                <option value="6+ months / Planning">6+ months / Planning</option>
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="lead-budget" className={LABEL_CLASS}>
                Budget Range (Optional)
              </label>
              <select
                id="lead-budget"
                name="projectBudget"
                value={projectBudget}
                onChange={(e) => {
                  setProjectBudget(e.target.value)
                  handleFieldChange()
                }}
                className={`${INPUT_BASE} border-slate-200`}
              >
                <option value="">Prefer not to say</option>
                <option value="Under $25k">Under $25k</option>
                <option value="$25k – $75k">$25k – $75k</option>
                <option value="$75k – $150k">$75k – $150k</option>
                <option value="$150k+">$150k+</option>
                <option value="To be scoped during discovery">To be scoped during discovery</option>
              </select>
            </div>
          </div>
        ) : null}

        {intent === 'partner' ? (
          <div className="space-y-1">
            <label htmlFor="lead-partnerGeography" className={LABEL_CLASS}>
              Geography / Region
            </label>
            <select
              id="lead-partnerGeography"
              name="partnerGeography"
              value={partnerGeography}
              onChange={(e) => {
                setPartnerGeography(e.target.value)
                handleFieldChange()
              }}
              className={`${INPUT_BASE} border-slate-200`}
            >
              <option value="">Select target region (optional)</option>
              <option value="India & APAC">India &amp; APAC</option>
              <option value="United Kingdom & Europe">United Kingdom &amp; Europe</option>
              <option value="North America">North America</option>
              <option value="Middle East & Africa">Middle East &amp; Africa</option>
              <option value="Global / Multi-Region">Global / Multi-Region</option>
            </select>
          </div>
        ) : null}

        {intent === 'support' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="lead-supportProduct" className={LABEL_CLASS}>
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
                className={`${INPUT_BASE} border-slate-200`}
              >
                <option value="">Select product or service</option>
                {Array.from(new Set([...productOptions, ...serviceOptions])).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="lead-supportCategory" className={LABEL_CLASS}>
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
                className={`${INPUT_BASE} border-slate-200`}
              >
                <option value="">Select issue category</option>
                <option value="Account & Access">Account &amp; Access</option>
                <option value="Bug / Functional Issue">Bug / Functional Issue</option>
                <option value="API / Integration">API / Integration</option>
                <option value="Performance / Availability">Performance / Availability</option>
                <option value="Billing & Commercial">Billing &amp; Commercial</option>
                <option value="General Support">General Support</option>
              </select>
            </div>
          </div>
        ) : null}

        {/* Row 4: Compact Message Box */}
        <div className="space-y-1">
          <label htmlFor="lead-message" className={LABEL_CLASS}>
            Message *
          </label>
          <textarea
            id="lead-message"
            name="message"
            required
            minLength={10}
            maxLength={5000}
            aria-invalid={invalidField === 'message'}
            aria-describedby={errorMsg && invalidField === 'message' ? 'lead-form-error' : undefined}
            rows={3}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value)
              handleFieldChange()
            }}
            placeholder={activeConfig.messagePlaceholder}
            className={`${INPUT_BASE} resize-y ${
              invalidField === 'message' ? 'border-rose-500 ring-2 ring-rose-200' : 'border-slate-200'
            }`}
          />
        </div>

        {/* Optional Interactive Call Slot Scheduler (#019 — zero bloat when collapsed) */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowSlotPicker((prev) => !prev)}
              aria-expanded={showSlotPicker}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors cursor-pointer"
            >
              <Calendar className="size-3.5 text-[#0052cb] dark:text-slate-200" aria-hidden="true" />
              <span>
                {formattedCallSlot
                  ? `Call slot: ${selectedDayObj?.dayShort}, ${selectedDayObj?.dateLabel} at ${selectedSlotObj?.label}`
                  : showSlotPicker
                    ? 'Hide call slot scheduler'
                    : 'Schedule a call slot (optional)'}
              </span>
            </button>
            {formattedCallSlot ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedDayIso('')
                  setSelectedTimeSlotId('')
                }}
                className="text-[0.6875rem] font-medium text-slate-500 dark:text-slate-300 hover:text-rose-600 cursor-pointer"
              >
                Clear slot
              </button>
            ) : null}
          </div>

          {showSlotPicker ? (
            <div className="rounded-xl border border-slate-200 dark:border-[#3A506B]/85 bg-[#F8FAFC] dark:bg-[#0B132B] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-[0.6875rem] text-slate-600 dark:text-slate-300">
                <span className="font-semibold text-[#0A1628] dark:text-slate-100">Select preferred day &amp; time</span>
                <span className="font-mono text-[0.625rem]">TZ: {visitorTz}</span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {upcomingDays.map((day) => {
                  const active = selectedDayIso === day.isoDate
                  return (
                    <button
                      key={day.isoDate}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setSelectedDayIso(day.isoDate)
                        if (!selectedTimeSlotId) setSelectedTimeSlotId(CALL_TIME_SLOTS[1].id)
                      }}
                      className={`rounded-lg border px-1.5 py-1.5 text-center transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0052cb] dark:bg-[#7CD5C7] border-[#0052cb] dark:border-[#7CD5C7] text-white dark:text-[#0B132B]'
                          : 'bg-white dark:bg-[#1C2541] border-slate-200 dark:border-[#3A506B]/85 text-[#0A1628] dark:text-slate-100 hover:border-[#0052cb]/50 dark:hover:border-[#7CD5C7]/70'
                      }`}
                    >
                      <div className="text-[0.625rem] font-mono uppercase">{day.dayShort}</div>
                      <div className="text-[0.6875rem] font-semibold">{day.dateLabel}</div>
                    </button>
                  )
                })}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {CALL_TIME_SLOTS.map((slot) => {
                  const active = selectedTimeSlotId === slot.id
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setSelectedTimeSlotId(slot.id)
                        if (!selectedDayIso && upcomingDays[0]) setSelectedDayIso(upcomingDays[0].isoDate)
                      }}
                      className={`rounded-lg border px-2 py-1.5 text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0A1628] dark:bg-[#7CD5C7] border-[#0A1628] dark:border-[#7CD5C7] text-white dark:text-[#0B132B]'
                          : 'bg-white dark:bg-[#1C2541] border-slate-200 dark:border-[#3A506B]/85 text-[#0A1628] dark:text-slate-100 hover:border-[#0052cb]/50 dark:hover:border-[#7CD5C7]/70'
                      }`}
                    >
                      <div className="text-[0.6875rem] font-semibold">{slot.label}</div>
                      <div className={`text-[0.625rem] ${active ? 'text-slate-300' : 'text-slate-600 dark:text-slate-300'}`}>
                        {slot.detail}
                      </div>
                    </button>
                  )
                })}
              </div>
              {externalCalendarUrl ? (
                <a
                  href={externalCalendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[0.6875rem] font-semibold text-[#0052cb] dark:text-slate-200 hover:underline"
                >
                  <span>Prefer instant calendar booking? Open Cal link</span>
                  <ExternalLink className="size-3" aria-hidden="true" />
                </a>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Consent Checkbox */}
        <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            name="consentAccepted"
            aria-invalid={invalidField === 'consentAccepted'}
            aria-describedby={errorMsg && invalidField === 'consentAccepted' ? 'lead-form-error' : undefined}
            checked={consentAccepted}
            onChange={(e) => {
              setConsentAccepted(e.target.checked)
              handleFieldChange()
            }}
            className={`size-4 rounded text-[#0052cb] dark:text-[#7CD5C7] accent-[#0052cb] dark:accent-[#7CD5C7] focus:ring-[#0052cb] dark:focus:ring-[#7CD5C7] ${
              invalidField === 'consentAccepted'
                ? 'border-rose-500 ring-2 ring-rose-200'
                : 'border-slate-300 dark:border-[#3A506B]'
            }`}
          />
          <span>
            I agree to CoVision Infotech processing this enquiry per the{' '}
            <SmartLink href="/legal/privacy-policy" className="text-[#0052cb] dark:text-[#7CD5C7] font-semibold hover:underline">
              Privacy Policy
            </SmartLink>
            .
          </span>
        </label>

        {/* Full-width Pill Submit CTA fitting comfortably inside 1 viewport */}
        <div className="pt-1">
          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0F1117] dark:bg-[#7CD5C7] hover:bg-[#0052cb] dark:hover:bg-[#91DFD3] px-6 py-3 text-sm font-semibold text-white dark:text-[#0B132B] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>Sending Message...</span>
              </>
            ) : (
              <span>Send Message</span>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
