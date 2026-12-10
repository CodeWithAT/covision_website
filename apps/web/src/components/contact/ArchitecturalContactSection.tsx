import React, { useState } from 'react'
import { ArrowUpRight, Check, Copy } from 'lucide-react'
import type { CompanyInformationGlobalDto, SaaSProductDto, ServiceDto } from '@covision/shared'
import { EnterpriseLeadForm, type LeadIntent } from './EnterpriseLeadForm'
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

export const ArchitecturalContactSection: React.FC<ArchitecturalContactSectionProps> = ({
  companyInfo,
  services,
  products = [],
  defaultIntent = 'project',
  defaultProduct = '',
  defaultService = '',
  defaultEmail = '',
  compactHeader = false,
}) => {
  const [copiedEmail, setCopiedEmail] = useState(false)

  const verifiedOffices = (companyInfo?.offices || []).filter(
    (o) => o.verificationStatus === 'VERIFIED',
  )
  const verifiedPhones = (companyInfo?.phones || []).filter(
    (p) => p.verificationStatus === 'VERIFIED',
  )
  const contactEmail = companyInfo?.primaryContactEmail || 'covisioninfotech@zohomail.in'
  const HeadingTag = compactHeader ? 'h1' : 'h2'

  const handleCopyEmail = () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return
    void navigator.clipboard
      .writeText(contactEmail)
      .then(() => {
        setCopiedEmail(true)
        window.setTimeout(() => setCopiedEmail(false), 2000)
      })
      .catch(() => {})
  }

  return (
    <section
      id="contact"
      className={`relative w-full bg-white font-inter-tight scroll-mt-24 ${
        compactHeader ? 'py-6 sm:py-10' : 'border-t border-slate-200/80 section-y'
      }`}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Column: Minimal Editorial Context (No Heavy Dark Slab) */}
          <aside
            aria-label="Direct contact information"
            className="lg:col-span-5 lg:pt-2 space-y-8"
          >
            <div className="space-y-4">
              <div className="text-[11px] font-mono font-semibold uppercase tracking-[0.18em] text-[#0052cb]">
                Contact
              </div>

              <HeadingTag className="font-bricolage text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#0A1628] leading-[1.08]">
                Let&apos;s build what&apos;s next for your business.
              </HeadingTag>

              <p className="text-sm sm:text-base text-[#425466] leading-relaxed max-w-md">
                Tell us what you&apos;re planning. A senior lead replies within one business day
                with practical next steps.
              </p>
            </div>

            <dl className="divide-y divide-slate-200/80 border-y border-slate-200/80 text-sm">
              <div className="py-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <dt className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                    Email
                  </dt>
                  <dd className="mt-0.5 truncate">
                    <a
                      href={`mailto:${contactEmail}`}
                      className="font-semibold text-[#0A1628] hover:text-[#0052cb] transition-colors"
                    >
                      {contactEmail}
                    </a>
                  </dd>
                </div>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  aria-label={copiedEmail ? 'Email copied to clipboard' : 'Copy email address'}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] hover:border-slate-300 text-xs font-medium text-slate-700 transition-colors cursor-pointer shrink-0"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="size-3.5 text-emerald-600" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-3.5 text-slate-500" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <div className="py-4">
                <dt className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                  Response time
                </dt>
                <dd className="mt-0.5 text-sm font-medium text-[#0A1628]">
                  Within 1 business day{' '}
                  <span className="font-normal text-slate-600">(Mon–Fri, IST)</span>
                </dd>
              </div>

              {verifiedPhones.length > 0 ? (
                <div className="py-4">
                  <dt className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                    Phone
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium text-[#0A1628]">
                    {verifiedPhones.map((p) => p.phoneNumber).join(' • ')}
                  </dd>
                </div>
              ) : null}

              {verifiedOffices.length > 0 ? (
                <div className="py-4">
                  <dt className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                    Offices
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium text-[#0A1628]">
                    {verifiedOffices.map((o) => `${o.city}, ${o.country}`).join(' • ')}
                  </dd>
                </div>
              ) : null}

              <div className="py-4 flex items-center justify-between gap-3">
                <div>
                  <dt className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                    Confidentiality
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium text-[#0A1628]">
                    Mutual NDA available
                  </dd>
                </div>
                <SmartLink
                  href="/security"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0052cb] hover:underline shrink-0"
                >
                  <span>Security</span>
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </SmartLink>
              </div>
            </dl>
          </aside>

          {/* Right Column: Clean Minimal Form Surface */}
          <div className="lg:col-span-7">
            <EnterpriseLeadForm
              services={services}
              products={products}
              defaultIntent={defaultIntent}
              defaultProduct={defaultProduct}
              defaultService={defaultService}
              defaultEmail={defaultEmail}
              headingTag={compactHeader ? 'h2' : 'h3'}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
