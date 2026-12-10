import { describe, expect, it } from 'vitest'
import { LeadSubmissionSchema, generateLeadReferenceCode } from '../src/server/leads/service'
import { consumeInMemoryRateLimit } from '../src/server/db/rate-limiter'
import {
  buildLeadConfirmationAutoReplyEmail,
  buildLeadNotificationEmail,
  escapeMailHtml,
  readSmtpEnvConfig,
  resolveNotificationRecipient,
  sanitizeMailHeader,
  shouldSendVisitorAutoReply,
} from '../src/server/notifications/mailer'

describe('Contact & Zoho Mail Unit Tests', () => {
  it('selects smtp.zoho.in on port 465 SSL when SMTP_USER is a @zohomail.in address', () => {
    const cfg = readSmtpEnvConfig({
      SMTP_USER: 'covisioninfotech@zohomail.in',
      SMTP_PASS: 'app-pass-placeholder',
    })
    expect(cfg).toEqual({
      host: 'smtp.zoho.in',
      port: 465,
      secure: true,
      user: 'covisioninfotech@zohomail.in',
      pass: 'app-pass-placeholder',
      from: 'CoVision Infotech <covisioninfotech@zohomail.in>',
    })

    expect(
      resolveNotificationRecipient({
        SMTP_USER: 'covisioninfotech@zohomail.in',
      }),
    ).toBe('covisioninfotech@zohomail.in')
  })

  it('strips CR/LF header injection and escapes HTML in Zoho notification emails', () => {
    const sanitized = sanitizeMailHeader("Normal\r\nBcc: attacker@evil.example")
    expect(sanitized).toBe('Normal Bcc: attacker@evil.example')
    expect(sanitized).not.toMatch(/[\r\n]/)

    expect(escapeMailHtml('<script>alert("xss")</script>')).toBe(
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;',
    )

    const mail = buildLeadNotificationEmail({
      referenceCode: 'COV-2026-ABC123',
      fullName: 'Rohan <Admin>',
      workEmail: 'rohan@company.example',
      company: "Acme\r\nInjected",
      serviceInterest: '[Demo] CoCommerce™',
      budgetRange: 'Flexible calendar slot',
      message: 'We would like a demo of <b>CoCommerce</b>.',
      sourcePath: '/contact?intent=demo',
    })

    expect(mail.subject).toBe('[CoVision Lead COV-2026-ABC123] New enquiry (Acme Injected)')
    expect(mail.replyTo).toBe('rohan@company.example')
    expect(mail.html).toContain('&lt;b&gt;CoCommerce&lt;/b&gt;')
    expect(mail.html).toContain('Guided Product Demo — Product Specialists Desk')
    expect(mail.html).toContain('Timeline / Scope')
    expect(mail.text).toContain('COV-2026-ABC123')
  })

  it('validates lead payloads and accepts optional honeypot field for server-side blocking', () => {
    const valid = LeadSubmissionSchema.safeParse({
      fullName: 'Ananya Verma',
      workEmail: 'ananya@enterprise.example',
      company: 'Meridian Systems',
      message: 'Requesting architecture review for cloud migration.',
      sourcePath: '/contact',
      consentAccepted: true,
    })
    expect(valid.success).toBe(true)

    const withHoneypot = LeadSubmissionSchema.safeParse({
      fullName: 'Bot User',
      workEmail: 'bot@spam.example',
      message: 'Automated spam test payload submitted directly.',
      websiteUrl: 'https://spam-link.example',
      consentAccepted: true,
    })
    expect(withHoneypot.success).toBe(true)
    if (withHoneypot.success) {
      expect(withHoneypot.data.websiteUrl).toBe('https://spam-link.example')
    }

    expect(generateLeadReferenceCode()).toMatch(/^COV-\d{4}-[A-F0-9]{6}$/)
  })

  it('enforces in-memory rate limits cleanly at 5 requests per window', () => {
    const key = `unit-test-ip:${Date.now()}`
    const now = 1_750_000_000_000
    for (let i = 1; i <= 5; i++) {
      const res = consumeInMemoryRateLimit({ bucketKey: key, limit: 5, windowMs: 60_000, nowMs: now })
      expect(res.allowed).toBe(true)
      expect(res.remaining).toBe(5 - i)
    }
    const sixth = consumeInMemoryRateLimit({ bucketKey: key, limit: 5, windowMs: 60_000, nowMs: now })
    expect(sixth.allowed).toBe(false)
    expect(sixth.remaining).toBe(0)
  })

  it('builds XSS-safe visitor confirmation auto-reply emails and guards against bounce loops', () => {
    expect(shouldSendVisitorAutoReply('buyer@acme-corp.com', 'covisioninfotech@zohomail.in')).toBe(true)
    expect(shouldSendVisitorAutoReply('covisioninfotech@zohomail.in', 'covisioninfotech@zohomail.in')).toBe(false)
    expect(shouldSendVisitorAutoReply('test@company.example', 'covisioninfotech@zohomail.in')).toBe(false)
    expect(shouldSendVisitorAutoReply('noreply@vendor.com', 'covisioninfotech@zohomail.in')).toBe(false)

    const reply = buildLeadConfirmationAutoReplyEmail({
      referenceCode: 'COV-2026-XYZ999',
      fullName: 'Ananya <CTO>',
      serviceInterest: '[Project] AI & Automation Practice',
      supportEmail: 'covisioninfotech@zohomail.in',
    })

    expect(reply.subject).toBe('Thank you for contacting CoVision Infotech — Reference COV-2026-XYZ999')
    expect(reply.replyTo).toBe('covisioninfotech@zohomail.in')
    expect(reply.headers?.['Auto-Submitted']).toBe('auto-replied')
    expect(reply.headers?.['X-Auto-Response-Suppress']).toBe('All')
    expect(reply.html).toContain('Ananya')
    expect(reply.html).toContain('Solutions Engineering Desk')
    expect(reply.html).toContain('What Happens Next')
    expect(reply.html).toContain('COV-2026-XYZ999')
    expect(reply.text).toContain('Within 1 business day')
  })
})
