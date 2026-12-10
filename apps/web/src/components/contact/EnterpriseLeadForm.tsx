import React, { useMemo, useRef, useState } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { AlertCircle, ArrowRight, CheckCircle2, ChevronDown, Loader2 } from 'lucide-react'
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
  tabLabel: string
  heading: string
  deskName: string
  responseSla: string
  submitLabel: string
  messagePlaceholder: string
}

const INTENT_CONFIGS: IntentConfig[] = [
  {
    id: 'project',
    tabLabel: 'Project',
    heading: 'Discuss a project',
    deskName: 'Solutions Engineering Desk',
    responseSla: 'Within 1 business day (Mon–Fri, IST)',
    submitLabel: 'Send message',
    messagePlaceholder: 'Briefly describe your goals, timeline, and what you are building...',
  },
  {
    id: 'demo',
    tabLabel: 'Product demo',
    heading: 'Request a product demo',
    deskName: 'Product Specialists Desk',
    responseSla: 'Within 1 business day with walkthrough slots',
    submitLabel: 'Request demo',
    messagePlaceholder: 'Share the workflows or use cases you want to see in the demo...',
  },
  {
    id: 'technical',
    tabLabel: 'Security',
    heading: 'Request technical or security details',
    deskName: 'Architecture & Security Desk',
    responseSla: 'Within 1 business day',
    submitLabel: 'Request information',
    messagePlaceholder: 'Let us know your security, architecture, or NDA questions...',
  },
  {
    id: 'partner',
    tabLabel: 'Partnership',
    heading: 'Partner with CoVision',
    deskName: 'Partnerships & Ecosystem Desk',
    responseSla: 'Within 2 business days',
    submitLabel: 'Submit inquiry',
    messagePlaceholder: 'Tell us about your organisation and how you see us collaborating...',
  },
  {
    id: 'support',
    tabLabel: 'Support',
    heading: 'Get client support',
    deskName: 'Client Support Queue',
    responseSla: 'Within 1 business day',
    submitLabel: 'Submit ticket',
    messagePlaceholder: 'Describe the issue, affected module, and any error details...',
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

const INPUT_BASE =
  'w-full rounded-xl border bg-[#F8FAFC] px-3.5 py-2.5 text-base sm:text-sm text-[#0A1628] placeholder:text-slate-500 transition-colors focus:bg-white focus:border-[#0052cb] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cb]/20'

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
  const [showOptionalDetails, setShowOptionalDetails] = useState(false)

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
      failValidation('Please enter your full name (at least 2 characters).', 'fullName')
      return
    }
    if (!EMAIL_REGEX.test(workEmail.trim())) {
      failValidation('Please enter a valid work email address.', 'workEmail')
      return
    }
    if (intent === 'partner' && company.trim().length < 2) {
      failValidation('Please enter your organisation name for partnership enquiries.', 'company')
      return
    }
    if (message.trim().length < 10) {
      failValidation('Please share a brief description (at least 10 characters).', 'message')
      return
    }
    if (!consentAccepted) {
      failValidation('Please accept the privacy terms so we can respond to your enquiry.', 'consentAccepted')
      return
    }

    const metaPairs: string[] = [`Intent: ${activeConfig.tabLabel}`]
    let computedServiceInterest = serviceInterest.trim()
    let computedBudgetSlot = budgetRange.trim()

    if (intent === 'project') {
      computedServiceInterest = `[Project] ${serviceInterest.trim() || 'General Software / AI Project'}`
      if (timeline) metaPairs.push(`Timeline: ${timeline}`)
      if (budgetRange) metaPairs.push(`Budget: ${budgetRange}`)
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
      failValidation('Network error submitting enquiry. Your input has been preserved.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="rounded-2xl bg-white border border-slate-200/90 shadow-[0_10px_35px_-18px_rgba(10,22,40,0.12)] p-6 sm:p-8 space-y-6">
      <div className="space-y-4">
        <div
          role="tablist"
          aria-label="Select enquiry intent"
          className="flex items-center gap-1 border-b border-slate-200 overflow-x-auto no-scrollbar -mx-1 px-1"
        >
          {INTENT_CONFIGS.map((cfg) => {
            const isSelected = intent === cfg.id
            return (
              <button
                key={cfg.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleIntentChange(cfg.id)}
                className={`relative px-3 py-2.5 text-xs sm:text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer border-b-2 -mb-px ${
                  isSelected
                    ? 'border-[#0052cb] text-[#0052cb]'
                    : 'border-transparent text-slate-600 hover:text-[#0A1628]'
                }`}
              >
                {cfg.tabLabel}
              </button>
            )
          })}
        </div>

        <FormHeading className="font-bricolage text-xl sm:text-2xl font-bold tracking-tight text-[#0A1628]">
          {activeConfig.heading}
        </FormHeading>
      </div>

      {successData ? (
        <div
          ref={statusBannerRef}
          role="status"
          aria-live="polite"
          className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 sm:p-5 space-y-2 text-emerald-950"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-bricolage font-bold text-sm sm:text-base">
              <CheckCircle2 className="size-4.5 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>Enquiry received — {successData.referenceCode}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccessData(null)}
              className="text-xs font-semibold text-emerald-800 hover:underline cursor-pointer shrink-0"
            >
              New message
            </button>
          </div>
          <p className="text-xs sm:text-sm text-emerald-900 leading-relaxed">
            Assigned to <strong className="font-semibold">{successData.deskName}</strong>. Expected
            response: <strong className="font-semibold">{successData.responseSla}</strong>.
          </p>
        </div>
      ) : null}

      {errorMsg ? (
        <div
          ref={alertBannerRef}
          role="alert"
          aria-live="assertive"
          className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-2.5 text-rose-900 text-xs sm:text-sm"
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

        {/* Core 2-Column Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="lead-fullName" className="block text-xs font-semibold text-[#0A1628]">
              Full name *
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
              className={`${INPUT_BASE} ${
                invalidField === 'fullName'
                  ? 'border-rose-500 ring-2 ring-rose-200'
                  : 'border-slate-200'
              }`}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="lead-workEmail" className="block text-xs font-semibold text-[#0A1628]">
              Work email *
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
              className={`${INPUT_BASE} ${
                invalidField === 'workEmail'
                  ? 'border-rose-500 ring-2 ring-rose-200'
                  : 'border-slate-200'
              }`}
            />
          </div>
        </div>

        {/* Company + Primary Intent Context Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="lead-company" className="block text-xs font-semibold text-[#0A1628]">
              {intent === 'partner' ? 'Organisation *' : 'Company'}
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
              placeholder="Company name"
              className={`${INPUT_BASE} ${
                invalidField === 'company'
                  ? 'border-rose-500 ring-2 ring-rose-200'
                  : 'border-slate-200'
              }`}
            />
          </div>

          {intent === 'project' ? (
            <div className="space-y-1.5">
              <label htmlFor="lead-serviceInterest" className="block text-xs font-semibold text-[#0A1628]">
                Focus area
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
                <option value="">Select area</option>
                {serviceOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {intent === 'demo' ? (
            <div className="space-y-1.5">
              <label htmlFor="lead-product" className="block text-xs font-semibold text-[#0A1628]">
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
                <option value="">Select platform</option>
                {productOptions.map((prod) => (
                  <option key={prod} value={prod}>
                    {prod}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {intent === 'technical' ? (
            <div className="space-y-1.5">
              <label htmlFor="lead-technicalTopic" className="block text-xs font-semibold text-[#0A1628]">
                Review topic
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
                <option value="Cloud Hosting & Private VPC">Cloud &amp; Private VPC</option>
                <option value="AI Privacy & Human Guardrails">AI Guardrails</option>
              </select>
            </div>
          ) : null}

          {intent === 'partner' ? (
            <div className="space-y-1.5">
              <label htmlFor="lead-partnerType" className="block text-xs font-semibold text-[#0A1628]">
                Partner type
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
                <option value="">Select model</option>
                <option value="Technology / ISV Partner">Technology / ISV</option>
                <option value="Consulting / Agency Co-Delivery">Consulting / Co-Delivery</option>
                <option value="Regional Reseller / Channel">Regional Channel</option>
                <option value="Cloud / Infrastructure Ecosystem">Cloud Ecosystem</option>
              </select>
            </div>
          ) : null}

          {intent === 'support' ? (
            <div className="space-y-1.5">
              <label htmlFor="lead-supportProduct" className="block text-xs font-semibold text-[#0A1628]">
                Product or service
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
                <option value="">Select product / service</option>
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
          ) : null}
        </div>

        {/* Intent-specific compact secondary field (keeps total fields clean & lean) */}
        {intent === 'demo' ? (
          <div className="space-y-1.5">
            <label htmlFor="lead-meetingWindow" className="block text-xs font-semibold text-[#0A1628]">
              Preferred meeting window (optional)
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
              <option value="">Flexible — send calendar slots</option>
              <option value="Europe / UK Morning (08:00–12:00 UTC)">Europe / UK Morning (08:00–12:00 UTC)</option>
              <option value="Europe Afternoon / US East Morning (12:00–16:00 UTC)">
                EU Afternoon / US East Morning (12:00–16:00 UTC)
              </option>
              <option value="India / APAC Business Hours (10:00–18:00 IST)">
                India / APAC Hours (10:00–18:00 IST)
              </option>
            </select>
          </div>
        ) : null}

        {intent === 'technical' ? (
          <div className="space-y-1.5">
            <label htmlFor="lead-requestedDoc" className="block text-xs font-semibold text-[#0A1628]">
              Requested document or session (optional)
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
              <option value="">Select requested information</option>
              <option value="Security & Architecture Overview">Security &amp; Architecture Overview</option>
              <option value="Mutual NDA Pack">Mutual NDA Pack</option>
              <option value="Product Integration Specification">Product Integration Spec</option>
              <option value="Lead Architect Consultation">1:1 Technical Consultation</option>
            </select>
          </div>
        ) : null}

        {intent === 'partner' ? (
          <div className="space-y-1.5">
            <label htmlFor="lead-geography" className="block text-xs font-semibold text-[#0A1628]">
              Primary region (optional)
            </label>
            <select
              id="lead-geography"
              name="geography"
              value={geography}
              onChange={(e) => {
                setGeography(e.target.value)
                handleFieldChange()
              }}
              className={`${INPUT_BASE} border-slate-200`}
            >
              <option value="">Select region</option>
              <option value="North America">North America</option>
              <option value="UK & Europe">UK &amp; Europe</option>
              <option value="Middle East">Middle East</option>
              <option value="India & APAC">India &amp; APAC</option>
              <option value="Global / Multi-Region">Global / Multi-Region</option>
            </select>
          </div>
        ) : null}

        {intent === 'support' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="lead-supportCategory" className="block text-xs font-semibold text-[#0A1628]">
                Issue category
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
                <option value="">Select category</option>
                <option value="Access / Account">Access / Account</option>
                <option value="Integration / API">Integration / API</option>
                <option value="Performance / Availability">Performance / Availability</option>
                <option value="Billing / Licensing">Billing / Licensing</option>
                <option value="General Support">General Support</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="lead-supportImpact" className="block text-xs font-semibold text-[#0A1628]">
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
                <option value="">Select impact</option>
                <option value="Low — General question">Low — Question</option>
                <option value="Medium — Non-blocking">Medium — Non-blocking</option>
                <option value="High — Workflow impact">High — Workflow impact</option>
                <option value="Urgent — Production disruption">Urgent — Production</option>
              </select>
            </div>
          </div>
        ) : null}

        <div className="space-y-1.5">
          <label htmlFor="lead-message" className="block text-xs font-semibold text-[#0A1628]">
            How can we help? *
          </label>
          <textarea
            id="lead-message"
            name="message"
            required
            minLength={10}
            maxLength={5000}
            aria-invalid={invalidField === 'message'}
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

        {/* Progressive disclosure for optional Phone / Timeline / Budget (keeps form super clean) */}
        <div>
          <button
            type="button"
            onClick={() => setShowOptionalDetails((prev) => !prev)}
            aria-expanded={showOptionalDetails}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#0052cb] transition-colors cursor-pointer"
          >
            <ChevronDown
              className={`size-3.5 transition-transform ${showOptionalDetails ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
            <span>
              {showOptionalDetails
                ? 'Hide optional details'
                : intent === 'project'
                  ? 'Add phone, timeline, or budget (optional)'
                  : 'Add phone number (optional)'}
            </span>
          </button>

          {showOptionalDetails ? (
            <div
              className={`mt-3 grid grid-cols-1 gap-4 ${
                intent === 'project' ? 'sm:grid-cols-3' : 'sm:grid-cols-1'
              }`}
            >
              <div className="space-y-1.5">
                <label htmlFor="lead-phone" className="block text-xs font-semibold text-[#0A1628]">
                  Phone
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
                  placeholder="+91 / +1 / +44"
                  className={`${INPUT_BASE} border-slate-200`}
                />
              </div>

              {intent === 'project' ? (
                <>
                  <div className="space-y-1.5">
                    <label htmlFor="lead-timeline" className="block text-xs font-semibold text-[#0A1628]">
                      Timeline
                    </label>
                    <select
                      id="lead-timeline"
                      name="timeline"
                      value={timeline}
                      onChange={(e) => {
                        setTimeline(e.target.value)
                        handleFieldChange()
                      }}
                      className={`${INPUT_BASE} border-slate-200`}
                    >
                      <option value="">Select timeline</option>
                      <option value="Immediate (< 1 month)">&lt; 1 month</option>
                      <option value="1–3 months">1–3 months</option>
                      <option value="3–6 months">3–6 months</option>
                      <option value="Discovery / Planning">Discovery</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="lead-budgetRange" className="block text-xs font-semibold text-[#0A1628]">
                      Budget
                    </label>
                    <select
                      id="lead-budgetRange"
                      name="budgetRange"
                      value={budgetRange}
                      onChange={(e) => {
                        setBudgetRange(e.target.value)
                        handleFieldChange()
                      }}
                      className={`${INPUT_BASE} border-slate-200`}
                    >
                      <option value="">Prefer not to say</option>
                      <option value="Discovery / Scoping">Discovery First</option>
                      <option value="$25k - $75k">$25k – $75k</option>
                      <option value="$75k - $150k">$75k – $150k</option>
                      <option value="$150k - $300k">$150k – $300k</option>
                      <option value="$300k+">$300k+</option>
                    </select>
                  </div>
                </>
              ) : null}
            </div>
          ) : null}
        </div>

        <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-600 leading-relaxed pt-1">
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

        <div className="pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#0A1628] hover:bg-[#0052cb] px-6 py-3 text-sm font-semibold text-white transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>Sending...</span>
              </>
            ) : (
              <>
                <span>{activeConfig.submitLabel}</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
