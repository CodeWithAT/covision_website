import { describe, expect, it } from 'vitest'
import {
  CALL_TIME_SLOTS,
  formatSelectedCallSlot,
  getUpcomingBusinessDays,
} from '../src/lib/booking-slots'
import { LeadSubmissionSchema, generateLeadReferenceCode } from '../src/server/leads/service'
import { NewsletterSubscribeSchema } from '../src/server/newsletter/service'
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

  it('generates 5 Mon-Fri upcoming business days for call scheduling and formats selected slots', () => {
    // Friday 2026-12-11 UTC -> must skip Sat Dec 12 and Sun Dec 13 cleanly
    const fri = new Date('2026-12-11T10:00:00Z')
    const days = getUpcomingBusinessDays(5, fri)
    expect(days).toHaveLength(5)
    expect(days[0]).toEqual({ isoDate: '2026-12-14', dayShort: 'Mon', dateLabel: '14 Dec' })
    expect(days.every((d) => d.dayShort !== 'Sat' && d.dayShort !== 'Sun')).toBe(true)

    const formatted = formatSelectedCallSlot(days[0], CALL_TIME_SLOTS[1], 'Asia/Kolkata')
    expect(formatted).toBe('Mon, 14 Dec (2026-12-14) at 14:00 IST (Visitor TZ: Asia/Kolkata)')
  })

  it('BUG-09: validates newsletter payloads and accepts optional honeypot field for spam detection', () => {
    const valid = NewsletterSubscribeSchema.safeParse({
      email: 'architect@enterprise.example',
      fullName: 'Priya Nair',
      sourcePath: '/insights',
      topics: ['engineering'],
      consentAccepted: true,
    })
    expect(valid.success).toBe(true)

    const botSubmission = NewsletterSubscribeSchema.safeParse({
      email: 'bot@spam.example',
      websiteUrl: 'https://spam.example/promo',
      consentAccepted: true,
    })
    expect(botSubmission.success).toBe(true)
    if (botSubmission.success) {
      expect(botSubmission.data.websiteUrl).toBe('https://spam.example/promo')
    }
  })
})
