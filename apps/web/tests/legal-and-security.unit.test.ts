import { describe, expect, it } from 'vitest'
import {
  getLegalPolicyTemplate,
  LEGAL_POLICY_LINKS,
  resolveCanonicalLegalSlug,
} from '../src/lib/legal-policies'

const RISKY_LEGAL_CLAIMS =
  /\bSLA\b|guarantee|SOC[\s-]*2|ISO\s*27001|HIPAA|PCI-DSS|AES-256|WCAG\s*AAA|zero[- ]downtime|certified/i

describe('Phase 7 Security & Legal Policy Governance (Roadmap Section 11)', () => {
  it('defines all four required legal policy routes with valid /legal/ paths', () => {
    expect(LEGAL_POLICY_LINKS.map((l) => l.href)).toEqual([
      '/legal/privacy-policy',
      '/legal/cookie-notice',
      '/legal/terms-of-use',
      '/legal/accessibility-statement',
    ])
  })

  it('resolves canonical slugs, legal-* prefixes, and terms-and-sla alias while rejecting invalid slugs', () => {
    expect(resolveCanonicalLegalSlug('privacy-policy')).toBe('privacy-policy')
    expect(resolveCanonicalLegalSlug('legal-cookie-notice')).toBe('cookie-notice')
    expect(resolveCanonicalLegalSlug('terms-and-sla')).toBe('terms-of-use')
    expect(resolveCanonicalLegalSlug('accessibility')).toBe('accessibility-statement')
    expect(resolveCanonicalLegalSlug('non-existent-policy-999')).toBeNull()
  })

  it('renders corporate identity dynamically with unambiguous dates and zero risky SLA or certification claims', () => {
    const companyContext = {
      legalEntityName: 'CoVision Infotech Private Limited',
      primaryContactEmail: 'contact@covisioninfotech.com',
    }

    for (const slug of [
      'privacy-policy',
      'cookie-notice',
      'terms-of-use',
      'accessibility-statement',
      'terms-and-sla',
    ]) {
      const doc = getLegalPolicyTemplate(slug, companyContext)
      expect(doc).not.toBeNull()
      if (!doc) continue

      const serialized = JSON.stringify(doc)
      expect(serialized).toContain('CoVision Infotech Private Limited')
      expect(serialized).toContain('contact@covisioninfotech.com')
      expect(doc.lastReviewedLabel).toMatch(/^\d{2}\s[A-Z][a-z]{2}\s\d{4}$/)
      expect(RISKY_LEGAL_CLAIMS.test(serialized)).toBe(false)
      expect(serialized).not.toMatch(/\bCLM-\d+/i)
    }

    const cookieDoc = getLegalPolicyTemplate('cookie-notice', companyContext)
    expect(cookieDoc?.sections.some((s) => s.showCookiePreferencesButton === true)).toBe(true)

    const a11yDoc = getLegalPolicyTemplate('accessibility-statement', companyContext)
    expect(JSON.stringify(a11yDoc)).toContain('WCAG) 2.2 Level AA')

    expect(getLegalPolicyTemplate('non-existent-policy-999', companyContext)).toBeNull()
  })
})
