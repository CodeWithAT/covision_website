import React, { useState } from 'react'
import { ArrowRight, Building2, Check, Clock, Copy, Mail, MapPin, ShieldCheck } from 'lucide-react'
import type { CompanyInformationGlobalDto, SaaSProductDto, ServiceDto } from '@covision/shared'
import { EnterpriseLeadForm, type LeadIntent } from './EnterpriseLeadForm'
import { SectionEyebrow } from '../ui/SectionEyebrow'
import { SmartLink } from '../ui/SmartLink'

interface ArchitecturalContactSectionProps {
  companyInfo: CompanyInformationGlobalDto | null
  services: ServiceDto[]
  products?: SaaSProductDto[]
  defaultIntent?: LeadIntent
  defaultProduct?: string
  defaultService?: string
  defaultEmail?: string
  sectionNumber?: string
  compactHeader?: boolean
}

const ENGAGEMENT_STEPS = [
  {
    step: '01',
    title: 'Direct scope review',
    detail: 'Senior architects review your objectives, architecture context, and target milestones.',
  },
  {
    step: '02',
    title: 'Clear plan within 1 business day',
    detail: 'Receive practical next steps, relevant product demo agenda, or proposed call times.',
  },
  {
    step: '03',
    title: 'Mutual NDA ready',
    detail: 'Confidentiality coverage is available before any proprietary systems or datasets are shared.',
  },
] as const

export const ArchitecturalContactSection: React.FC<ArchitecturalContactSectionProps> = ({
  companyInfo,
  services,
  products = [],
  defaultIntent = 'project',
  defaultProduct = '',
  defaultService = '',
  defaultEmail = '',
  sectionNumber = '06',
  compactHeader = false,
}) => {
  const [copiedEmail, setCopiedEmail] = useState(false)
  const AsideHeading = compactHeader ? 'h2' : 'h3'

  const verifiedOffices = (companyInfo?.offices || []).filter(
    (o) => o.verificationStatus === 'VERIFIED',
  )
  const verifiedPhones = (companyInfo?.phones || []).filter(
    (p) => p.verificationStatus === 'VERIFIED',
  )
  const contactEmail = companyInfo?.primaryContactEmail || 'covisioninfotech@zohomail.in'

  const handleCopyEmail = () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return
    void navigator.clipboard
      .writeText(contactEmail)
      .then(() => {
        setCopiedEmail(true)
        window.setTimeout(() => setCopiedEmail(false), 2200)
      })
      .catch(() => {})
  }

  return (
    <section
      id="contact"
      className={`relative w-full bg-[#F8FAFC] overflow-hidden border-t border-slate-200/80 font-inter-tight scroll-mt-24 ${
        compactHeader ? 'py-12 md:py-16' : 'section-y'
      }`}
    >
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {!compactHeader ? (
          <div className="flex flex-col items-center text-center max-w-2xl mx-auto mb-10 sm:mb-12">
            <SectionEyebrow number={sectionNumber} label="Get in Touch" tone="dark" className="mb-3" />

            <h2 className="text-3xl sm:text-4xl md:text-[2.75rem] font-bold text-[#0A1628] tracking-[-0.03em] font-bricolage leading-[1.08]">
              Start a conversation with{' '}
              <span className="text-[#0052cb]">CoVision Infotech</span>
            </h2>

            <p className="mt-3.5 text-sm sm:text-base text-[#425466] max-w-xl leading-relaxed">
              Share your software, AI, or platform requirements. Senior delivery leads respond with
              practical next steps—never generic sales scripts.
            </p>
          </div>
        ) : null}

        {/* Grounded 2-Column Enterprise Advisory + Structured Enquiry Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Left Column: Direct Channels & What Happens Next */}
          <aside
            aria-label="Direct contact details and engagement process"
            className="lg:col-span-5 rounded-2xl sm:rounded-3xl bg-[#0A1628] text-white p-7 sm:p-9 border border-slate-800/90 shadow-lg flex flex-col justify-between gap-8 relative overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-[#0052cb]"
            />

            <div className="space-y-6">
              <div className="space-y-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#38bdf8]">
                  Direct Channels
                </span>
                <AsideHeading className="font-bricolage text-2xl font-bold tracking-tight text-white">
                  Connect directly with our delivery team
                </AsideHeading>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Work directly with solutions architects and product leads across software
                  engineering, applied AI, cloud, and SaaS.
                </p>
              </div>

              {/* Copyable Direct Email Card */}
              <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-slate-300">
                    <Mail className="size-3.5 text-[#38bdf8]" aria-hidden="true" />
                    <span>Primary Desk</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    aria-label={copiedEmail ? 'Email copied to clipboard' : 'Copy contact email'}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.07] hover:bg-white/[0.14] border border-white/10 text-[11px] font-medium text-slate-200 transition-colors cursor-pointer"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="size-3 text-emerald-400" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-3 text-slate-300" aria-hidden="true" />
                        <span>Copy email</span>
                      </>
                    )}
                  </button>
                </div>

                <a
                  href={`mailto:${contactEmail}`}
                  className="block font-semibold text-sm sm:text-base text-white hover:text-[#38bdf8] truncate transition-colors"
                >
                  {contactEmail}
                </a>
              </div>

              {/* Clean Corporate Metadata List */}
              <div className="space-y-3.5 text-xs">
                <div className="flex items-start gap-3 text-slate-300">
                  <Clock className="size-4 text-[#38bdf8] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-semibold text-white">Within 1 business day</div>
                    <div className="text-slate-300 mt-0.5">
                      Mon–Fri, 09:00–18:00 IST (UTC+5:30) • EU &amp; US morning overlap
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3 text-slate-300">
                  <Building2 className="size-4 text-[#38bdf8] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-semibold text-white">
                      {companyInfo?.legalEntityName || 'CoVision Infotech Private Limited'}
                    </div>
                    <div className="text-slate-300 mt-0.5">Registered Corporate Entity</div>
                  </div>
                </div>

                {verifiedPhones.map((phone, idx) => (
                  <div key={`${phone.label}-${idx}`} className="flex items-start gap-3 text-slate-300">
                    <ShieldCheck className="size-4 text-[#38bdf8] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <div className="font-semibold text-white">{phone.phoneNumber}</div>
                      <div className="text-slate-300 mt-0.5">{phone.label}</div>
                    </div>
                  </div>
                ))}

                {verifiedOffices.length > 0 ? (
                  <div className="flex items-start gap-3 text-slate-300">
                    <MapPin className="size-4 text-[#38bdf8] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <div className="font-semibold text-white">
                        {verifiedOffices.map((o) => `${o.city}, ${o.country}`).join(' • ')}
                      </div>
                      <div className="text-slate-300 mt-0.5">Verified Offices</div>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Calm "What Happens Next" Steps */}
            <div className="pt-6 border-t border-white/10 space-y-4">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300">
                What happens after you write
              </div>

              <ol className="space-y-3.5">
                {ENGAGEMENT_STEPS.map((item) => (
                  <li key={item.step} className="flex items-start gap-3">
                    <span className="inline-flex items-center justify-center size-6 rounded-full bg-white/[0.08] border border-white/15 font-mono text-[10px] font-bold text-[#38bdf8] shrink-0 mt-0.5">
                      {item.step}
                    </span>
                    <div className="text-xs leading-relaxed">
                      <span className="font-semibold text-white">{item.title}</span>{' '}
                      <span className="text-slate-300">— {item.detail}</span>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-300 inline-flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5 text-emerald-400" aria-hidden="true" />
                  <span>Mutual NDA available</span>
                </span>
                <SmartLink
                  href="/security"
                  className="inline-flex items-center gap-1 font-semibold text-[#38bdf8] hover:text-white transition-colors"
                >
                  <span>Security &amp; Trust Center</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </SmartLink>
              </div>
            </div>
          </aside>

          {/* Right Column: Grounded White Structured Enquiry Form */}
          <div className="lg:col-span-7 flex flex-col">
            <EnterpriseLeadForm
              services={services}
              products={products}
              defaultIntent={defaultIntent}
              defaultProduct={defaultProduct}
              defaultService={defaultService}
              defaultEmail={defaultEmail}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
