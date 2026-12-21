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
  const contactEmail = companyInfo?.primaryContactEmail || 'contact@covisioninfotech.com'
  const HeadingTag = compactHeader ? 'h1' : 'h2'

  return (
    <section
      id="contact"
      className={`relative w-full bg-[#F9FAFB] dark:bg-[#0B132B] font-inter-tight scroll-mt-20 ${
        compactHeader ? 'pt-3 pb-10 sm:pt-4 sm:pb-12' : 'border-t border-slate-200/80 dark:border-[#3A506B]/65 py-10 sm:py-14'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Balanced Editorial Context fitting in single viewport */}
          <aside
            aria-label="Direct contact information"
            className="lg:col-span-5 space-y-5"
          >
            <div className="inline-flex items-center gap-3">
              <span className="size-1.5 rounded-[2px] bg-[#0052cb] dark:bg-[#7CD5C7]" aria-hidden="true" />
              <span className="h-px w-8 bg-slate-300 dark:bg-white/20" aria-hidden="true" />
              <span className="text-[0.6875rem] font-mono font-medium uppercase tracking-[0.2em] text-slate-600 dark:text-slate-300">
                Contact Us
              </span>
            </div>

            <HeadingTag className="font-bricolage text-3xl sm:text-4xl lg:text-[2.6rem] font-bold tracking-[-0.03em] text-[#0A1628] dark:text-white leading-[1.08]">
              Let&apos;s Build What&apos;s Next Together
            </HeadingTag>

            <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed max-w-md">
              Tell us about your software goals, AI workflow, or product timeline. We&apos;ll shape
              the right engineering team and practical next steps around it.
            </p>

            <hr className="border-t border-slate-200 dark:border-[#3A506B]/65 my-4" />

            <div className="space-y-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-md">
              <p>
                We reply within <strong className="font-semibold text-[#0A1628] dark:text-white">1 business day</strong>{' '}
                (Mon–Fri, IST) with practical next steps or demo scheduling. Mutual NDA available on
                request.
              </p>
              <p>
                Prefer email? Write to us at{' '}
                <a
                  href={`mailto:${contactEmail}`}
                  className="font-semibold text-[#0A1628] dark:text-slate-100 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors"
                >
                  {contactEmail}
                </a>
                .
              </p>
            </div>
          </aside>

          {/* Right Column: Compact Single-View Form Card */}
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
