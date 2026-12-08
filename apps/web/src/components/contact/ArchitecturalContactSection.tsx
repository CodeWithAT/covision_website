import React, { Suspense, lazy, useSyncExternalStore } from 'react'
import { motion } from 'framer-motion'
import { Building2, Clock, Mail, MapPin, ShieldCheck } from 'lucide-react'
import type { CompanyInformationGlobalDto, SaaSProductDto, ServiceDto } from '@covision/shared'
import { EnterpriseLeadForm, type LeadIntent } from './EnterpriseLeadForm'
import { SectionEyebrow } from '../ui/SectionEyebrow'

const LazyGlobeWireframe = lazy(() =>
  import('./GlobeWireframe').then((m) => ({ default: m.GlobeWireframe })),
)

interface ArchitecturalContactSectionProps {
  companyInfo: CompanyInformationGlobalDto | null
  services: ServiceDto[]
  products?: SaaSProductDto[]
  defaultIntent?: LeadIntent
  defaultProduct?: string
  defaultService?: string
  defaultEmail?: string
  sectionNumber?: string
}

const subscribeNoop = () => () => {}

export const ArchitecturalContactSection: React.FC<ArchitecturalContactSectionProps> = ({
  companyInfo,
  services,
  products = [],
  defaultIntent = 'project',
  defaultProduct = '',
  defaultService = '',
  defaultEmail = '',
  sectionNumber = '06',
}) => {
  const clientMounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  )

  const verifiedOffices = (companyInfo?.offices || []).filter(
    (o) => o.verificationStatus === 'VERIFIED',
  )
  const verifiedPhones = (companyInfo?.phones || []).filter(
    (p) => p.verificationStatus === 'VERIFIED',
  )
  const contactEmail = companyInfo?.primaryContactEmail || 'contact@covisioninfotech.com'

  return (
    <section
      id="contact"
      className="relative w-full bg-paper section-y overflow-hidden border-t border-slate-200/60 font-inter-tight"
    >
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center max-w-3xl mx-auto mb-10 sm:mb-12">
          <SectionEyebrow
            number={sectionNumber}
            label="Contact"
            tone="dark"
            className="mb-4"
          />

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#0A1628] tracking-[-0.03em] font-bricolage leading-[1.06]">
            Take the next step with{' '}
            <span className="font-editorial italic font-normal text-[#0052cb]">
              CoVision Infotech
            </span>
          </h2>

          <p className="mt-4 text-base text-slate-600 max-w-xl leading-relaxed">
            Tell us about your project. We reply with a practical plan and clear next steps. NDA available on request.
          </p>
        </div>

        {/* Two-Column Architectural Dark Channels + White Form Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Dark Card (#070b14) with D3 GlobeWireframe */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 rounded-3xl bg-[#070b14] text-white p-7 sm:p-9 stripe-card-dark flex flex-col justify-between overflow-hidden relative"
          >
            <div className="space-y-6 relative z-10">
              <div className="space-y-2">
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#38bdf8]">
                  Direct Contact
                </span>
                <h3 className="font-bricolage text-2xl sm:text-3xl font-bold text-white">
                  Connect With Our Team
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  Speak directly with our senior leaders about custom software, AI automation, cloud growth, or SaaS products.
                </p>
              </div>

              <div className="space-y-3">
                <a
                  href={`mailto:${contactEmail}`}
                  className="group flex items-center gap-3.5 p-3.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition-all"
                >
                  <div className="size-10 rounded-xl bg-blue-500/20 border border-blue-400/30 text-[#38bdf8] flex items-center justify-center shrink-0">
                    <Mail className="size-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-bold text-white group-hover:text-sky-300 truncate transition-colors">
                        {contactEmail}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-500/15 text-sky-300 border border-blue-400/20 shrink-0">
                        Verified Desk
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">Executive &amp; Client Scoping</p>
                  </div>
                </a>

                <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                  <div className="size-10 rounded-xl bg-blue-500/20 border border-blue-400/30 text-[#38bdf8] flex items-center justify-center shrink-0">
                    <Building2 className="size-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-xs sm:text-sm font-bold text-white block truncate">
                      {companyInfo?.legalEntityName || 'CoVision Infotech Private Limited'}
                    </span>
                    <p className="text-[11px] text-slate-400 mt-0.5">Registered Corporate Entity</p>
                  </div>
                </div>

                {verifiedPhones.map((phone, idx) => (
                  <div
                    key={`${phone.label}-${idx}`}
                    className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white/[0.04] border border-white/10"
                  >
                    <div className="size-10 rounded-xl bg-blue-500/20 border border-blue-400/30 text-[#38bdf8] flex items-center justify-center shrink-0">
                      <ShieldCheck className="size-4.5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-xs sm:text-sm font-bold text-white block">
                        {phone.phoneNumber}
                      </span>
                      <p className="text-[11px] text-slate-400 mt-0.5">{phone.label}</p>
                    </div>
                  </div>
                ))}

                {verifiedOffices.length > 0 ? (
                  <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                    <div className="size-10 rounded-xl bg-blue-500/20 border border-blue-400/30 text-[#38bdf8] flex items-center justify-center shrink-0">
                      <MapPin className="size-4.5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-xs sm:text-sm font-bold text-white block">
                        {verifiedOffices.map((o) => `${o.city}, ${o.country}`).join(' • ')}
                      </span>
                      <p className="text-[11px] text-slate-400 mt-0.5">Verified Regional Offices</p>
                    </div>
                  </div>
                ) : null}
                <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                  <div className="size-10 rounded-xl bg-blue-500/20 border border-blue-400/30 text-[#38bdf8] flex items-center justify-center shrink-0">
                    <Clock className="size-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-xs sm:text-sm font-bold text-white block">
                      Response Window: Within 1 Business Day
                    </span>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Mon–Fri, 09:00–18:00 IST (UTC+5:30) • Overlapping EU &amp; US morning hours
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive 3D Wireframe Globe (Client-only D3 mount for SSR safety) */}
            <div className="relative mt-6 pt-5 border-t border-white/10 flex flex-col items-center">
              <div className="w-full flex items-center justify-between text-xs text-slate-300 font-medium mb-3">
                <span className="inline-flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                  <span className="text-slate-200 font-semibold">Global Delivery Architecture</span>
                </span>
                <span className="text-sky-400 font-mono text-[11px]">Interactive Node Mesh</span>
              </div>

              <div className="relative w-full overflow-hidden h-56 sm:h-64 rounded-2xl bg-black/30 border border-white/5 flex items-center justify-center">
                {clientMounted ? (
                  <Suspense
                    fallback={
                      <div className="text-xs font-mono text-slate-500 uppercase tracking-widest">
                        Global Delivery Topology
                      </div>
                    }
                  >
                    <LazyGlobeWireframe
                      className="w-full h-full max-w-[320px] aspect-square"
                      variant="wireframe"
                      autoRotate
                      autoRotateSpeed={0.45}
                    />
                  </Suspense>
                ) : (
                  <div className="text-xs font-mono text-slate-500 uppercase tracking-widest">
                    Global Delivery Topology
                  </div>
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#070b14] to-transparent"
                />
              </div>

              <div className="w-full mt-4 flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-white/10">
                <span className="font-mono text-[11px] text-slate-400">Open Cloud Standard</span>
                <span className="text-[11px] text-slate-400 font-medium">Confidential &amp; Secure</span>
                <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                  <div className="size-10 rounded-xl bg-blue-500/20 border border-blue-400/30 text-[#38bdf8] flex items-center justify-center shrink-0">
                    <Clock className="size-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-xs sm:text-sm font-bold text-white block">
                      Response Window: Within 1 Business Day
                    </span>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Mon–Fri, 09:00–18:00 IST (UTC+5:30) • Overlapping EU &amp; US morning hours
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right White Card: Architectural Brief Lead Form */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 flex flex-col"
          >
            <EnterpriseLeadForm
              services={services}
              products={products}
              defaultIntent={defaultIntent}
              defaultProduct={defaultProduct}
              defaultService={defaultService}
              defaultEmail={defaultEmail}
              heading="Discuss a Software or AI Project"
            />
          </motion.div>
        </div>
      </div>
    </section>
  )
}
