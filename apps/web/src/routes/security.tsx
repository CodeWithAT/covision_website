import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import {
  CheckCircle2,
  Clock,
  FileText,
  KeyRound,
  Lock,
  Mail,
  Server,
  Shield,
  SlidersHorizontal,
} from 'lucide-react'
import { serializeJsonLdSafe } from '@covision/shared'
import { ArchitecturalContactSection } from '../components/contact/ArchitecturalContactSection'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { SectionEyebrow } from '../components/ui/SectionEyebrow'
import { SmartLink } from '../components/ui/SmartLink'
import { openCookiePreferences } from '../lib/cookie-consent'
import { LEGAL_POLICY_LINKS } from '../lib/legal-policies'
import { resolvePublicMediaBaseUrl } from '../lib/media-url'
import { buildHeadMeta } from '../lib/seo'
import { fetchMediaAssetByFilename, fetchPublishedServices, fetchSiteChromeGlobals } from '../server/cms/content-api'

const SECURITY_CONTROLS = [
  {
    title: 'Access & Secret Isolation',
    icon: KeyRound,
    detail:
      'Role-scoped access boundaries, server-side environment secrets, and separation between local preview, staging, and production runtimes.',
  },
  {
    title: 'Encrypted Transport & Storage Boundaries',
    icon: Lock,
    detail:
      'HTTPS transport encryption for public and administrative traffic, paired with provider-managed encrypted storage when provisioned in client cloud environments.',
  },
  {
    title: 'Code Review & Automated Verification',
    icon: Shield,
    detail:
      'Peer pull-request review, static TypeScript/lint checks, automated test execution, and structured staging validation prior to release.',
  },
  {
    title: 'Input Validation & Endpoint Guards',
    icon: Server,
    detail:
      'Schema-validated inquiry payloads, escaped HTML serialization, automated honeypot screening, and authenticated session validation on admin endpoints.',
  },
] as const

const SUBPROCESSOR_CATEGORIES = [
  {
    category: 'Managed Relational Database Hosting',
    purpose: 'Stores CMS content models, website settings, and submitted enterprise contact leads when persistent database mode is enabled.',
    dataScope: 'Published site metadata and inquiry submissions entered via /contact.',
    activation: 'Active when database is connected',
  },
  {
    category: 'Object & Media Storage',
    purpose: 'Serves public images, brand assets, and downloadable media collateral.',
    dataScope: 'Non-sensitive public editorial media assets only.',
    activation: 'Active for static/media delivery',
  },
  {
    category: 'Edge & Hosting Infrastructure',
    purpose: 'Delivers SSR HTML responses, routing, and transport security headers.',
    dataScope: 'Transient network request headers required for routing and abuse defense.',
    activation: 'Active in deployment environment',
  },
  {
    category: 'Transactional Mail Relay (When Configured)',
    purpose: 'Delivers optional email notifications or direct inquiry follow-up.',
    dataScope: 'Sender contact email, inquiry reference ID, and routing metadata.',
    activation: 'Configured per deployment',
  },
  {
    category: 'External AI / API Integrations (Project-Scoped Only)',
    purpose: 'Used strictly in bespoke client builds when selected under written architecture approval.',
    dataScope: 'Excluded from processing public website visitors without consent.',
    activation: 'Contracted client engagements only',
  },
] as const

const getSecurityPageFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [chrome, servicesRes, bannerAsset] = await Promise.all([
    fetchSiteChromeGlobals(),
    fetchPublishedServices(),
    fetchMediaAssetByFilename(
      'senior_image_catalog_11_Cybersecurity_and_SOC_01_enterprise_soc_operations_center.jpg',
    ),
  ])

  return {
    chrome,
    services: servicesRes.services,
    bannerAsset,
  }
})

export const Route = createFileRoute('/security')({
  loader: () => getSecurityPageFn(),
  head: ({ loaderData }) => {
    const chrome = loaderData?.chrome
    const seo = buildHeadMeta({
      title: 'Security, Data Handling & Responsible Disclosure',
      description:
        'Review CoVision Infotech engineering security practices, website cookie and consent controls, infrastructure categories, and responsible vulnerability disclosure.',
      pathname: '/security',
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: SecurityTrustPage,
})

function SecurityTrustPage() {
  const { chrome, services, bannerAsset } = Route.useLoaderData()
  const companyInfo = chrome.companyInfo
  const legalEntity = companyInfo?.legalEntityName?.trim() || 'CoVision Infotech Private Limited'
  const contactEmail = companyInfo?.primaryContactEmail?.trim() || 'contact@covisioninfotech.com'
  const canonicalBase = chrome.globalSeo?.canonicalBaseUrl || undefined
  const publicMediaBase = resolvePublicMediaBaseUrl(chrome.publicMediaBaseUrl)

  const webPageSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Security, Data Handling & Responsible Disclosure — CoVision Infotech',
    url: canonicalBase ? `${canonicalBase.replace(/\/+$/, '')}/security` : '/security',
    description:
      'Transparent overview of engineering security practices, browser consent controls, subprocessor categories, and responsible vulnerability reporting.',
    publisher: {
      '@type': 'Organization',
      name: legalEntity,
      email: contactEmail,
    },
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B132B] text-[#0A1628] dark:text-slate-100 overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(webPageSchema) }}
      />

      <PageHeroBanner
        eyebrow="Security & Trust"
        headline="Engineering security, data handling & responsible disclosure"
        subheadline="A straightforward view of how we protect client and visitor data, handle consent, and respond to security questions without overstating unverified claims."
        heroMedia={bannerAsset}
        publicMediaBaseUrl={publicMediaBase}
        canonicalBaseUrl={canonicalBase}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'About', href: '/about' },
          { label: 'Security & Trust' },
        ]}
        backLabel="Company Governance"
        backHref="/about#company-facts"
        tone="dark"
        layoutVariant="hero-overlay-left"
        hideScrollPrompt
      />

      <section className="py-10 px-6 md:px-12 bg-white dark:bg-[#1C2541] border-b border-slate-200/80 dark:border-[#3A506B]/85">
        <div className="max-w-7xl mx-auto rounded-2xl border border-amber-200/90 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/35 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              Transparency &amp; Verification Notice
            </div>
            <p className="text-sm text-slate-700 dark:text-amber-100/90 leading-relaxed max-w-4xl">
              This page describes standard engineering practices followed by {legalEntity}. Published engineering practices do not represent third-party compliance attestations. Client-specific audit questionnaires, mutual non-disclosure terms, and deployment boundaries are addressed during formal project procurement.
            </p>
          </div>
          <SmartLink
            href="/about#commercial"
            className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-white dark:bg-[#1C2541] border border-amber-300 dark:border-amber-500/40 px-4 py-2 text-xs font-semibold text-[#0A1628] dark:text-white hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors"
          >
            <span>Commercial &amp; Delivery Terms</span>
          </SmartLink>
        </div>
      </section>

      <section id="controls" className="py-16 md:py-20 px-6 md:px-12 bg-white dark:bg-[#0B132B] border-b border-slate-200/80 dark:border-[#3A506B]/85">
        <div className="max-w-7xl mx-auto">
          <SectionEyebrow number="01" label="Engineering Controls" />
          <div className="mt-4 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h2 className="font-bricolage text-3xl md:text-4xl font-bold text-[#0A1628] dark:text-white">
                Baseline security practices in software delivery
              </h2>
              <p className="mt-3 text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                Security controls are applied consistently across architecture design, source control, and deployment pipelines.
              </p>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
            {SECURITY_CONTROLS.map((ctrl) => {
              const Icon = ctrl.icon
              return (
                <div
                  key={ctrl.title}
                  className="rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-slate-50/70 dark:bg-[#1C2541] p-6 md:p-7"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-[#3A506B]/45 border border-blue-100 dark:border-[#3A506B]/85 flex items-center justify-center text-[#0052cb] dark:text-slate-200">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-bricolage text-xl font-bold text-[#0A1628] dark:text-white">
                    {ctrl.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{ctrl.detail}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <section id="data-handling" className="py-16 md:py-20 px-6 md:px-12 bg-slate-50 dark:bg-[#1C2541] border-b border-slate-200/80 dark:border-[#3A506B]/85">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5">
            <SectionEyebrow number="02" label="Website Data & Privacy" />
            <h2 className="mt-4 font-bricolage text-3xl font-bold text-[#0A1628] dark:text-white">
              Minimal collection with active consent control
            </h2>
            <p className="mt-3 text-sm md:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Browsing the public website does not require account registration. Optional functional history and analytics remain turned off until explicitly allowed, and browser Global Privacy Control signals are honored automatically.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={openCookiePreferences}
                className="inline-flex items-center gap-2 rounded-full bg-[#0A1628] dark:bg-[#7CD5C7] px-5 py-2.5 text-xs font-semibold text-white dark:text-[#0B132B] hover:bg-[#0052cb] dark:hover:bg-[#91DFD3] transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Update Consent Choices</span>
              </button>
              <SmartLink
                href="/legal/privacy-policy"
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] px-5 py-2.5 text-xs font-semibold text-[#0A1628] dark:text-white hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors"
              >
                <span>Read Privacy Policy</span>
              </SmartLink>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-5">
              <div className="text-xs font-mono uppercase tracking-wider text-[#0052cb] dark:text-slate-200 font-bold">
                Contact &amp; Inquiry Submissions
              </div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Work contact fields entered on /contact are routed to our monitored inbox via transactional email (and stored in Postgres only in database-backed deployments) exclusively to respond to your business or technical request.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-5">
              <div className="text-xs font-mono uppercase tracking-wider text-[#0052cb] dark:text-slate-200 font-bold">
                Browser Continuity Exclusion
              </div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Contact intake, administrative, and preview paths are strictly excluded from client-side Recently Viewed storage history.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-5">
              <div className="text-xs font-mono uppercase tracking-wider text-[#0052cb] dark:text-slate-200 font-bold">
                Client Repository Boundaries
              </div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Access to client source repositories, cloud accounts, and proprietary datasets begins only after mutual non-disclosure terms are in place.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-5">
              <div className="text-xs font-mono uppercase tracking-wider text-[#0052cb] dark:text-slate-200 font-bold">
                Data Removal Requests
              </div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Email <span className="font-semibold text-[#0A1628] dark:text-white">{contactEmail}</span> from your original business address to request update or deletion of submitted contact records.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="subprocessors" className="py-16 md:py-20 px-6 md:px-12 bg-white dark:bg-[#0B132B] border-b border-slate-200/80 dark:border-[#3A506B]/85">
        <div className="max-w-7xl mx-auto">
          <SectionEyebrow number="03" label="Infrastructure Transparency" />
          <h2 className="mt-4 font-bricolage text-3xl md:text-4xl font-bold text-[#0A1628] dark:text-white">
            Infrastructure &amp; service categories
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
            Specific hosting providers and subprocessor schedules for paid software or client builds are named explicitly in each commercial agreement based on the client&apos;s chosen region and architecture.
          </p>

          <div className="mt-8 overflow-x-auto rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] shadow-xs">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#3A506B]/85 bg-slate-50/90 dark:bg-[#1C2541] text-xs font-mono uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  <th className="py-3.5 px-5 font-bold">Category</th>
                  <th className="py-3.5 px-5 font-bold">Operational Role</th>
                  <th className="py-3.5 px-5 font-bold">Data Scope</th>
                  <th className="py-3.5 px-5 font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[#3A506B]/60 text-sm">
                {SUBPROCESSOR_CATEGORIES.map((row) => (
                  <tr key={row.category} className="hover:bg-slate-50/60 dark:hover:bg-[#1C2541]/60 transition-colors">
                    <td className="py-4 px-5 font-semibold text-[#0A1628] dark:text-white">{row.category}</td>
                    <td className="py-4 px-5 text-slate-600 dark:text-slate-300">{row.purpose}</td>
                    <td className="py-4 px-5 text-slate-600 dark:text-slate-300">{row.dataScope}</td>
                    <td className="py-4 px-5">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-[#1C2541] px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap border border-transparent dark:border-[#3A506B]/85">
                        {row.activation}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section id="disclosure" className="py-16 md:py-20 px-6 md:px-12 bg-slate-50 dark:bg-[#1C2541] border-b border-slate-200/80 dark:border-[#3A506B]/85">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-7 md:p-9">
            <SectionEyebrow number="04" label="Responsible Disclosure" />
            <h2 className="mt-4 font-bricolage text-2xl md:text-3xl font-bold text-[#0A1628] dark:text-white">
              Report a suspected security vulnerability
            </h2>
            <p className="mt-3 text-sm md:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              We welcome responsible vulnerability reports from researchers, partners, and customers. Please follow good-faith testing guidelines when evaluating our web properties:
            </p>
            <ul className="mt-5 space-y-3 text-sm text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#0052cb] dark:text-slate-200 shrink-0 mt-0.5" aria-hidden="true" />
                <span>Avoid destructive load testing, denial-of-service attempts, or automated spam submissions against production forms.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#0052cb] dark:text-slate-200 shrink-0 mt-0.5" aria-hidden="true" />
                <span>Do not access, copy, modify, or exfiltrate any third-party inquiry or customer data beyond minimal proof-of-concept verification.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#0052cb] dark:text-slate-200 shrink-0 mt-0.5" aria-hidden="true" />
                <span>Provide reproducible steps, affected URL, and impact summary while allowing reasonable remediation time prior to public disclosure.</span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-7 md:p-9 flex flex-col justify-between">
            <div>
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-200">
                Security &amp; Incident Contact
              </div>
              <h3 className="mt-2 font-bricolage text-xl font-bold text-[#0A1628] dark:text-white">
                Vulnerability &amp; security incident reporting
              </h3>
              <div className="mt-5 space-y-4 text-sm text-slate-600 dark:text-slate-300">
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#0052cb] dark:text-slate-200 shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <div className="font-semibold text-[#0A1628] dark:text-white">
                      Primary Disclosure &amp; Incident Email
                    </div>
                    <a
                      href={`mailto:${contactEmail}?subject=Security%20Disclosure%20or%20Incident%20Report`}
                      className="text-[#0052cb] dark:text-slate-200 hover:underline font-medium"
                    >
                      {contactEmail}
                    </a>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      For urgent suspected security incidents or vulnerability disclosures, prefix the subject with{' '}
                      <code className="font-mono">[SECURITY INCIDENT]</code>.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-[#0052cb] dark:text-slate-200 shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <div className="font-semibold text-[#0A1628] dark:text-white">Operating Hours &amp; Response</div>
                    <p>
                      Initial acknowledgement goal within 1 business day during Mon–Fri, 09:00–18:00 IST (UTC+5:30).
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200 dark:border-[#3A506B]/85 flex flex-wrap gap-3">
              <SmartLink
                href="/contact?intent=technical"
                className="inline-flex items-center gap-2 rounded-full bg-[#0052cb] dark:bg-[#7CD5C7] px-5 py-2.5 text-xs font-semibold text-white dark:text-[#0B132B] hover:bg-[#0044aa] dark:hover:bg-[#91DFD3] transition-colors"
              >
                <span>Open Technical Intake</span>
              </SmartLink>
              <SmartLink
                href="/about#company-facts"
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] px-5 py-2.5 text-xs font-semibold text-[#0A1628] dark:text-white hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors"
              >
                <span>Verified Company Identity</span>
              </SmartLink>
              <a
                href="/.well-known/security.txt"
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] px-5 py-2.5 text-xs font-semibold text-[#0A1628] dark:text-white hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 hover:text-[#0052cb] dark:hover:text-[#7CD5C7] transition-colors"
              >
                <span>security.txt (RFC 9116)</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      <section id="policies" className="py-16 md:py-20 px-6 md:px-12 bg-white dark:bg-[#0B132B]">
        <div className="max-w-7xl mx-auto">
          <SectionEyebrow number="05" label="Published Policies" />
          <h2 className="mt-4 font-bricolage text-3xl font-bold text-[#0A1628] dark:text-white">
            Legal notices &amp; governance policies
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
            Public baseline policies remain visible to visitors under working-policy status while formal legal advisor confirmation is finalized.
          </p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {LEGAL_POLICY_LINKS.map((policy) => (
              <SmartLink
                key={policy.slug}
                href={policy.href}
                className="group rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-slate-50/70 dark:bg-[#1C2541] hover:bg-white dark:hover:bg-[#1C2541] hover:border-[#0052cb]/50 dark:hover:border-[#7CD5C7]/70 p-6 transition-all flex flex-col justify-between"
              >
                <div>
                  <FileText className="w-5 h-5 text-[#0052cb] dark:text-slate-200" aria-hidden="true" />
                  <h3 className="mt-4 font-bricolage text-lg font-bold text-[#0A1628] dark:text-white group-hover:text-[#0052cb] dark:group-hover:text-[#7CD5C7] transition-colors">
                    {policy.label}
                  </h3>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{policy.shortSummary}</p>
                </div>
                <span className="mt-5 text-xs font-semibold text-[#0052cb] dark:text-slate-200 group-hover:underline">
                  Read Policy →
                </span>
              </SmartLink>
            ))}
          </div>
        </div>
      </section>

      <ArchitecturalContactSection
        companyInfo={companyInfo}
        services={services}
        sectionNumber="06"
      />
    </div>
  )
}
