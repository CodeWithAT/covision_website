import React from 'react'
import type { CompanyInformationGlobalDto, SaaSProductDto, ServiceDto } from '@covision/shared'
import { EnterpriseLeadForm, type LeadIntent } from './EnterpriseLeadForm'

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
  const contactEmail = companyInfo?.primaryContactEmail || 'covisioninfotech@zohomail.in'
  const HeadingTag = compactHeader ? 'h1' : 'h2'

  return (
    <section
      id="contact"
      className={`relative w-full bg-[#F9FAFB] font-inter-tight scroll-mt-24 ${
        compactHeader ? 'pt-6 pb-16 sm:pt-10 sm:pb-24' : 'border-t border-slate-200/80 py-16 sm:py-24'
      }`}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Column: Pure Editorial Calmness matching reference minimal style */}
          <aside
            aria-label="Direct contact information"
            className="lg:col-span-6 lg:pt-4 space-y-6"
          >
            <div className="inline-flex items-center gap-3">
              <span className="size-1.5 rounded-[2px] bg-[#0052cb]" aria-hidden="true" />
              <span className="h-px w-8 bg-slate-300" aria-hidden="true" />
              <span className="text-[11px] font-mono font-medium uppercase tracking-[0.2em] text-slate-600">
                Contact Us
              </span>
            </div>

            <HeadingTag className="font-bricolage text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-[-0.03em] text-[#0A1628] leading-[1.08] max-w-lg">
              Let&apos;s Build What&apos;s Next Together
            </HeadingTag>

            <p className="text-base sm:text-[17px] text-slate-700 leading-relaxed max-w-xl">
              Tell us about your product goals, operations, and what you want to build. Whether it is
              a focused software launch, an AI workflow, or platform modernisation, we will shape
              the right engineering team around it.
            </p>

            <hr className="border-t border-slate-200 my-6" />

            <div className="space-y-4 text-sm text-slate-600 leading-relaxed max-w-lg">
              <p>
                Share as much context as you can around timelines, integrations, and scope. The
                clearer the brief, the more practical our first conversation will be.
              </p>
              <p>
                We reply within one business day (Mon–Fri, IST) with clear next steps, relevant
                case studies, or demo scheduling. Mutual NDA available on request.
              </p>
              <p>
                Prefer email? Write to us at{' '}
                <a
                  href={`mailto:${contactEmail}`}
                  className="font-semibold text-[#0A1628] hover:text-[#0052cb] transition-colors"
                >
                  {contactEmail}
                </a>
                .
              </p>
            </div>
          </aside>

          {/* Right Column: Clean Editorial Form Card */}
          <div className="lg:col-span-6">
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
