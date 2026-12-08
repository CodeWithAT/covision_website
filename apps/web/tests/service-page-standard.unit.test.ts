import { describe, expect, it } from 'vitest'
import {
  DELIVERY_STAGE_ORDER,
  getServicePageStandard,
  SERVICE_PAGE_PARTS,
} from '../src/lib/service-page-standard'
import { sanitizePublicClaimText } from '../src/lib/credibility-governance'
import { getSaasProductDossier } from '../src/lib/saas-product-dossiers'

const SERVICE_SLUGS = [
  'software-engineering',
  'app-development',
  'data-analytics',
  'cloud-infrastructure',
  'ai-ml-integration',
  'ux-ui-design',
]

const VALID_INTENTS = ['project', 'demo', 'technical', 'partner', 'support']

describe('Phase 6 Service-Page Content Standard (Roadmap Section 10)', () => {
  it('defines the exact 8-part repeatable structure in order', () => {
    expect(SERVICE_PAGE_PARTS.map((p) => p.id)).toEqual([
      'problem',
      'outcome',
      'capabilities',
      'use-cases',
      'delivery',
      'technology',
      'proof',
      'next-step',
    ])
  })

  it('covers discovery, design, build, quality assurance, deployment and support for every practice', () => {
    expect(DELIVERY_STAGE_ORDER).toEqual([
      'Discovery',
      'Design',
      'Build',
      'Quality assurance',
      'Deployment',
      'Support',
    ])
    for (const slug of SERVICE_SLUGS) {
      const std = getServicePageStandard(slug)
      expect(std.slug).toBe(slug)
      expect(std.delivery.map((d) => d.stage)).toEqual(DELIVERY_STAGE_ORDER)
      for (const stage of std.delivery) expect(stage.summary.length).toBeGreaterThan(20)
    }
  })

  it('provides 3-5 realistic use cases, outcomes, capabilities and a service-specific CTA per practice', () => {
    for (const slug of SERVICE_SLUGS) {
      const std = getServicePageStandard(slug)
      expect(std.useCases.length).toBeGreaterThanOrEqual(3)
      expect(std.useCases.length).toBeLessThanOrEqual(5)
      expect(std.outcomes.length).toBeGreaterThanOrEqual(3)
      expect(std.capabilities.length).toBeGreaterThanOrEqual(5)
      expect(std.businessProblem.signals.length).toBeGreaterThanOrEqual(3)
      expect(VALID_INTENTS).toContain(std.nextStep.intent)
      expect(std.nextStep.label).not.toMatch(/^(contact|get in touch|request scope)/i)
      expect(std.integrationFocus.length).toBeGreaterThan(0)
    }
  })

  it('gives each practice a distinct next step instead of one generic contact link', () => {
    const labels = SERVICE_SLUGS.map((s) => getServicePageStandard(s).nextStep.label)
    expect(new Set(labels).size).toBe(SERVICE_SLUGS.length)
  })

  it('never publishes numeric performance, SLA, certification or guarantee claims in editorial copy', () => {
    const forbidden =
      /\d+(\.\d+)?\s*%|\bSLA\b|\bSOC\b|ISO\s*27001|HIPAA|PCI|guarantee|99\.9|\buptime\b|\bms\b|Fortune\s*500|\$\d/i
    for (const slug of SERVICE_SLUGS) {
      expect(JSON.stringify(getServicePageStandard(slug))).not.toMatch(forbidden)
    }
  })

  it('falls back safely for unknown service slugs', () => {
    const std = getServicePageStandard('does-not-exist')
    expect(std.delivery.map((d) => d.stage)).toEqual(DELIVERY_STAGE_ORDER)
    expect(std.useCases.length).toBeGreaterThanOrEqual(3)
  })
})

describe('Phase 5/6 cross-audit: product dossiers stay honest (Roadmap Sections 4 and 8)', () => {
  it('does not invent version numbers, dated release promises or unqualified security claims', () => {
    for (const slug of ['cocommerce', 'cogniflow-ai', 'coedge-fabric', 'coui-studio', 'datapulse-bi']) {
      const dossier = getSaasProductDossier(slug)
      for (const rel of dossier.releaseNotes) {
        expect(rel.version).not.toMatch(/\bv\d/i)
        expect(rel.dateLabel).not.toMatch(/20\d\d/)
      }
      const text = JSON.stringify(dossier)
      expect(text).not.toMatch(/Zero External Model Training|immutable|never used to train|production-tested across/i)
    }
  })

  it('keeps sanitized output stable when applied twice (idempotent)', () => {
    const sample = 'Full compliance with GDPR, CCPA, and SOC-2 data standards with 99.99% uptime.'
    const once = sanitizePublicClaimText(sample)
    expect(sanitizePublicClaimText(once)).toBe(once)
  })
})
