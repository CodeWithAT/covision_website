import type {
  CaseStudyDto,
  ClientDto,
  IndustryDto,
  LexicalAstNode,
  PageDto,
  SaaSProductDto,
  ServiceDto,
  TechnologyDto,
  TestimonialDto,
} from '@covision/shared'

const LEGACY_UNVERIFIED_TECH_SLUGS = new Set(['monolith'])

export function isPublicTechnologyVisible(tech: unknown): tech is TechnologyDto {
  if (!tech || typeof tech !== 'object') return false
  const candidate = tech as { slug?: unknown; name?: unknown }
  const slug = typeof candidate.slug === 'string' ? candidate.slug.trim().toLowerCase() : ''
  const name = typeof candidate.name === 'string' ? candidate.name.trim().toLowerCase() : ''
  if (slug && LEGACY_UNVERIFIED_TECH_SLUGS.has(slug)) return false
  if (name && LEGACY_UNVERIFIED_TECH_SLUGS.has(name)) return false
  return true
}

export function filterPublicTechnologies<T>(technologies: T[] | null | undefined): T[] {
  if (!Array.isArray(technologies)) return []
  return technologies.filter((tech) => {
    if (!tech || typeof tech !== 'object') return false
    const candidate = tech as { slug?: unknown; name?: unknown }
    const slug = typeof candidate.slug === 'string' ? candidate.slug.trim().toLowerCase() : ''
    const name = typeof candidate.name === 'string' ? candidate.name.trim().toLowerCase() : ''
    if (slug && LEGACY_UNVERIFIED_TECH_SLUGS.has(slug)) return false
    if (name && LEGACY_UNVERIFIED_TECH_SLUGS.has(name)) return false
    return true
  })
}

export type ProductMaturityStatus = 'Available' | 'Early Access' | 'Pilot' | 'Planned'

export interface ProductMaturityInfo {
  status: ProductMaturityStatus
  offeringType: string
  readinessNote: string
  badgeClasses: string
  dotClass: string
  tailoredCta: string
}

const PRODUCT_MATURITY_MAP: Record<string, ProductMaturityInfo> = {
  'multi-tenant-crm': {
    status: 'Available',
    offeringType: 'SaaS Product • Enterprise CRM',
    readinessNote:
      'Production-ready multi-tenant CRM & ticket workflow platform engineered for Chartered Accountants and advisory firms.',
    badgeClasses:
      'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700/60',
    dotClass: 'bg-emerald-500',
    tailoredCta: 'Request a CRM demo',
  },
  'enterprise-hrms-ats': {
    status: 'Available',
    offeringType: 'Enterprise Web App • HR Tech',
    readinessNote:
      'Production-ready unified HRMS & Applicant Tracking System connecting recruitment pipelines with employee lifecycle operations.',
    badgeClasses:
      'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700/60',
    dotClass: 'bg-emerald-500',
    tailoredCta: 'Request an HRMS demo',
  },
  wealthfound: {
    status: 'Available',
    offeringType: 'FinTech • Backend Architecture',
    readinessNote:
      'Production-grade mutual fund & investment backend engine with Hono.js, ACID PostgreSQL modeling, Redis NAV caching, and Docker portability.',
    badgeClasses:
      'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700/60',
    dotClass: 'bg-emerald-500',
    tailoredCta: 'Discuss FinTech architecture',
  },
}

const DEFAULT_PRODUCT_MATURITY: ProductMaturityInfo = {
  status: 'Available',
  offeringType: 'Enterprise Software Platform',
  readinessNote:
    'Available for guided discovery, architecture review, and tailored enterprise onboarding.',
  badgeClasses:
    'bg-blue-50 dark:bg-white/[0.06] text-[#0052cb] dark:text-zinc-200 border-blue-200 dark:border-white/15',
  dotClass: 'bg-[#0052cb] dark:bg-[#E5C07B]',
  tailoredCta: 'Request a product demo',
}

export function getProductMaturity(slug: string): ProductMaturityInfo {
  return PRODUCT_MATURITY_MAP[slug.toLowerCase()] ?? DEFAULT_PRODUCT_MATURITY
}

/**
 * Softens unsubstantiated absolute SLA, certification, PoP count, and volume claims
 * tracked in docs/claim-register.md until verified evidence or written customer approval is recorded.
 */
export function sanitizePublicClaimText(raw: string | null | undefined): string {
  if (!raw) return ''
  return raw
    .replace(/\b100%\s+test\s+coverage\b/gi, 'thorough automated test coverage')
    .replace(/\bzero[- ]downtime\b/gi, (m) =>
      m[0] === 'Z' ? (/D/.test(m) ? 'Low-Disruption' : 'Low-disruption') : 'low-disruption',
    )
    .replace(/\bzero[- ]defect\b/gi, (m) => (m[0] === 'Z' ? 'Quality-controlled' : 'quality-controlled'))
    .replace(
      /\bguaranteeing\s+99\.99\d*%\s*(?:uptime|availability|SLA)?/gi,
      'designed for high availability',
    )
    .replace(
      /\b99\.99\d*%\s+guaranteed\s+(?:uptime|availability|SLA)\b/gi,
      'designed for high availability',
    )
    .replace(/\b99\.99\d*%(?:\s*(?:uptime|availability|SLA))?/gi, 'high-availability architecture')
    .replace(/\bApp\s+Store\s+Approval\s+Guarantee\b/gi, 'App Store submission readiness')
    .replace(/\bZero\s+Proprietary\s+Data\s+Leaks\b/gi, 'Designed to prevent proprietary data exposure')
    .replace(
      /(?:\bacross\s+)?\b120\+\s*(?:global\s+)?(?:edge\s+)?(?:Points\s+of\s+Presence|PoPs)\b/gi,
      'across supported cloud and CDN edge regions',
    )
    .replace(/\bsub-(?:15|50|60|80|100|150|200)ms\b/gi, 'low-latency')
    // Roadmap Section 11: do not imply regional coverage the company cannot evidence
    .replace(/\blow-latency\s+worldwide\s+loading\s+times\b/gi, 'low-latency loading times')
    .replace(/\bSub-60fps\b/g, 'Fluid 60fps')
    .replace(/\bsub-60fps\b/gi, 'fluid 60fps')
    .replace(
      /\b50,000\+\s+real-time\s+customer\s+events\s+per\s+second\b/gi,
      'high-throughput real-time event streaming',
    )
    .replace(/\bhandle\s+\$1\.2B\s+daily\s+throughput\b/gi, 'handle high-volume daily payment throughput')
    .replace(/\$1\.2B\+?/gi, 'high-volume daily volume')
    .replace(/\$240M\+(?:\s+Annual\s+GMV)?/gi, 'high-volume enterprise commerce')
    .replace(/\$250M\+/gi, 'high-volume enterprise commerce')
    .replace(/\$4\.2[MB]\+?/gi, 'enterprise transaction scale')
    .replace(/\bwith\s+99\.8%\s+cache\s+hit\s+ratio\b/gi, 'tuned for high cache hit efficiency')
    .replace(/\bcompleted\s+in\s+under\s+250\s+milliseconds\b/gi, 'designed for rapid invalidation')
    .replace(/\bcut\s+our\s+release\s+cycle\s+to\s+10\s+minutes\b/gi, 'streamlined our release cycle significantly')
    .replace(/\bscale\s+revenue\s+by\s+38%\s+in\s+record\s+time\b/gi, 'scale digital commerce operations reliably')
    .replace(/\b140\s+retail\s+outlets\b/gi, 'multi-location retail outlets')
    .replace(/\b1\.4-second\s+checkout\s+latency\b/gi, 'slow checkout latency')
    .replace(/\b4\.2\s+hours\s+daily\b/gi, 'several hours daily')
    .replace(/\bglobal\s+edge\s+acceleration\b/gi, 'multi-region edge acceleration')
    .replace(
      /\bFull\s+compliance\s+with\s+GDPR,\s*CCPA,\s*and\s+SOC[\s-]*2(?:\s+data\s+standards)?\b/gi,
      'Designed to support GDPR, CCPA, and SOC 2-aligned data governance',
    )
    .replace(/\bHIPAA\s*&\s*HITECH\s*Compliant\b/gi, 'HIPAA & HITECH-aligned')
    .replace(/\bHIPAA-compliant\b/gi, 'HIPAA-aligned healthcare')
    .replace(
      /\bPCI-DSS\s*Level\s*1\s*&\s*SOC[\s-]*2\s*(?:Compliance|Compliant|Certified)\b/gi,
      'PCI-DSS & SOC 2-aligned security controls',
    )
    .replace(
      /\bPCI-DSS(?:\s*Level\s*\d)?(?:\s*(?:certified|compliant|compliance))?(?!-aligned)/gi,
      'PCI-DSS-aligned security controls',
    )
    .replace(
      /\bSOC[\s-]*2(?:\s*Type\s*II)?(?:\s*(?:certified|compliant|compliance))?(?!-aligned)/gi,
      'SOC 2-aligned security controls',
    )
    .replace(
      /\bISO\s*27001(?:\s*(?:certified|compliant|compliance))?(?!-aligned)/gi,
      'ISO 27001-aligned security practices',
    )
    .replace(/\badhering\s+strictly\s+to\b/gi, 'designed to support')
    .replace(/\bMilitary-grade\b/gi, 'Enterprise-grade')
    .replace(/\bmilitary-grade\b/g, 'enterprise-grade')
    .replace(
      /\bWorking\s+in\s+close\s+synergy\s+with\s+our\s+sister\s+studio\s+Cognitive\s+Media,\s*we\b/gi,
      'Working alongside dedicated media-engineering specialists, we',
    )
    .replace(
      /\bfor\s+global\s+brands\s+like\s+puma,\s*fila,\s*and\s+mango\b/gi,
      'for global sportswear and apparel retailers',
    )
    .replace(/\(\s*(?:Aura\s+Health\s+AI|NovaPay(?:\s+Global)?|Puma(?:\s+Retail\s+Suite)?)\s+case\s+study\s*\)/gi, '(representative case study)')
    .replace(/\bAura\s+Health\s+AI\b/gi, 'Enterprise Clinical AI Healthcare Provider')
    .replace(/\bNovaPay\s+Global\b/gi, 'Cross-Border Digital Payments Platform')
    .replace(/\bNovaPay\b/gi, 'Cross-Border Payments Client')
    .replace(/\bPuma\s+Retail\s+Suite\b/gi, 'Omnichannel Sportswear & Retail Suite')
    .replace(/\bPuma\b/gi, 'Global Sportswear Retailer')
    .replace(/\bGuarantees\s+visual\s+polish\b/gi, 'Built for consistent visual polish')
    .replace(/\bzero-downtime\b/gi, 'staged blue/green')
    .replace(/\bFortune\s*500\b/gi, 'global enterprise')
    // Roadmap Sections 4, 8 & 11: contractual, SLA, data-handling and assurance wording needs evidence
    .replace(/\b100%\s+(?=client\b|intellectual\b|IP\b|source\b)/gi, '')
    .replace(/\b100%\s+Confidential\b/gi, 'Confidential by Default')
    .replace(/\bsub-2-hour\s+SLA\s+response\b/gi, 'prompt response')
    .replace(/\b24\/7\s+SLA\s+monitoring\b/gi, 'ongoing monitoring')
    .replace(/\b24\/7\s+real-time\s+anomaly\s+detection\b/gi, 'continuous real-time anomaly detection')
    .replace(/\b24\/7\s+customer\s+support\s+assistants\b/gi, 'always-on customer support assistants')
    .replace(/\bzero-regression\b/gi, 'regression-tested')
    .replace(/\bVendor\s+Lock-In\s+Guarantee\b/gi, 'Vendor Lock-In Avoidance')
    .replace(/\bEnterprise\s+Guarantee\b/g, 'Engagement Principle')
    .replace(/\bENTERPRISE\s+GUARANTEE\b/g, 'ENGAGEMENT PRINCIPLE')
    .replace(/\bZero[- ]Trust\s+Security\s+(?:&|and)\s+Compliance\b/gi, 'Security-by-Design & Governance')
    .replace(/\bZero\s+external\s+training\b/g, 'Designed to avoid external training')
    .replace(/\bzero\s+external\s+training\b/g, 'designed to avoid external training')
    .replace(/\bzero\s+public\s+data\s+leaks\b/gi, 'designed to prevent public data exposure')
    .replace(/\bFull\s+WCAG\s+(?:2\.[012]\s+)?AAA\s+compliance\b|\bWCAG\s*(?:2\.[012]\s+)?AAA\b/gi, 'WCAG 2.2 AA-aligned usability')
    .replace(/\bair-gapped\b/gi, 'private')
    .replace(/\bGlobal\s+Edge\s+Network\b/gi, 'Cloud & Edge Architecture')
    // Plain-language pass (Roadmap Section 3: avoid jargon and combative metaphors)
    .replace(/\bCovison\b/g, 'CoVision')
    .replace(/\bCoVision\s+Lattice\s*\/\s*Monolith(™)?\b/gi, (_m, tm) =>
      tm ? 'CoVision Lattice™' : 'CoVision Lattice',
    )
    .replace(/\bThe\s+Divine\s+Weapon\s+of\s+E-Business\b/gi, 'Turning Data Into Decisions')
    .replace(/\bweapon\b/gi, 'capability')
    .replace(/\bArsenal\b/g, 'Toolkit')
    .replace(/\barsenal\b/g, 'toolkit')
    .replace(/\(\s*14\+\s*Platforms\s*\)/gi, '(multiple platforms)')
    // Grammar cleanup so stacked softening stays idempotent and readable
    .replace(/\b(controls|practices)-aligned\b/gi, '$1')
    .replace(/\b(security\s+controls|security\s+practices)\s+(?:standards|compliance)\b/gi, '$1')
}

export interface SafeMetricTile {
  label: string
  value: string
  isArchitecturalTarget: boolean
}

const SAFE_METRIC_OVERRIDES: Record<string, { label: string; value: string }> = {
  'uptime on sales surges': { label: 'Availability Design', value: 'High Availability' },
  'annual gmv powered': { label: 'Commerce Scale', value: 'High-Volume' },
  'checkout speed': { label: 'Checkout Flow', value: 'Low-Latency' },
  'global edge pops': { label: 'Edge Coverage', value: 'Multi-Region CDN' },
  'global loading time': { label: 'Asset Delivery', value: 'Edge-Optimized' },
  'bandwidth saved': { label: 'Media Pipeline', value: 'Auto-Optimized' },
  'response accuracy': { label: 'Quality Guardrails', value: 'Human-Reviewed' },
  'workflow automation': { label: 'Process Focus', value: 'Workflow Automation' },
  'query response': { label: 'Retrieval Speed', value: 'Low-Latency' },
  'events ingested / sec': { label: 'Ingestion Model', value: 'Real-Time Stream' },
  'query latency': { label: 'Analytics Engine', value: 'Low-Latency SQL' },
  'conversion lift': { label: 'Business Insight', value: 'Attribution Ready' },
  'handoff velocity': { label: 'Design-to-Code', value: 'Token-Driven' },
  'ui frame rate': { label: 'Interaction Target', value: '60 FPS Target' },
}

export function sanitizeSaasMetrics(
  metrics: SaaSProductDto['metrics'],
): SafeMetricTile[] {
  if (!Array.isArray(metrics) || metrics.length === 0) return []
  return metrics.slice(0, 3).map((m) => {
    const key = m.label.trim().toLowerCase()
    const mapped = SAFE_METRIC_OVERRIDES[key]
    if (mapped) {
      return {
        label: mapped.label,
        value: mapped.value,
        isArchitecturalTarget: true,
      }
    }
    return {
      label: sanitizePublicClaimText(m.label),
      value: sanitizePublicClaimText(m.value),
      isArchitecturalTarget: true,
    }
  })
}

const ANONYMISED_CLIENT_BY_SLUG: Record<string, { displayName: string; sectorLabel: string }> = {
  puma: {
    displayName: 'Global Sportswear & Retail Enterprise',
    sectorLabel: 'Omnichannel Retail & eCommerce',
  },
  'novapay-global': {
    displayName: 'Cross-Border Digital Payments Platform',
    sectorLabel: 'FinTech & Core Payments',
  },
  'aura-health-ai': {
    displayName: 'Enterprise Clinical AI Healthcare Provider',
    sectorLabel: 'HealthTech & Clinical Operations',
  },
  bloomberg: {
    displayName: 'Global Financial Information Platform',
    sectorLabel: 'Financial Data & Analytics',
  },
  novartis: {
    displayName: 'Global Life Sciences Organization',
    sectorLabel: 'Healthcare & Life Sciences',
  },
  'estee-lauder-companies': {
    displayName: 'Global Prestige Beauty & Retail Group',
    sectorLabel: 'Omnichannel Digital Commerce',
  },
  'bertelsmann-group': {
    displayName: 'International Media & Publishing Group',
    sectorLabel: 'Digital Media & Platforms',
  },
  mango: {
    displayName: 'International Fashion & Apparel Brand',
    sectorLabel: 'Multi-Region Retail Platforms',
  },
  fila: {
    displayName: 'Global Athletic Apparel Retailer',
    sectorLabel: 'Mobile & Headless Commerce',
  },
  'hmd-global': {
    displayName: 'Global Consumer Hardware Enterprise',
    sectorLabel: 'Localized Catalog & Edge Web',
  },
  'rugs-usa': {
    displayName: 'High-Catalog Home Furnishings Retailer',
    sectorLabel: 'Search & Headless eCommerce',
  },
  'silver-maharaja': {
    displayName: 'Luxury Hospitality & Reservations Group',
    sectorLabel: 'Hospitality & Booking Platforms',
  },
  'finglobal-technologies': {
    displayName: 'European Financial Technology Platform',
    sectorLabel: 'Payments & Banking Systems',
  },
  'synapse-ai-systems': {
    displayName: 'North American Enterprise AI Group',
    sectorLabel: 'Applied AI & Automation',
  },
  'logicore-global': {
    displayName: 'APAC Logistics & Supply Chain Group',
    sectorLabel: 'Enterprise Logistics Platforms',
  },
}

export interface SafeClientDisplay {
  displayName: string
  sectorLabel: string
  highlight: string
  isAnonymised: boolean
}

export function anonymizePendingClient(
  client: Pick<ClientDto, 'slug' | 'name' | 'sector' | 'scale' | 'impact' | 'entityKind'>,
): SafeClientDisplay {
  const slugKey = (client.slug || '').toLowerCase()
  const mapped = ANONYMISED_CLIENT_BY_SLUG[slugKey]

  if (mapped) {
    return {
      displayName: mapped.displayName,
      sectorLabel: mapped.sectorLabel,
      highlight: sanitizePublicClaimText(client.sector || mapped.sectorLabel),
      isAnonymised: true,
    }
  }

  // Industry vertical placeholders and CoVision ecosystem products stay descriptive
  const cleanName = client.name.replace(/\s*\(Vertical Showcase\)/gi, '').trim()
  const rawHighlight = client.impact || client.scale || client.sector || 'Enterprise Platform'
  const isInternalMigrationNote =
    /\b(?:PillarClientsSection|PILLAR_CLIENTS|BRAND_PARTNERS_ROW2|IT_SERVICES_DATA|industry_vertical_placeholder)\b/i.test(
      rawHighlight,
    )
  const safeHighlight = isInternalMigrationNote
    ? client.sector || 'Enterprise Platform'
    : rawHighlight
  return {
    displayName: sanitizePublicClaimText(cleanName),
    sectorLabel: sanitizePublicClaimText(client.sector || 'Enterprise Solution'),
    highlight: sanitizePublicClaimText(safeHighlight),
    isAnonymised: client.entityKind === 'enterprise_brand',
  }
}

export interface SafeCaseStudyDisplay {
  clientName: string
  industryLabel: string
  title: string
  summary: string
  metricValue: string | null
  metricLabel: string | null
  scopeDisclaimer: string
  isAnonymised: boolean
}

export function anonymizePendingCaseStudy(cs: CaseStudyDto): SafeCaseStudyDisplay {
  const rawClient = cs.client && typeof cs.client === 'object' ? cs.client : null
  const safeClient = rawClient
    ? anonymizePendingClient(rawClient)
    : ANONYMISED_CLIENT_BY_SLUG[cs.slug.toLowerCase()]
      ? {
          displayName: ANONYMISED_CLIENT_BY_SLUG[cs.slug.toLowerCase()].displayName,
          sectorLabel: ANONYMISED_CLIENT_BY_SLUG[cs.slug.toLowerCase()].sectorLabel,
          highlight: '',
          isAnonymised: true,
        }
      : {
          displayName: 'Enterprise Client (NDA Protected)',
          sectorLabel: cs.legacyCategory || 'Enterprise Architecture',
          highlight: '',
          isAnonymised: true,
        }

  const industryLabel =
    cs.industry && typeof cs.industry === 'object'
      ? cs.industry.title
      : cs.legacyCategory || safeClient.sectorLabel

  // Keep outcome scope transparent — soften unapproved specific production claims into architectural goals
  let metricValue = cs.metricValue ? sanitizePublicClaimText(cs.metricValue) : null
  let metricLabel = cs.metricLabel ? sanitizePublicClaimText(cs.metricLabel) : null

  if (metricValue === '78ms') {
    metricValue = 'Low-Latency'
    metricLabel = 'Distributed Transaction Core'
  } else if (metricValue === '68%') {
    metricValue = 'AI Triage'
    metricLabel = 'Clinical Workflow Acceleration'
  } else if (metricValue === '38%') {
    metricValue = 'Headless UX'
    metricLabel = 'Mobile Checkout Modernization'
  }

  return {
    clientName: safeClient.displayName,
    industryLabel: sanitizePublicClaimText(industryLabel),
    title: sanitizePublicClaimText(cs.title),
    summary: sanitizePublicClaimText(cs.summary),
    metricValue,
    metricLabel,
    scopeDisclaimer:
      'Representative engagement profile — client identity anonymised and metrics generalised pending written disclosure approval.',
    isAnonymised: safeClient.isAnonymised,
  }
}

export interface SafeTestimonialDisplay {
  authorLabel: string
  roleLabel: string
  sectorLabel: string
  quote: string
  initials: string
  isAnonymised: boolean
}

const ANONYMISED_TESTIMONIAL_ROLES: Record<string, { authorLabel: string; roleLabel: string; sectorLabel: string; initials: string }> = {
  'marcus vance': {
    authorLabel: 'Engineering Leadership',
    roleLabel: 'VP of Platform Engineering',
    sectorLabel: 'European Financial Technology Client (Anonymised)',
    initials: 'FT',
  },
  'engineering leadership': {
    authorLabel: 'Engineering Leadership',
    roleLabel: 'VP of Platform Engineering',
    sectorLabel: 'European Financial Technology Client (Anonymised)',
    initials: 'FT',
  },
  'dr. elena rostova': {
    authorLabel: 'Digital Commerce Leadership',
    roleLabel: 'Head of Global Digital Platforms',
    sectorLabel: 'Enterprise Commerce & AI Client (Anonymised)',
    initials: 'DC',
  },
  'digital commerce leadership': {
    authorLabel: 'Digital Commerce Leadership',
    roleLabel: 'Head of Global Digital Platforms',
    sectorLabel: 'Enterprise Commerce & AI Client (Anonymised)',
    initials: 'DC',
  },
  'siddharth mehta': {
    authorLabel: 'Product & Experience Leadership',
    roleLabel: 'Chief Product Officer',
    sectorLabel: 'APAC Logistics & Operations Client (Anonymised)',
    initials: 'LP',
  },
  'product & experience leadership': {
    authorLabel: 'Product & Experience Leadership',
    roleLabel: 'Chief Product Officer',
    sectorLabel: 'APAC Logistics & Operations Client (Anonymised)',
    initials: 'LP',
  },
}

export function anonymizePendingTestimonial(t: TestimonialDto): SafeTestimonialDisplay {
  const key = (t.authorName || '').trim().toLowerCase()
  const mapped = ANONYMISED_TESTIMONIAL_ROLES[key]

  // Remove specific unverified latency/uptime assertions from quote copy
  const safeQuote = sanitizePublicClaimText(t.quote)
    .replace(/global\s+API\s+latency\s+dropped\s+from\s+[\d.]+ms\s+to\s+\d+ms/gi, 'API responsiveness improved across deployment regions')
    .replace(/dropped\s+from\s+[\d.]+s\s+to\s+under\s+\d+ms/gi, 'improved across deployment regions')
    .replace(/from\s+[\d.]+(?:s|ms)\s+to\s+\d+ms/gi, 'to consistently low-latency responses')

  if (mapped) {
    return {
      ...mapped,
      quote: safeQuote,
      isAnonymised: true,
    }
  }

  return {
    authorLabel: t.authorRole || 'Enterprise Stakeholder',
    roleLabel: 'Client Partner (NDA Protected)',
    sectorLabel: t.companyName ? 'Enterprise Organization (Anonymised)' : 'Enterprise Client',
    quote: safeQuote,
    initials: 'CL',
    isAnonymised: true,
  }
}

function sanitizeLexicalNodeTree(node: LexicalAstNode): LexicalAstNode {
  return {
    ...node,
    text: typeof node.text === 'string' ? sanitizePublicClaimText(node.text) : node.text,
    children: Array.isArray(node.children)
      ? node.children.map((child) => sanitizeLexicalNodeTree(child))
      : node.children,
  }
}

export function sanitizeRichTextDoc<T extends { root?: LexicalAstNode } | null | undefined>(doc: T): T {
  if (!doc || !doc.root) return doc
  return {
    ...doc,
    root: sanitizeLexicalNodeTree(doc.root),
  } as T
}

export function sanitizeClientDtoForPublic(client: ClientDto): ClientDto {
  const safe = anonymizePendingClient(client)
  const cleanLogo =
    client.logo && typeof client.logo === 'object'
      ? { ...client.logo, alt: safe.displayName }
      : client.logo
  const cleaned: ClientDto & { verificationNotes?: unknown } = {
    ...client,
    name: safe.displayName,
    sector: safe.sectorLabel,
    scale: client.scale ? sanitizePublicClaimText(client.scale) : client.scale,
    impact: safe.highlight || null,
    logo: cleanLogo,
    websiteUrl: null,
  }
  delete cleaned.verificationNotes
  return cleaned
}

export function sanitizeSectionBlocks(sections: Array<Record<string, unknown>>): Array<Record<string, unknown>> {
  return sections.map((block) => {
    const next: Record<string, unknown> = { ...block }
    for (const textKey of ['heading', 'headline', 'subheadline', 'intro', 'summary', 'description'] as const) {
      if (typeof next[textKey] === 'string') {
        next[textKey] = sanitizePublicClaimText(next[textKey] as string)
      }
    }
    for (const docKey of ['body', 'content', 'architectureSummary', 'detailedModalBody'] as const) {
      if (next[docKey] && typeof next[docKey] === 'object') {
        next[docKey] = sanitizeRichTextDoc(next[docKey] as { root?: LexicalAstNode })
      }
    }
    if (Array.isArray(next.services)) {
      next.services = next.services.map((srv) =>
        typeof srv === 'object' && srv !== null ? sanitizeServiceDtoForPublic(srv as ServiceDto, false) : srv,
      )
    }
    if (Array.isArray(next.caseStudies)) {
      next.caseStudies = next.caseStudies.map((cs) =>
        typeof cs === 'object' && cs !== null ? sanitizeCaseStudyDtoForPublic(cs as CaseStudyDto) : cs,
      )
    }
    if (Array.isArray(next.clients)) {
      next.clients = next.clients.map((cl) =>
        typeof cl === 'object' && cl !== null ? sanitizeClientDtoForPublic(cl as ClientDto) : cl,
      )
    }
    if (Array.isArray(next.industries)) {
      next.industries = next.industries.map((ind) =>
        typeof ind === 'object' && ind !== null ? sanitizeIndustryDtoForPublic(ind as IndustryDto) : ind,
      )
    }
    if (Array.isArray(next.testimonials)) {
      next.testimonials = next.testimonials.map((t) =>
        typeof t === 'object' && t !== null ? sanitizeTestimonialDtoForPublic(t as TestimonialDto) : t,
      )
    }
    return next
  })
}

export function sanitizeServiceDtoForPublic(
  doc: ServiceDto,
  includeRelatedCaseStudies = false,
): ServiceDto {
  const isVerified = doc.verificationStatus === 'VERIFIED'
  const cleanRelated = includeRelatedCaseStudies
    ? (doc.relatedCaseStudies || [])
        .filter((cs): cs is CaseStudyDto => Boolean(cs) && typeof cs === 'object')
        .map((cs) => sanitizeCaseStudyDtoForPublic(cs))
    : []
  const cleanSections = Array.isArray(doc.sections)
    ? sanitizeSectionBlocks(doc.sections as Array<Record<string, unknown>>)
    : doc.sections
  const cleaned: ServiceDto & { verificationNotes?: unknown } = {
    ...doc,
    tagline: doc.tagline ? sanitizePublicClaimText(doc.tagline) : doc.tagline,
    summary: sanitizePublicClaimText(doc.summary),
    sla: isVerified ? doc.sla : null,
    metrics: isVerified ? doc.metrics : [],
    deliverables: Array.isArray(doc.deliverables)
      ? doc.deliverables.map((d) => ({
          ...d,
          label: sanitizePublicClaimText(d.label),
          detail: d.detail ? sanitizePublicClaimText(d.detail) : d.detail,
        }))
      : doc.deliverables,
    detailedModalBody: sanitizeRichTextDoc(doc.detailedModalBody),
    technologies: Array.isArray(doc.technologies)
      ? filterPublicTechnologies(doc.technologies)
      : doc.technologies,
    relatedCaseStudies: cleanRelated,
    sections: cleanSections,
    seo: doc.seo
      ? {
          ...doc.seo,
          metaTitle: doc.seo.metaTitle ? sanitizePublicClaimText(doc.seo.metaTitle) : doc.seo.metaTitle,
          metaDescription: doc.seo.metaDescription
            ? sanitizePublicClaimText(doc.seo.metaDescription)
            : doc.seo.metaDescription,
          ogImage: sanitizeMediaRef(doc.seo.ogImage, doc.title),
        }
      : doc.seo,
  }
  delete cleaned.verificationNotes
  return cleaned
}

function sanitizeMediaRef<T extends { alt?: string | null; caption?: string | null } | number | string | null | undefined>(
  media: T,
  fallbackAlt?: string,
): T {
  if (!media || typeof media !== 'object') return media
  return {
    ...media,
    alt: media.alt ? sanitizePublicClaimText(media.alt) : fallbackAlt ?? media.alt,
    caption: media.caption ? sanitizePublicClaimText(media.caption) : media.caption,
  }
}

export function sanitizeIndustryDtoForPublic(ind: IndustryDto): IndustryDto {
  const isVerified = ind.verificationStatus === 'VERIFIED'
  const cleaned: IndustryDto & { verificationNotes?: unknown } = {
    ...ind,
    title: sanitizePublicClaimText(ind.title),
    subtitle: ind.subtitle ? sanitizePublicClaimText(ind.subtitle) : ind.subtitle,
    overview: sanitizePublicClaimText(ind.overview),
    heroImage: sanitizeMediaRef(ind.heroImage, ind.title),
    specs: Array.isArray(ind.specs)
      ? ind.specs.map((sp) => ({ ...sp, label: sanitizePublicClaimText(sp.label) }))
      : ind.specs,
    metrics: isVerified && Array.isArray(ind.metrics)
      ? ind.metrics.map((m) => ({
          ...m,
          label: sanitizePublicClaimText(m.label),
          value: sanitizePublicClaimText(m.value),
        }))
      : [],
    body: sanitizeRichTextDoc(ind.body),
    seo: ind.seo
      ? {
          ...ind.seo,
          metaTitle: ind.seo.metaTitle ? sanitizePublicClaimText(ind.seo.metaTitle) : ind.seo.metaTitle,
          metaDescription: ind.seo.metaDescription
            ? sanitizePublicClaimText(ind.seo.metaDescription)
            : ind.seo.metaDescription,
          ogImage: sanitizeMediaRef(ind.seo.ogImage, sanitizePublicClaimText(ind.title)),
        }
      : ind.seo,
  }
  delete cleaned.verificationNotes
  return cleaned
}

export function sanitizeCaseStudyDtoForPublic(cs: CaseStudyDto): CaseStudyDto {
  const safe = anonymizePendingCaseStudy(cs)
  const cleanClient =
    cs.client && typeof cs.client === 'object' ? sanitizeClientDtoForPublic(cs.client) : cs.client
  const cleanIndustry =
    cs.industry && typeof cs.industry === 'object'
      ? sanitizeIndustryDtoForPublic(cs.industry)
      : cs.industry
  const cleanServices = Array.isArray(cs.services)
    ? cs.services.map((srv) =>
        typeof srv === 'object' && srv !== null ? sanitizeServiceDtoForPublic(srv, false) : srv,
      )
    : cs.services
  const cleanCoverImage = sanitizeMediaRef(cs.coverImage, safe.title)
  const cleaned: CaseStudyDto & { verificationNotes?: unknown } = {
    ...cs,
    title: safe.title,
    summary: safe.summary,
    metricValue: safe.metricValue,
    metricLabel: safe.metricLabel,
    client: cleanClient,
    industry: cleanIndustry,
    services: cleanServices,
    coverImage: cleanCoverImage,
    challenge: sanitizeRichTextDoc(cs.challenge),
    architecture: sanitizeRichTextDoc(cs.architecture),
    seo: cs.seo
      ? {
          ...cs.seo,
          metaTitle: safe.title,
          metaDescription: safe.summary,
          ogImage: sanitizeMediaRef(cs.seo.ogImage, safe.title),
        }
      : cs.seo,
  }
  delete cleaned.verificationNotes
  return cleaned
}

export function sanitizeTestimonialDtoForPublic(t: TestimonialDto): TestimonialDto {
  const safe = anonymizePendingTestimonial(t)
  const cleanClient =
    t.client && typeof t.client === 'object' ? sanitizeClientDtoForPublic(t.client) : t.client
  const cleanService =
    t.service && typeof t.service === 'object'
      ? sanitizeServiceDtoForPublic(t.service, false)
      : t.service
  const cleaned: TestimonialDto & { verificationNotes?: unknown } = {
    ...t,
    quote: safe.quote,
    authorName: safe.authorLabel,
    authorRole: safe.roleLabel,
    companyName: safe.sectorLabel,
    avatar: null,
    client: cleanClient,
    service: cleanService,
  }
  delete cleaned.verificationNotes
  return cleaned
}

export function sanitizePageDtoForPublic(page: PageDto): PageDto {
  const cleanSections =
    Array.isArray(page.sections) && page.sections.length > 0
      ? (sanitizeSectionBlocks(page.sections as Array<Record<string, unknown>>) as PageDto['sections'])
      : page.sections
  return {
    ...page,
    sections: cleanSections,
    seo: page.seo
      ? {
          ...page.seo,
          metaTitle: page.seo.metaTitle ? sanitizePublicClaimText(page.seo.metaTitle) : page.seo.metaTitle,
          metaDescription: page.seo.metaDescription
            ? sanitizePublicClaimText(page.seo.metaDescription)
            : page.seo.metaDescription,
          ogImage: sanitizeMediaRef(page.seo.ogImage),
        }
      : page.seo,
  }
}
