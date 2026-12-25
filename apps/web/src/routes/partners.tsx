import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import {
  Briefcase,
  CheckCircle2,
  GitBranch,
  Handshake,
  Layers,
  ShieldCheck,
} from 'lucide-react'
import { serializeJsonLdSafe } from '@covision/shared'
import { ArchitecturalContactSection } from '../components/contact/ArchitecturalContactSection'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { ContinueExploringStrip } from '../components/shared/ContinueExploringStrip'
import { CmsErrorBanner } from '../components/ui/CmsStates'
import { HoverArrow } from '../components/ui/HoverArrow'
import { SectionEyebrow } from '../components/ui/SectionEyebrow'
import { SmartLink } from '../components/ui/SmartLink'
import { resolvePublicMediaBaseUrl } from '../lib/media-url'
import { buildHeadMeta, buildWebPageSchema, resolveCanonicalBaseUrl } from '../lib/seo'
import {
  fetchPublishedSaaSProducts,
  fetchPublishedServices,
  fetchSiteChromeGlobals,
} from '../server/cms/content-api'

const getPartnersFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [chrome, servicesRes, saasRes] = await Promise.all([
    fetchSiteChromeGlobals(),
    fetchPublishedServices(),
    fetchPublishedSaaSProducts(),
  ])
  return {
    chrome,
    services: servicesRes.services,
    products: saasRes.products,
    cmsUnavailable: chrome.cmsUnavailable,
  }
})

const PARTNER_PILLARS = [
  {
    icon: Layers,
    eyebrow: 'Co-Delivery Pods',
    title: 'Senior engineering capacity alongside your practice',
    summary:
      'Consulting firms, digital agencies, and enterprise delivery leads engage CoVision when projects require full-stack, cloud, or applied AI implementation without adding fixed payroll overhead.',
    points: [
      'Direct access to architects and implementation engineers',
      'Weekly sprint demos, shared repositories, and documented handoffs',
      'White-label or declared technical delivery partner options',
    ],
  },
  {
    icon: Briefcase,
    eyebrow: 'SaaS Implementation Partners',
    title: 'Deploy and customise our production platforms for your clients',
    summary:
      'Systems integrators and domain advisors can implement CoVision CRM, Enterprise HRMS & ATS, or Wealthfound investment infrastructure tailored to regulated firm workflows.',
    points: [
      'Dedicated tenant isolation, RBAC, and API-first extensions',
      'Structured Week-1 to Week-5+ guided rollout playbooks',
      'Escalation backing from the core engineering teams who built each platform',
    ],
  },
  {
    icon: Handshake,
    eyebrow: 'Technology & Domain Alliances',
    title: 'Combine advisory leadership with resilient build execution',
    summary:
      'Advisory partners, compliance consultants, and product vendors collaborate with CoVision to bridge architecture blueprints and working production systems.',
    points: [
      'Mutual non-disclosure protection (MNDA) available prior to scoping',
      'Clear security boundaries, portability, and zero vendor lock-in',
      'Commercial structure, licensing, and IP terms governed cleanly per agreement',
    ],
  },
] as const

const INTEGRATION_MODEL_STEPS = [
  {
    step: '01',
    title: 'Shared Architecture & API Contract',
    detail:
      'Every integration begins with explicit REST/event contracts, environment parity (Docker / CI/CD), and role-scoped credentials rather than brittle point-to-point scripts.',
  },
  {
    step: '02',
    title: 'Sandboxed Staging & Data Boundaries',
    detail:
      'Partner workflows are validated inside isolated staging environments with PII minimisation, audit logging, and RBAC permission boundaries aligned to our Security & Trust baseline.',
  },
  {
    step: '03',
    title: 'Documented Runbooks & Operational Handoff',
    detail:
      'Integrations ship with repository documentation, smoke verification checks, and clear telemetry hooks so client and partner teams can operate confidently post-launch.',
  },
] as const

const CO_SELLING_MODELS = [
  {
    mode: 'Partner-Led Advisory + CoVision Build',
    bestFor: 'Strategy firms, CA/financial advisors, and digital agencies',
    accountLead: 'Partner holds executive relationship & account advisory',
    technicalDelivery: 'CoVision delivers architecture, engineering, QA & release hardening',
    supportSplit: 'Partner manages L1 business triage; CoVision backs L2/L3 engineering',
  },
  {
    mode: 'Co-Branded Enterprise Opportunity',
    bestFor: 'Joint bids combining domain consulting and SaaS or AI implementation',
    accountLead: 'Joint discovery workshop & shared executive proposal',
    technicalDelivery: 'CoVision leads platform deployment, custom APIs & AI workflow safety',
    supportSplit: 'Defined SOW support window (Mon–Fri, IST) with named escalation path',
  },
  {
    mode: 'SaaS Implementation & Referral Alliance',
    bestFor: 'Regional IT consultancies & ERP/CRM rollout specialists',
    accountLead: 'Partner leads local onboarding, change management & training',
    technicalDelivery: 'CoVision provides platform licensing, core releases & connector APIs',
    supportSplit: 'Joint ticket visibility via structured support queue within 1–2 business days',
  },
] as const

export const Route = createFileRoute('/partners')({
  loader: () => getPartnersFn(),
  head: ({ loaderData }) => {
    const chrome = loaderData?.chrome
    const seo = buildHeadMeta({
      title: 'Partnerships, Integration & Co-Delivery Model',
      description:
        'Partner with CoVision Infotech for enterprise software co-delivery, API-first SaaS implementation across CRM, HRMS/ATS & Wealthfound, and structured co-selling.',
      pathname: '/partners',
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: PartnersPage,
})

function PartnersPage() {
  const { chrome, services, products, cmsUnavailable } = Route.useLoaderData()
  const canonicalBase = resolveCanonicalBaseUrl(chrome.globalSeo)
  const partnersJsonLd = buildWebPageSchema({
    name: 'Partnerships, Integration & Co-Delivery Model — CoVision Infotech',
    description:
      'Partner proposition, API-first integration model, and joint co-selling framework with CoVision Infotech.',
    pathname: '/partners',
    canonicalBaseUrl: canonicalBase,
  })

  return (
    <div className="w-full overflow-x-clip bg-paper text-ink font-inter-tight">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(partnersJsonLd) }}
      />
      {cmsUnavailable ? (
        <div className="mx-auto max-w-7xl px-4 pt-24">
          <CmsErrorBanner />
        </div>
      ) : null}

      <PageHeroBanner
        eyebrow="Partnerships & Ecosystem"
        headline="Co-Delivery, Integration & Co-Selling Models"
        subheadline="A clear, transparent partnership framework for agencies, systems integrators, and SaaS advisors delivering software, AI, and enterprise platforms."
        heroMedia={chrome.websiteSettings?.brandLogo}
        publicMediaBaseUrl={chrome.publicMediaBaseUrl}
        canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Partners' }]}
        tone="dark"
        layoutVariant="hero-overlay-left"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-16">
        {/* 01 Partner Proposition */}
        <section id="partner-proposition" className="scroll-mt-28 space-y-8">
          <div className="max-w-3xl space-y-3">
            <SectionEyebrow number="01" label="Partner Proposition" tone="dark" />
            <h2 className="font-bricolage text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#0A1628] dark:text-white leading-tight">
              Built for long-term{' '}
              <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#7CD5C7]">
                engineering partnerships.
              </span>
            </h2>
            <p className="text-sm sm:text-base text-[#425466] dark:text-slate-300 leading-relaxed">
              We partner transparently with consulting teams and regional technology providers—never
              competing for your client relationship and always agreeing scope, IP boundaries, and
              commercial structure upfront in writing.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {PARTNER_PILLARS.map((pillar) => {
              const Icon = pillar.icon
              return (
                <article
                  key={pillar.title}
                  className="rounded-3xl bg-white dark:bg-[#1C2541] stripe-card p-6 sm:p-7 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="size-10 rounded-xl bg-blue-50 dark:bg-[#0B132B]/70 border border-blue-100 dark:border-[#3A506B] text-[#0052cb] dark:text-[#7CD5C7] grid place-items-center">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-[0.6875rem] font-bold uppercase tracking-wider text-[#0052cb] dark:text-[#7CD5C7]">
                        {pillar.eyebrow}
                      </span>
                    </div>

                    <h3 className="font-bricolage text-xl font-bold text-[#0A1628] dark:text-white leading-snug">
                      {pillar.title}
                    </h3>
                    <p className="text-sm text-[#425466] dark:text-slate-300 leading-relaxed">
                      {pillar.summary}
                    </p>
                  </div>

                  <ul className="space-y-2.5 pt-4 border-t border-dashed border-slate-200 dark:border-[#3A506B]/85">
                    {pillar.points.map((pt) => (
                      <li
                        key={pt}
                        className="flex items-start gap-2.5 text-xs sm:text-sm text-[#0A1628] dark:text-slate-200"
                      >
                        <CheckCircle2
                          className="size-4 text-[#0052cb] dark:text-[#7CD5C7] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              )
            })}
          </div>
        </section>

        {/* 02 Technical Integration Model */}
        <section
          id="integration-model"
          className="scroll-mt-28 rounded-3xl bg-[#1C2541] border border-white/10 text-white p-6 sm:p-10 space-y-8"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2.5">
              <SectionEyebrow number="02" label="Integration Model" tone="light" />
              <h2 className="font-bricolage text-2xl sm:text-3xl font-bold tracking-tight text-white">
                How partner systems &amp; delivery pods integrate cleanly
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Whether embedding engineers into your sprint cadence or connecting third-party ERP,
                identity, or billing systems to CoVision platforms, every integration follows a
                staged, documented boundary.
              </p>
            </div>
            <SmartLink
              href="/security"
              className="group shrink-0 inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 px-4 py-2 text-xs font-semibold text-white transition-colors"
            >
              <ShieldCheck className="size-4 text-[#7CD5C7]" aria-hidden="true" />
              <span>Inspect Security Practices</span>
              <HoverArrow />
            </SmartLink>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {INTEGRATION_MODEL_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl bg-[#0B132B]/70 border border-[#3A506B]/75 p-5 sm:p-6 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#7CD5C7]">
                    Stage {item.step}
                  </span>
                  <GitBranch className="size-4 text-slate-400" aria-hidden="true" />
                </div>
                <h3 className="font-bricolage text-lg font-bold text-white leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 03 Co-Selling & Commercial Clarity */}
        <section id="co-selling" className="scroll-mt-28 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2.5">
              <SectionEyebrow number="03" label="Co-Selling & Ownership" tone="dark" />
              <h2 className="font-bricolage text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1628] dark:text-white">
                Clear account ownership &amp; co-selling structure
              </h2>
              <p className="text-xs sm:text-sm text-[#425466] dark:text-slate-300 leading-relaxed">
                Every partnership starts with an initial qualification call within{' '}
                <strong className="font-semibold text-[#0A1628] dark:text-white">
                  2 business days (Mon–Fri, IST)
                </strong>{' '}
                and formalised commercial terms in an agreed Partner SOW or NDA.
              </p>
            </div>
            <SmartLink
              href="/contact?intent=partner"
              className="group shrink-0 inline-flex items-center gap-2 rounded-full bg-[#0052cb] dark:bg-[#7CD5C7] hover:bg-[#003da8] dark:hover:bg-[#91DFD3] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white dark:text-[#0B132B] transition-colors"
            >
              <span>Become a partner</span>
              <HoverArrow />
            </SmartLink>
          </div>

          <div className="rounded-3xl bg-white dark:bg-[#1C2541] stripe-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-[#3A506B]/85 bg-[#F8FAFC] dark:bg-[#0B132B]/70 font-mono text-[0.6875rem] uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    <th scope="col" className="py-3.5 px-5">
                      Co-Selling Track
                    </th>
                    <th scope="col" className="py-3.5 px-5">
                      Best Fit
                    </th>
                    <th scope="col" className="py-3.5 px-5">
                      Account Ownership
                    </th>
                    <th scope="col" className="py-3.5 px-5">
                      Delivery &amp; Support Split
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-[#3A506B]/65 text-xs sm:text-sm">
                  {CO_SELLING_MODELS.map((row) => (
                    <tr key={row.mode} className="align-top">
                      <td className="py-4 px-5 font-bricolage font-bold text-[#0A1628] dark:text-white">
                        {row.mode}
                      </td>
                      <td className="py-4 px-5 text-[#425466] dark:text-slate-300">
                        {row.bestFor}
                      </td>
                      <td className="py-4 px-5 text-[#0A1628] dark:text-slate-200">
                        {row.accountLead}
                      </td>
                      <td className="py-4 px-5 text-[#425466] dark:text-slate-300 space-y-1">
                        <div>{row.technicalDelivery}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {row.supportSplit}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <ContinueExploringStrip contextTitle="Continue Exploring Services & Platforms" />
        </section>
      </div>

      <ArchitecturalContactSection
        companyInfo={chrome.companyInfo}
        services={services}
        products={products}
        defaultIntent="partner"
        sectionNumber="04"
      />
    </div>
  )
}
