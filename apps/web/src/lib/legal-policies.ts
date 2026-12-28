import { sanitizePublicClaimText } from './credibility-governance'

export type CanonicalLegalSlug =
  | 'privacy-policy'
  | 'cookie-notice'
  | 'terms-of-use'
  | 'accessibility-statement'

export interface LegalPolicySection {
  id: string
  heading: string
  paragraphs: string[]
  bullets?: string[]
  showCookiePreferencesButton?: boolean
}

export interface LegalPolicyDocument {
  slug: CanonicalLegalSlug
  title: string
  eyebrow: string
  headline: string
  summary: string
  lastReviewedLabel: string
  reviewNotice: string
  sections: LegalPolicySection[]
}

export interface CompanyPolicyContext {
  legalEntityName?: string | null
  primaryContactEmail?: string | null
}

const SLUG_ALIAS_MAP: Record<string, CanonicalLegalSlug> = {
  'privacy-policy': 'privacy-policy',
  privacy: 'privacy-policy',
  'cookie-notice': 'cookie-notice',
  cookies: 'cookie-notice',
  'cookie-policy': 'cookie-notice',
  'terms-of-use': 'terms-of-use',
  terms: 'terms-of-use',
  'terms-and-conditions': 'terms-of-use',
  'terms-and-sla': 'terms-of-use',
  'accessibility-statement': 'accessibility-statement',
  accessibility: 'accessibility-statement',
}

export const LEGAL_POLICY_LINKS: ReadonlyArray<{
  slug: CanonicalLegalSlug
  href: string
  label: string
  shortSummary: string
}> = [
  {
    slug: 'privacy-policy',
    href: '/legal/privacy-policy',
    label: 'Privacy Policy',
    shortSummary: 'How inquiry, newsletter, and site usage information is collected and protected.',
  },
  {
    slug: 'cookie-notice',
    href: '/legal/cookie-notice',
    label: 'Cookie Notice',
    shortSummary: 'Essential browser storage, optional preferences, analytics controls, and GPC respect.',
  },
  {
    slug: 'terms-of-use',
    href: '/legal/terms-of-use',
    label: 'Terms of Use',
    shortSummary: 'Website usage terms, intellectual property notice, and written contract precedence.',
  },
  {
    slug: 'accessibility-statement',
    href: '/legal/accessibility-statement',
    label: 'Accessibility Statement',
    shortSummary: 'Target alignment with WCAG 2.2 Level AA and how to report access barriers.',
  },
] as const

export function resolveCanonicalLegalSlug(slug: string): CanonicalLegalSlug | null {
  const clean = slug.trim().toLowerCase().replace(/^\/+/, '').replace(/^legal-/, '')
  return SLUG_ALIAS_MAP[clean] ?? null
}

export function getLegalPolicyTemplate(
  slug: string,
  companyInfo?: CompanyPolicyContext | null,
): LegalPolicyDocument | null {
  const canonical = resolveCanonicalLegalSlug(slug)
  if (!canonical) return null

  const legalEntity = sanitizePublicClaimText(
    companyInfo?.legalEntityName?.trim() || 'CoVision Infotech Private Limited',
  )
  const contactEmail = sanitizePublicClaimText(
    companyInfo?.primaryContactEmail?.trim() || 'contact@covisioninfotech.com',
  )

  const commonNotice =
    'Working Policy Baseline: This page provides transparent baseline governance for public visitors while final counsel review and entity registration details are confirmed for formal publication.'

  if (canonical === 'privacy-policy') {
    return {
      slug: canonical,
      title: 'Privacy Policy',
      eyebrow: 'Legal & Data Privacy',
      headline: 'Privacy Policy',
      summary: `How ${legalEntity} handles inquiry submissions, newsletter requests, and strictly minimized website telemetry.`,
      lastReviewedLabel: '08 Dec 2026',
      reviewNotice: commonNotice,
      sections: [
        {
          id: 'controller-identity',
          heading: '1. Data Controller & Official Contact',
          paragraphs: [
            `This website is operated by ${legalEntity} ("CoVision Infotech", "we", "our"). Registered postal address details are withheld from public publication until formal corporate confirmation and are provided on executed commercial agreements.`,
            `For privacy questions, data access requests, or deletion requests, contact us at ${contactEmail} or via the project intake page at /contact. Primary operating hours are Mon–Fri, 09:00–18:00 IST (UTC+5:30).`,
          ],
        },
        {
          id: 'information-collected',
          heading: '2. Information We Collect',
          paragraphs: [
            'We collect only the information you choose to submit or the essential technical signals required to deliver and protect the website:',
          ],
          bullets: [
            'Project & Inquiry Forms: Full name, work email, company name, role/intent category, budget range selection, and your message.',
            'Newsletter Requests: Email address and consent confirmation when explicitly submitted.',
            'Security & Diagnostics: Standard HTTP request metadata processed transiently to guard against abuse, spam submissions, and availability faults.',
            'Optional Consent-Based Storage: Functional Recently Viewed history and optional analytics metrics only when you grant consent (and suppressed automatically when Global Privacy Control signals are active).',
          ],
        },
        {
          id: 'purpose-and-use',
          heading: '3. How Information Is Used',
          paragraphs: [
            'Submitted contact information is used solely to evaluate your inquiry, coordinate discovery discussions, deliver requested technical resources, and maintain reasonable security safeguards. We do not sell visitor data or share contact submissions with unrelated third-party data brokers.',
          ],
        },
        {
          id: 'retention-and-rights',
          heading: '4. Retention, Security & Your Rights',
          paragraphs: [
            'Inquiry records are retained only as long as reasonably needed for active business correspondence, legal recordkeeping, or security audit trails. Depending on applicable regional privacy laws, you may request access, correction, restriction, or removal of personal contact information you submitted.',
            `To exercise your rights, write to ${contactEmail} using the email address associated with your original submission so we can verify the request safely.`,
          ],
        },
      ],
    }
  }

  if (canonical === 'cookie-notice') {
    return {
      slug: canonical,
      title: 'Cookie Notice',
      eyebrow: 'Browser Storage & Consent',
      headline: 'Cookie Notice',
      summary: `How ${legalEntity} uses essential browser storage and honors opt-in preferences and Global Privacy Control signals.`,
      lastReviewedLabel: '08 Dec 2026',
      reviewNotice: commonNotice,
      sections: [
        {
          id: 'consent-controls',
          heading: '1. Manage Your Cookie Choices',
          paragraphs: [
            'Non-essential cookies and client-side preference history remain disabled unless you actively allow them. If your browser sends a Global Privacy Control (GPC) signal, optional analytics and marketing preferences are constrained automatically.',
          ],
          showCookiePreferencesButton: true,
        },
        {
          id: 'cookie-categories',
          heading: '2. Categories Used on This Website',
          paragraphs: ['We organize browser cookies and local storage into clear functional groups:'],
          bullets: [
            'Essential Security & Preferences: Stores your consent decision and protects form and administrative endpoints.',
            'Functional (Opt-In): Enables the "Recently Viewed" continuity drawer across pages visited in your current browser.',
            'Analytics (Opt-In): Helps measure aggregate page visits and navigation clarity without selling individual visitor profiles.',
            'Marketing / Attribution (Opt-In): Records referral source parameters (such as UTM campaign tags) when enabled.',
          ],
        },
        {
          id: 'browser-control',
          heading: '3. Browser-Level Controls & Contact',
          paragraphs: [
            'You can revise your consent at any time using the "Manage Cookie Preferences" button above, via the "Cookie Settings" button in the site footer, or by clearing site cookies in your browser settings.',
            `Questions about browser storage or Global Privacy Control handling can be sent to ${contactEmail}.`,
          ],
        },
      ],
    }
  }

  if (canonical === 'terms-of-use') {
    return {
      slug: canonical,
      title: 'Terms of Use',
      eyebrow: 'Website & Commercial Terms',
      headline: 'Terms of Use',
      summary: `Conditions governing public use of the ${legalEntity} website and how written commercial agreements apply to paid engagements.`,
      lastReviewedLabel: '08 Dec 2026',
      reviewNotice: commonNotice,
      sections: [
        {
          id: 'informational-scope',
          heading: '1. Informational Website Scope',
          paragraphs: [
            `Content published on this website by ${legalEntity}—including practice overviews, case study summaries, SaaS product roadmaps, and architectural insights—is provided for general informational evaluation only and does not constitute a binding offer, delivery timeline, or commercial warranty.`,
          ],
        },
        {
          id: 'written-agreements',
          heading: '2. Written Agreements Govern Paid Services & Software',
          paragraphs: [
            'All engineering engagements, software licenses, hosting boundaries, intellectual property assignments, support hours, currency (USD, EUR, GBP, or INR), invoicing terms, and response commitments are governed strictly by a mutually executed Master Services Agreement, Statement of Work, or Order Form.',
            'Where indicative price brackets, pilot ranges, or illustrative roadmap previews are shown on product or service pages, final commercial terms are confirmed in writing after technical scoping.',
          ],
        },
        {
          id: 'saas-product-terms',
          heading: '3. SaaS Product Evaluation & Licensing Summary',
          paragraphs: [
            'CoVision Infotech SaaS platforms (including Multi-Tenant CRM, Enterprise HRMS & ATS, and Wealthfound FinTech Infrastructure) are licensed on a scoped subscription or dedicated deployment basis under written customer agreements.',
          ],
          bullets: [
            'Customer Data Ownership: Customers retain ownership of their business and operational data entered into licensed environments.',
            'Tenant Isolation & Deployment Boundaries: Shared multi-tenant or private VPC deployment boundaries, backup cadences, and data export paths are specified in the executed Order Form.',
            'Evaluation & Demo Sandboxes: Guided walkthroughs and evaluation sandboxes are provided strictly for assessment and must not be loaded with live regulated production data unless covered by a signed agreement.',
          ],
        },
        {
          id: 'intellectual-property',
          heading: '4. Intellectual Property & Acceptable Use',
          paragraphs: [
            `All original copy, interface designs, trademarks, diagrams, and technical publications on this site remain the property of ${legalEntity} or their respective owners. Automated scraping, disruptive load testing, unauthorized probing of administrative routes, or misuse of inquiry forms is prohibited.`,
          ],
        },
        {
          id: 'contact-and-updates',
          heading: '5. Inquiries & Policy Updates',
          paragraphs: [
            `Questions regarding commercial contracting terms or website usage can be sent to ${contactEmail}. We may update these terms as services, legal counsel guidance, and regulatory requirements evolve.`,
          ],
        },
      ],
    }
  }

  return {
    slug: 'accessibility-statement',
    title: 'Accessibility Statement',
    eyebrow: 'Inclusive Design Commitment',
    headline: 'Accessibility Statement',
    summary: `How ${legalEntity} works to keep public web pages usable with keyboard navigation, assistive technology, and reduced-motion preferences.`,
    lastReviewedLabel: '08 Dec 2026',
    reviewNotice: commonNotice,
    sections: [
      {
        id: 'conformance-target',
        heading: '1. Target Standard',
        paragraphs: [
          `${legalEntity} designs and tests public web routes to target conformance with Web Content Accessibility Guidelines (WCAG) 2.2 Level AA. Accessibility review is an ongoing engineering practice rather than a one-time checkbox.`,
        ],
      },
      {
        id: 'implemented-measures',
        heading: '2. Implemented Measures Across This Website',
        paragraphs: ['Core accessibility practices maintained across our public web interface include:'],
        bullets: [
          'Semantic HTML landmarks (<header>, <nav>, <main>, <footer>), breadcrumb navigation, and sequential heading hierarchy.',
          'Keyboard-accessible menus, modals, search palette (Ctrl+K / Cmd+K), and visible focus indicators.',
          'Respect for browser prefers-reduced-motion settings and non-autoplay background controls.',
          'Explicit text labels and accessible names on form inputs, navigation toggles, and icon actions.',
        ],
      },
      {
        id: 'report-barriers',
        heading: '3. Reporting Accessibility Barriers',
        paragraphs: [
          `If you encounter difficulty navigating any page, reading a technical diagram, or submitting a form, please contact ${contactEmail} or visit /contact with the page URL and a brief description of the issue. We aim to acknowledge accessibility feedback within 1 business day (Mon–Fri, IST / UTC+5:30).`,
        ],
      },
    ],
  }
}
