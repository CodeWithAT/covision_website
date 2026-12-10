import React, { useMemo, useRef, useState } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import type { SaaSProductDto, ServiceDto } from '@covision/shared'
import { trackAnalyticsEvent } from '../../lib/analytics'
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
  cocommerce: 'CoCommerce™',
  'cogniflow-ai': 'CogniFlow AI™',
  'coedge-fabric': 'CoEdge Fabric™',
  'coui-studio': 'CoVision Lattice Studio™',
  'datapulse-bi': 'DataPulse BI™',
}

interface IntentConfig {
  id: LeadIntent
  optionLabel: string
  deskName: string
  responseSla: string
}

const INTENT_CONFIGS: IntentConfig[] = [
  {
    id: 'project',
    optionLabel: 'Discuss a software or AI project',
    deskName: 'Solutions Engineering Desk',
    responseSla: 'Within 1 business day (Mon–Fri, IST)',
  },
  {
    id: 'demo',
    optionLabel: 'Request a product demo',
    deskName: 'Product Specialists Desk',
    responseSla: 'Within 1 business day with calendar slots',
  },
  {
    id: 'technical',
    optionLabel: 'Request technical or security information',
    deskName: 'Architecture & Security Desk',
    responseSla: 'Within 1 business day',
  },
  {
    id: 'partner',
    optionLabel: 'Partner with CoVision',
    deskName: 'Partnerships & Ecosystem Desk',
    responseSla: 'Within 2 business days',
  },
  {
    id: 'support',
    optionLabel: 'Existing client or product support',
    deskName: 'Client Support Queue',
    responseSla: 'Within 1 business day',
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

const LABEL_CLASS = 'block text-[11px] font-medium uppercase tracking-[0.12em] text-slate-600'
const INPUT_BASE =
  'w-full rounded-xl border bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0A1628] placeholder:text-slate-500 transition-colors focus:border-[#0052cb] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cb]/20'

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
  const [timeline, setTimeline] = useState('')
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
    deskName: string
    responseSla: string
  } | null>(null)

  const activeConfig =
    INTENT_CONFIGS.find((cfg) => cfg.id === intent) ?? INTENT_CONFIGS[0]
  const FormHeading = headingTag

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
    let computedBudgetSlot = timeline.trim()

    if (intent === 'project') {
      computedServiceInterest = `[Project] ${serviceInterest.trim() || 'General Software / AI Project'}`
      if (timeline) metaPairs.push(`Timeline: ${timeline}`)
    } else if (intent === 'demo') {
      const prod = selectedProduct.trim() || serviceInterest.trim() || 'Full CoVision SaaS Suite'
      computedServiceInterest = `[Demo] ${prod}`
      computedBudgetSlot = meetingWindow.trim() || 'Flexible calendar slot'
      metaPairs.push(`Product: ${prod}`)
      if (meetingWindow) metaPairs.push(`Window: ${meetingWindow}`)
    } else if (intent === 'technical') {
      const topic = technicalTopic.trim() || 'Architecture & Security Overview'
      computedServiceInterest = `[Technical Review] ${topic}`
      computedBudgetSlot = requestedDoc.trim() || 'Technical Q&A'
      metaPairs.push(`Topic: ${topic}`)
      if (requestedDoc) metaPairs.push(`Document: ${requestedDoc}`)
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

      setFullName('')
      setWorkEmail('')
      setPhone('')
      setCompany('')
      setTimeline('')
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
      failValidation('Network error submitting enquiry. Your input has been preserved.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="rounded-3xl bg-white border border-slate-200/80 shadow-[0_8px_36px_-18px_rgba(10,22,40,0.08)] p-7 sm:p-9 space-y-6">
      <FormHeading className="font-bricolage text-2xl sm:text-[1.75rem] font-bold tracking-tight text-[#0A1628]">
        Get in touch
      </FormHeading>

      {successData ? (
        <div
          ref={statusBannerRef}
          role="status"
          aria-live="polite"
          className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-1.5 text-emerald-950"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-bricolage font-bold text-sm sm:text-base">
              <CheckCircle2 className="size-4.5 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>Message sent — {successData.referenceCode}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccessData(null)}
              className="text-xs font-semibold text-emerald-800 hover:underline cursor-pointer shrink-0"
            >
              Send another
            </button>
          </div>
          <p className="text-xs sm:text-sm text-emerald-900 leading-relaxed">
            Routed to <strong className="font-semibold">{successData.deskName}</strong>. Expected
            response: <strong className="font-semibold">{successData.responseSla}</strong>.
          </p>
        </div>
      ) : null}

      {errorMsg ? (
        <div
          ref={alertBannerRef}
          role="alert"
          aria-live="assertive"
          className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-2.5 text-rose-900 text-xs sm:text-sm"
        >
          <AlertCircle className="size-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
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

        {/* Row 1: Full-width Name */}
        <div className="space-y-1.5">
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

        {/* Row 2: Email | Phone Number */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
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

          <div className="space-y-1.5">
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

        {/* Row 3: Inquiry Type Selector (Covers all 5 Roadmap Section 14 routes cleanly) */}
        <div className="space-y-1.5">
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

        {/* Dynamic Intent-Specific Row (Only shown cleanly per selected Inquiry Type) */}
        {intent === 'project' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="lead-company" className={LABEL_CLASS}>
                Company
              </label>
              <input
                id="lead-company"
                name="company"
                type="text"
                maxLength={200}
                value={company}
                onChange={(e) => {
                  setCompany(e.target.value)
                  handleFieldChange()
                }}
                placeholder="Company name"
                className={`${INPUT_BASE} border-slate-200`}
              />
            </div>

            <div className="space-y-1.5">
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
          </div>
        ) : null}

        {intent === 'demo' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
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

            <div className="space-y-1.5">
              <label htmlFor="lead-meetingWindow" className={LABEL_CLASS}>
                Preferred Time
              </label>
              <select
                id="lead-meetingWindow"
                name="meetingWindow"
                value={meetingWindow}
                onChange={(e) => {
                  setMeetingWindow(e.target.value)
                  handleFieldChange()
                }}
                className={`${INPUT_BASE} border-slate-200`}
              >
                <option value="">Flexible calendar slots</option>
                <option value="Europe / UK Morning (08:00–12:00 UTC)">
                  Europe / UK Morning (08:00–12:00 UTC)
                </option>
                <option value="Europe Afternoon / US East Morning (12:00–16:00 UTC)">
                  EU Afternoon / US East Morning
                </option>
                <option value="India / APAC Business Hours (10:00–18:00 IST)">
                  India / APAC Hours (IST)
                </option>
              </select>
            </div>
          </div>
        ) : null}

        {intent === 'technical' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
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

            <div className="space-y-1.5">
              <label htmlFor="lead-requestedDoc" className={LABEL_CLASS}>
                Requested Document
              </label>
              <select
                id="lead-requestedDoc"
                name="requestedDoc"
                value={requestedDoc}
                onChange={(e) => {
                  setRequestedDoc(e.target.value)
                  handleFieldChange()
                }}
                className={`${INPUT_BASE} border-slate-200`}
              >
                <option value="">Select document</option>
                <option value="Security & Architecture Overview">Security &amp; Architecture Pack</option>
                <option value="Mutual NDA Pack">Mutual NDA</option>
                <option value="Product Integration Specification">Integration Specification</option>
                <option value="Lead Architect Consultation">1:1 Technical Review</option>
              </select>
            </div>
          </div>
        ) : null}

        {intent === 'partner' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="lead-company" className={LABEL_CLASS}>
                Organisation *
              </label>
              <input
                id="lead-company"
                name="company"
                type="text"
                required
                aria-invalid={invalidField === 'company'}
                maxLength={200}
                value={company}
                onChange={(e) => {
                  setCompany(e.target.value)
                  handleFieldChange()
                }}
                placeholder="Organisation name"
                className={`${INPUT_BASE} ${
                  invalidField === 'company'
                    ? 'border-rose-500 ring-2 ring-rose-200'
                    : 'border-slate-200'
                }`}
              />
            </div>

            <div className="space-y-1.5">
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
          </div>
        ) : null}

        {intent === 'support' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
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
              <label htmlFor="lead-supportImpact" className={LABEL_CLASS}>
                Impact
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
          </div>
        ) : null}

        {/* Row 4: Clean Message Box */}
        <div className="space-y-1.5">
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
            rows={4}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value)
              handleFieldChange()
            }}
            placeholder="Tell us more about your inquiry..."
            className={`${INPUT_BASE} resize-y ${
              invalidField === 'message' ? 'border-rose-500 ring-2 ring-rose-200' : 'border-slate-200'
            }`}
          />
        </div>

        {/* Consent Checkbox */}
        <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-600 leading-relaxed">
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
              invalidField === 'consentAccepted'
                ? 'border-rose-500 ring-2 ring-rose-200'
                : 'border-slate-300'
            }`}
          />
          <span>
            I agree to CoVision Infotech processing this enquiry per the{' '}
            <SmartLink href="/legal/privacy-policy" className="text-[#0052cb] font-semibold hover:underline">
              Privacy Policy
            </SmartLink>
            .
          </span>
        </label>

        {/* Full-width Pill Submit CTA matching reference screenshot */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0F1117] hover:bg-[#0052cb] px-6 py-3.5 text-sm font-semibold text-white transition-colors disabled:opacity-60 cursor-pointer"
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
