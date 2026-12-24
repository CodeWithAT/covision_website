import { describe, expect, it } from 'vitest'
import {
  anonymizePendingCaseStudy,
  anonymizePendingClient,
  anonymizePendingTestimonial,
  filterPublicTechnologies,
  getProductMaturity,
  sanitizeCaseStudyDtoForPublic,
  sanitizeClientDtoForPublic,
  sanitizePublicClaimText,
  sanitizeSaasMetrics,
  sanitizeServiceDtoForPublic,
  sanitizeTestimonialDtoForPublic,
} from '../src/lib/credibility-governance'

describe('Phase 1 Credibility Governance & Claim Register Controls', () => {
  it('softens unverified SLA, certification, PoP count, and benchmark strings cleanly', () => {
    const raw =
      'Built across 120+ global PoPs with SOC-2 Type II, ISO 27001, guaranteeing 99.99% availability, sub-15ms loading, HIPAA-compliant triage, and $240M+ Annual GMV for global brands like Puma, Fila, and Mango.'
    const safe = sanitizePublicClaimText(raw)

    expect(safe).not.toMatch(/99\.99%/i)
    expect(safe).not.toMatch(/120\+\s*(global\s+)?(Points of Presence|PoPs)/i)
    expect(safe).not.toMatch(/sub-15ms/i)
    expect(safe).not.toMatch(/\$240M\+/i)
    expect(safe).not.toMatch(/HIPAA-compliant/i)
    expect(safe).not.toMatch(/SOC-2\s*Type\s*II/i)
    expect(safe).not.toMatch(/\bPuma\b/i)
    expect(safe).toContain('designed for high availability')
    expect(safe).toContain('HIPAA-aligned healthcare')
    expect(safe).toContain('SOC 2-aligned security controls')
    expect(safe).toContain('ISO 27001-aligned security practices')

    const industryRaw =
      'Military-grade encryption adhering strictly to PCI-DSS Level 1 & SOC-2 Compliance, plus HIPAA & HITECH Compliant Pipelines.'
    const industrySafe = sanitizePublicClaimText(industryRaw)
    expect(industrySafe).not.toMatch(/Military-grade|PCI-DSS Level 1|SOC-2 Compliance|HITECH Compliant/i)
    expect(industrySafe).toContain('Enterprise-grade')
    expect(industrySafe).toContain('designed to support')
    expect(industrySafe).toContain('HIPAA & HITECH-aligned')

    const saasCapRaw =
      'High-speed NVMe edge tiering with 99.8% cache hit ratio and instant global cache purge completed in under 250 milliseconds. Full compliance with GDPR, CCPA, and SOC-2 data standards.'
    const saasCapSafe = sanitizePublicClaimText(saasCapRaw)
    expect(saasCapSafe).not.toMatch(/99\.8%|250 milliseconds|Full compliance with/i)
    expect(saasCapSafe).toContain('tuned for high cache hit efficiency')
    expect(saasCapSafe).toContain('designed for rapid invalidation')
    // Idempotency + grammar: softening twice must not stack suffixes
    expect(sanitizePublicClaimText(saasCapSafe)).toBe(saasCapSafe)
    expect(saasCapSafe).not.toMatch(/controls-aligned|controls standards/i)
  })

  it('softens contractual, SLA and assurance wording flagged by the Phase 5 cross-audit', () => {
    const raw =
      'Direct Consultation • 100% Confidential. 100% Client IP Ownership. sub-2-hour SLA response. Vendor Lock-In Guarantee. ENTERPRISE GUARANTEE. Zero external training on files. Zero-Trust Security & Compliance. WCAG AAA Accessibility. Global Edge Network.'
    const safe = sanitizePublicClaimText(raw)
    expect(safe).not.toMatch(/100%|sub-2-hour|Guarantee|GUARANTEE|Zero external|Zero-Trust Security & Compliance|WCAG AAA|Global Edge Network/i)
    expect(safe).toContain('Confidential by Default')
    expect(safe).toContain('Client IP Ownership')
    expect(safe).toContain('Vendor Lock-In Avoidance')
    expect(safe).toContain('ENGAGEMENT PRINCIPLE')
    expect(safe).toContain('Designed to avoid external training')
    expect(safe).toContain('WCAG 2.2 AA-aligned usability')
    expect(sanitizePublicClaimText(safe)).toBe(safe)
  })

  it('replaces combative metaphors with plain business language', () => {
    const safe = sanitizePublicClaimText(
      'Analytics: The Divine Weapon of E-Business. A strategic weapon from our Enterprise Analytics Arsenal (14+ Platforms).',
    )
    expect(safe).not.toMatch(/weapon|arsenal|14\+/i)
    expect(safe).toContain('Turning Data Into Decisions')
    expect(sanitizePublicClaimText(safe)).toBe(safe)
  })

  it('replaces unbenchmarked SaaS metrics with honest architectural targets', () => {
    const safeMetrics = sanitizeSaasMetrics([
      { label: 'Uptime on Sales Surges', value: '99.99%' },
      { label: 'Annual GMV Powered', value: '$240M+' },
      { label: 'Global Edge PoPs', value: '120+' },
    ])

    expect(safeMetrics).toHaveLength(3)
    expect(safeMetrics[0].value).toBe('High Availability')
    expect(safeMetrics[1].value).toBe('High-Volume')
    expect(safeMetrics[2].value).toBe('Multi-Region CDN')
    expect(safeMetrics.every((m) => m.isArchitecturalTarget)).toBe(true)
  })

  it('returns canonical maturity statuses for all 3 real products', () => {
    const allowed = new Set(['Available', 'Early Access', 'Pilot', 'Planned'])
    for (const slug of ['multi-tenant-crm', 'enterprise-hrms-ats', 'wealthfound']) {
      const info = getProductMaturity(slug)
      expect(allowed.has(info.status)).toBe(true)
      expect(info.status).toBe('Available')
      expect(info.tailoredCta.length).toBeGreaterThan(5)
    }
    expect(getProductMaturity('wealthfound').readinessNote).toMatch(/PostgreSQL|Redis|Hono/i)
  })

  it('anonymises pending-permission enterprise brands, case studies, and executive testimonials', () => {
    const client = anonymizePendingClient({
      slug: 'puma',
      name: 'Puma',
      sector: 'Retail',
      entityKind: 'enterprise_brand',
    })
    expect(client.displayName).not.toContain('Puma')
    expect(client.isAnonymised).toBe(true)

    const cs = anonymizePendingCaseStudy({
      id: 1,
      slug: 'aura-health-ai',
      title: 'HIPAA-compliant autonomous clinical triage',
      summary: 'Built with sub-200ms query response.',
      metricValue: '68%',
      metricLabel: 'Physician Admin Time Cut',
      client: { id: 12, slug: 'aura-health-ai', name: 'Aura Health AI', entityKind: 'enterprise_brand' },
    })
    expect(cs.clientName).not.toContain('Aura Health AI')
    expect(cs.title).not.toContain('HIPAA-compliant')
    expect(cs.summary).not.toContain('sub-200ms')
    expect(cs.isAnonymised).toBe(true)

    const testimonial = anonymizePendingTestimonial({
      id: 2,
      authorName: 'Dr. Elena Rostova',
      authorRole: 'CTO',
      companyName: 'Synapse AI Systems',
      quote: 'Our global API latency dropped from 1.2s to under 15ms with 99.99% uptime and scale revenue by 38% in record time across 140 retail outlets.',
    })
    expect(testimonial.authorLabel).not.toContain('Elena Rostova')
    expect(testimonial.quote).not.toMatch(/99\.99%|38%|140 retail outlets|15ms/)
    expect(testimonial.isAnonymised).toBe(true)
  })

  it('softens absolute quality claims (zero-downtime, zero-defect, 100% test coverage) and preserves casing', () => {
    expect(sanitizePublicClaimText('Zero-Downtime Deployment')).toBe('Low-Disruption Deployment')
    expect(sanitizePublicClaimText('staged zero-downtime releases')).toBe('staged low-disruption releases')
    expect(sanitizePublicClaimText('automated zero-defect wage disbursement')).toBe(
      'automated quality-controlled wage disbursement',
    )
    expect(sanitizePublicClaimText('Uncompromising standards, 100% test coverage')).toBe(
      'Uncompromising standards, thorough automated test coverage',
    )
    const once = sanitizePublicClaimText('Zero-Downtime Deployment')
    expect(sanitizePublicClaimText(once)).toBe(once)
  })

  it('scrubs raw client names, seo metadata and metrics from server DTO payloads cleanly', () => {
    const scrubbedClient = sanitizeClientDtoForPublic({
      id: 1,
      slug: 'puma',
      name: 'Puma',
      sector: 'Retail',
      scale: '140 retail outlets',
      impact: '$240M+ Annual GMV',
      entityKind: 'enterprise_brand',
      websiteUrl: 'https://puma.example.com',
    })
    const visibleClientFields = JSON.stringify({
      name: scrubbedClient.name,
      sector: scrubbedClient.sector,
      scale: scrubbedClient.scale,
      impact: scrubbedClient.impact,
    })
    expect(visibleClientFields).not.toMatch(/Puma|\$240M|140 retail outlets/i)
    expect(scrubbedClient.websiteUrl).toBeNull()

    const scrubbedStudy = sanitizeCaseStudyDtoForPublic({
      id: 2,
      slug: 'puma-omnichannel',
      title: 'Sub-60fps mobile catalog',
      summary: 'Built across 140 retail outlets.',
      metricValue: '38%',
      metricLabel: 'Conversion Lift',
      client: { id: 1, slug: 'puma', name: 'Puma', sector: 'Retail', entityKind: 'enterprise_brand' },
      seo: {
        metaTitle: 'Puma Retail Suite: Sub-60fps mobile catalog',
        metaDescription: 'Puma $240M+ summary',
      },
      challenge: {
        root: { type: 'root', children: [{ type: 'text', text: 'Desync across 140 retail outlets.' }] },
      },
    })
    const studyCopy = JSON.stringify({
      title: scrubbedStudy.title,
      summary: scrubbedStudy.summary,
      seo: scrubbedStudy.seo,
      challenge: scrubbedStudy.challenge,
      clientName: typeof scrubbedStudy.client === 'object' ? scrubbedStudy.client?.name : '',
    })
    expect(studyCopy).not.toMatch(/Puma|140 retail outlets|\$240M|Sub-60fps/i)

    const scrubbedT = sanitizeTestimonialDtoForPublic({
      id: 3,
      authorName: 'Marcus Vance',
      authorRole: 'CTO',
      companyName: 'FinGlobal Technologies (London)',
      quote: 'Helped scale revenue by 38% in record time.',
    })
    expect(JSON.stringify(scrubbedT)).not.toMatch(/Marcus Vance|FinGlobal|38%/i)
    // Idempotency: calling UI helper on scrubbed DTO keeps domain initials
    expect(anonymizePendingTestimonial(scrubbedT).initials).toBe('FT')
  })

  it('removes legacy unverified monolith technology tags and normalizes Lattice phrasing (#091)', () => {
    const visible = filterPublicTechnologies([
      { id: 1, name: 'React', slug: 'react', category: 'frontend' as const },
      { id: 2, name: 'monolith', slug: 'monolith', category: 'frontend' as const },
      { id: 3, name: 'CoVision Lattice', slug: 'covision-lattice', category: 'frontend' as const },
    ])
    expect(visible.map((t) => t.slug)).toEqual(['react', 'covision-lattice'])

    const sanitizedService = sanitizeServiceDtoForPublic({
      id: 1,
      slug: 'ux-ui-design',
      title: 'UI/UX & Product Design',
      summary: 'Powered by CoVision Lattice / Monolith™ for enterprise products.',
      technologies: [
        { id: 1, name: 'React', slug: 'react', category: 'frontend' },
        { id: 2, name: 'monolith', slug: 'monolith', category: 'frontend' },
      ],
    })
    expect(sanitizedService.summary).toBe('Powered by CoVision Lattice™ for enterprise products.')
    expect(
      (sanitizedService.technologies || []).map((t) =>
        typeof t === 'object' && t ? t.slug : String(t),
      ),
    ).toEqual(['react'])
    // Technical architecture descriptions remain untouched
    expect(sanitizePublicClaimText('Re-architected monolithic banking rails')).toBe(
      'Re-architected monolithic banking rails',
    )
  })

  it('softens unstaffed 24/7 claims and strips internal migration notes from vertical client highlights', () => {
    const telemetry = sanitizePublicClaimText('Proactive Telemetry: 24/7 real-time anomaly detection')
    expect(telemetry).toBe('Proactive Telemetry: continuous real-time anomaly detection')
    expect(sanitizePublicClaimText(telemetry)).toBe(telemetry)

    const agents = sanitizePublicClaimText('Intelligent 24/7 customer support assistants')
    expect(agents).toBe('Intelligent always-on customer support assistants')
    expect(sanitizePublicClaimText(agents)).toBe(agents)

    const verticalClient = anonymizePendingClient({
      slug: 'vertical-banking-financial-services',
      name: 'Banking and Financial Services (Vertical Showcase)',
      sector: 'FinTech & Banking Vertical',
      impact: 'Category card in legacy PILLAR_CLIENTS & BRAND_PARTNERS_ROW2; separated from named company clients.',
      entityKind: 'industry_vertical_placeholder',
    })
    expect(verticalClient.highlight).toBe('FinTech & Banking Vertical')
    expect(verticalClient.highlight).not.toMatch(/PILLAR_CLIENTS|BRAND_PARTNERS_ROW2/)

    // Brand name typo guard (Section 13 SEO hygiene)
    expect(sanitizePublicClaimText('At Covison, design is a dialogue.')).toBe(
      'At CoVision, design is a dialogue.',
    )
  })
})
