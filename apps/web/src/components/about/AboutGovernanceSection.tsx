import type { CompanyInformationGlobalDto } from '@covision/shared'
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Globe2,
  Mail,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { sanitizePublicClaimText } from '../../lib/credibility-governance'
import { LEGAL_POLICY_LINKS } from '../../lib/legal-policies'
import { SectionEyebrow } from '../ui/SectionEyebrow'
import { SmartLink } from '../ui/SmartLink'

interface AboutGovernanceSectionProps {
  companyInfo: CompanyInformationGlobalDto | null
}

const OWNERSHIP_STREAMS = [
  {
    stream: 'Engineering Architecture & Delivery',
    scope: 'System boundaries, API contracts, relational database design, and peer code review.',
    accountability: 'Maintains technical feasibility, documentation, and staged deployment readiness.',
  },
  {
    stream: 'AI & Autonomous Workflow Engineering',
    scope: 'Applied retrieval pipelines, structured prompt evaluation, and human approval checkpoints.',
    accountability: 'Ensures predictable model behavior and bounded data access inside client environments.',
  },
  {
    stream: 'Cloud Infrastructure & Reliability',
    scope: 'Environment provisioning, observability instrumentation, backup checks, and release hygiene.',
    accountability: 'Coordinates low-disruption cutovers and clear runbooks with client engineering teams.',
  },
  {
    stream: 'Product Design & Accessibility',
    scope: 'Workflow simplification, design systems, and WCAG 2.2 Level AA target usability.',
    accountability: 'Validates keyboard flows, clear hierarchy, and responsive layout across viewports.',
  },
  {
    stream: 'Security, Privacy & Commercial Governance',
    scope: 'Mutual non-disclosure onboarding, written Statements of Work, and escalation channels.',
    accountability: 'Aligns scope, currency, acceptance criteria, and support expectations before work starts.',
  },
] as const

const COMMERCIAL_MODELS = [
  {
    title: 'Discovery & Architecture Scoping',
    fit: 'Teams validating feasibility, legacy constraints, or AI workflow readiness before committing a build budget.',
    structure: 'Time-boxed discovery workshop producing an architecture note, integration map, and milestone estimate.',
  },
  {
    title: 'Fixed-Milestone Software Delivery',
    fit: 'Well-defined portals, integrations, or modernization phases with clear target outputs.',
    structure: 'Stage-gated milestones reviewed against agreed written acceptance criteria before handover.',
  },
  {
    title: 'Dedicated Engineering Pod',
    fit: 'Continuous product iteration alongside your internal product or platform owners.',
    structure: 'Recurring sprint cadence with weekly written progress notes, shared issue tracking, and live demos.',
  },
  {
    title: 'SaaS Platform Evaluation & Pilot',
    fit: 'Buyers assessing Multi-Tenant CRM, Enterprise HRMS & ATS, or Wealthfound FinTech Infrastructure.',
    structure: 'Guided sandbox walkthrough followed by scoped onboarding configuration under written licensing terms.',
  },
] as const

export function AboutGovernanceSection({ companyInfo }: AboutGovernanceSectionProps) {
  const legalEntity = sanitizePublicClaimText(
    companyInfo?.legalEntityName?.trim() || 'CoVision Infotech Private Limited',
  )
  const contactEmail = sanitizePublicClaimText(
    companyInfo?.primaryContactEmail?.trim() || 'contact@covisioninfotech.com',
  )

  return (
    <>
      <section
        id="company-facts"
        className="py-16 md:py-24 px-6 md:px-12 bg-slate-50 dark:bg-[#0B132B] border-t border-slate-200/80 dark:border-[#3A506B]/85"
      >
        <div className="max-w-7xl mx-auto">
          <SectionEyebrow number="02" label="Company Identity & International Readiness" />
          <div className="mt-4 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h2 className="font-bricolage text-3xl md:text-4xl font-bold text-[#0A1628] dark:text-white">
                Corporate entity details &amp; global delivery standards
              </h2>
              <p className="mt-3 text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
                Confirmed corporate entity records, operating hours, and cross-border contracting standards for enterprise procurement and legal teams.
              </p>
            </div>
            <SmartLink
              href="/security"
              className="shrink-0 inline-flex items-center gap-2 rounded-full bg-white dark:bg-[#1C2541] border border-slate-300 dark:border-[#3A506B]/85 px-5 py-2.5 text-xs font-semibold text-[#0A1628] dark:text-white hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-[#0052cb] dark:text-slate-200" aria-hidden="true" />
              <span>View Security &amp; Trust Center</span>
            </SmartLink>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-6">
              <Building2 className="w-5 h-5 text-[#0052cb] dark:text-slate-200" aria-hidden="true" />
              <div className="mt-4 text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-300 font-semibold">
                Legal Entity
              </div>
              <div className="mt-1.5 font-bricolage text-lg font-bold text-[#0A1628] dark:text-white">
                {legalEntity}
              </div>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Registered office details, tax records, and direct executive contacts are shared directly inside engagement agreements and mutual NDA packs.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-6">
              <Mail className="w-5 h-5 text-[#0052cb] dark:text-slate-200" aria-hidden="true" />
              <div className="mt-4 text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-300 font-semibold">
                Official Contact Channel
              </div>
              <a
                href={`mailto:${contactEmail}`}
                className="mt-1.5 block font-bricolage text-base font-bold text-[#0052cb] dark:text-slate-200 hover:underline break-all"
              >
                {contactEmail}
              </a>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                All international buyer enquiries, privacy notices, and partner proposals can also be routed via our structured intake at{' '}
                <SmartLink href="/contact" className="text-[#0052cb] dark:text-slate-200 font-semibold hover:underline">
                  /contact
                </SmartLink>
                .
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-6">
              <Clock className="w-5 h-5 text-[#0052cb] dark:text-slate-200" aria-hidden="true" />
              <div className="mt-4 text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-300 font-semibold">
                Operating Hours &amp; Time Zone
              </div>
              <div className="mt-1.5 font-bricolage text-lg font-bold text-[#0A1628] dark:text-white">
                Mon–Fri, 09:00–18:00 IST
              </div>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Explicit UTC+5:30 baseline with pre-scheduled overlap windows for UK/EU mornings and North America East Coast early hours. Initial inquiry reply target: 1 business day.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-6">
              <Globe2 className="w-5 h-5 text-[#0052cb] dark:text-slate-200" aria-hidden="true" />
              <div className="mt-4 text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-300 font-semibold">
                Cross-Border Contracting
              </div>
              <div className="mt-1.5 font-bricolage text-lg font-bold text-[#0A1628] dark:text-white">
                International Readiness
              </div>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Unambiguous DD MMM YYYY dates, neutral business English, and transparent SOW confirmation of currency, applicable taxes, and governing law.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        id="ownership"
        className="scroll-mt-24 py-16 md:py-24 px-6 md:px-12 bg-white dark:bg-[#1C2541] border-t border-slate-200/80 dark:border-[#3A506B]/85"
      >
        <div className="max-w-7xl mx-auto">
          <SectionEyebrow number="03" label="Leadership & Delivery Ownership" />
          <div className="mt-4 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h2 className="font-bricolage text-3xl md:text-4xl font-bold text-[#0A1628] dark:text-white">
                Dedicated practice ownership &amp; direct leadership
              </h2>
              <p className="mt-3 text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
                Every client engagement is backed by dedicated architectural, delivery, security, and commercial leads accountable through go-live and support.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <SmartLink
                href="/case-studies"
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] px-4 py-2 text-xs font-semibold text-[#0A1628] dark:text-white hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors"
              >
                <span>Selected Case Studies</span>
              </SmartLink>
              <SmartLink
                href="/careers"
                className="inline-flex items-center gap-2 rounded-full bg-[#0A1628] dark:bg-[#7CD5C7] px-4 py-2 text-xs font-semibold text-white dark:text-[#0B132B] hover:bg-[#0052cb] dark:hover:bg-[#91DFD3] transition-colors"
              >
                <span>Open Engineering Roles</span>
              </SmartLink>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {OWNERSHIP_STREAMS.map((item) => (
              <div
                key={item.stream}
                className="rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-slate-50/70 dark:bg-[#1C2541] p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#0052cb] dark:text-slate-200 font-bold">
                    <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Ownership Stream</span>
                  </div>
                  <h3 className="mt-3 font-bricolage text-lg font-bold text-[#0A1628] dark:text-white">
                    {item.stream}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.scope}</p>
                </div>
                <p className="mt-4 pt-3 border-t border-slate-200/90 dark:border-[#3A506B]/85 text-xs text-slate-500 dark:text-slate-300 leading-relaxed">
                  {item.accountability}
                </p>
              </div>
            ))}

            <div className="rounded-2xl border border-blue-200/80 dark:border-[#3A506B]/85 bg-blue-50/50 dark:bg-[#1C1C22] p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#0052cb] dark:text-slate-200 font-bold">
                  <Briefcase className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Client References &amp; Diligence</span>
                </div>
                <h3 className="mt-3 font-bricolage text-lg font-bold text-[#0A1628] dark:text-white">
                  Confidential portfolio verification
                </h3>
                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  Public case studies omit sensitive customer identifiers where NDA terms apply. Direct client reference conversations or deeper architecture demos are arranged selectively during formal procurement.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-blue-200/70 dark:border-[#3A506B]/85">
                <SmartLink
                  href="/contact?intent=technical"
                  className="text-xs font-semibold text-[#0052cb] dark:text-slate-200 hover:underline"
                >
                  Request Diligence Walkthrough →
                </SmartLink>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="commercial"
        className="py-16 md:py-24 px-6 md:px-12 bg-slate-50 dark:bg-[#0B132B] border-t border-slate-200/80 dark:border-[#3A506B]/85"
      >
        <div className="max-w-7xl mx-auto">
          <SectionEyebrow number="04" label="Commercial Clarity & Engagement Process" />
          <div className="mt-4 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h2 className="font-bricolage text-3xl md:text-4xl font-bold text-[#0A1628] dark:text-white">
                Transparent commercial options &amp; contracting workflow
              </h2>
              <p className="mt-3 text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
                Public pages explain how we structure projects cleanly; exact pricing, billing schedules, IP assignment, and support terms are confirmed in writing inside your proposal before kick-off.
              </p>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
            {COMMERCIAL_MODELS.map((model) => (
              <div key={model.title} className="rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-6 md:p-7">
                <h3 className="font-bricolage text-xl font-bold text-[#0A1628] dark:text-white">{model.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  <span className="font-semibold text-[#0A1628] dark:text-white">Best fit:</span> {model.fit}
                </p>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  <span className="font-semibold text-[#0A1628] dark:text-white">Structure:</span> {model.structure}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-6 md:p-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7">
                <h3 className="font-bricolage text-lg font-bold text-[#0A1628] dark:text-white">
                  What happens after you submit an inquiry
                </h3>
                <ul className="mt-4 space-y-3 text-sm text-slate-700 dark:text-slate-300">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#0052cb] dark:text-slate-200 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Acknowledgement within 1 business day (Mon–Fri, IST / UTC+5:30) with suggested scheduling slots.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#0052cb] dark:text-slate-200 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Optional mutual non-disclosure agreement executed prior to accessing private codebases or datasets.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#0052cb] dark:text-slate-200 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Written technical scoping summary outlining deliverables, risks, currency, and commercial terms.</span>
                  </li>
                </ul>
              </div>

              <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-[#3A506B]/85 pt-6 lg:pt-0 lg:pl-8">
                <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                  <FileText className="w-4 h-4 text-[#0052cb] dark:text-slate-200" aria-hidden="true" />
                  <span>Published Policy Directory</span>
                </div>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                  {LEGAL_POLICY_LINKS.map((policy) => (
                    <SmartLink
                      key={policy.slug}
                      href={policy.href}
                      className="text-sm font-medium text-[#0052cb] dark:text-slate-200 hover:underline"
                    >
                      {policy.label} →
                    </SmartLink>
                  ))}
                  <SmartLink href="/security" className="text-sm font-semibold text-[#0A1628] dark:text-white hover:text-[#0052cb] dark:hover:text-[#7CD5C7]">
                    Security &amp; Responsible Disclosure →
                  </SmartLink>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
