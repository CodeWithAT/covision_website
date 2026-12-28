import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  getMailTransport,
  LoggingMailTransport,
  readSmtpEnvConfig,
  readSmtpTransportRuntimeOptions,
  resolveLeadNotificationRouting,
  resolveNotificationRecipient,
  sanitizeMailError,
  SmtpMailTransport,
} from '../src/server/notifications/mailer'

const WEB_ROOT = path.resolve(__dirname, '..')

describe('Phase 6.1 Operations Hardening Unit Tests', () => {
  it('supports ZOHO_MAIL_* aliases, region host selection, port/STARTTLS config, and MAIL_PROVIDER=logging-stub override', () => {
    const zohoAlias = readSmtpEnvConfig({
      ZOHO_MAIL_USER: 'alerts@covision.example',
      ZOHO_MAIL_APP_PASSWORD: 'alias-app-password-123',
      SMTP_REGION: 'eu',
      SMTP_PORT: '587',
    })
    expect(zohoAlias).toEqual({
      host: 'smtp.zoho.eu',
      port: 587,
      secure: false,
      user: 'alerts@covision.example',
      pass: 'alias-app-password-123',
      from: 'CoVision Infotech <alerts@covision.example>',
    })

    const runtime587 = readSmtpTransportRuntimeOptions(
      {
        SMTP_PORT: '587',
        SMTP_CONNECTION_TIMEOUT_MS: '4500',
        SMTP_GREETING_TIMEOUT_MS: '4000',
        SMTP_SOCKET_TIMEOUT_MS: '8000',
      },
      587,
      false,
    )
    expect(runtime587).toEqual({
      requireTLS: true,
      connectionTimeoutMs: 4500,
      greetingTimeoutMs: 4000,
      socketTimeoutMs: 8000,
    })

    const stubOverride = readSmtpEnvConfig({
      MAIL_PROVIDER: 'logging-stub',
      SMTP_USER: 'alerts@covisioninfotech.in',
      SMTP_PASS: 'real-secret-value',
    })
    expect(stubOverride).toBeNull()
    expect(
      getMailTransport({
        MAIL_PROVIDER: 'logging-stub',
        SMTP_USER: 'alerts@covisioninfotech.in',
        SMTP_PASS: 'real-secret-value',
      }),
    ).toBeInstanceOf(LoggingMailTransport)

    expect(
      getMailTransport({
        MAIL_PROVIDER: 'zoho-smtp',
        ZOHO_MAIL_USER: 'ops@covision.example',
        ZOHO_MAIL_APP_PASSWORD: 'secret-value-123',
      }),
    ).toBeInstanceOf(SmtpMailTransport)

    expect(
      resolveNotificationRecipient({
        LEAD_NOTIFICATION_EMAIL: 'desk@covision.example',
      }),
    ).toBe('desk@covision.example')
  })

  it('redacts raw passwords, base64 auth tuples, AUTH payloads, and bearer tokens from mail errors', () => {
    const secret = 'ZohoAppPass#9988'
    const encoded = Buffer.from(secret, 'utf8').toString('base64')
    const sanitized = sanitizeMailError(
      new Error(
        `535 AUTH PLAIN ${encoded} failed with secret ${secret} Bearer tok_abc123.xyz for https://user:${secret}@smtp.zoho.in`,
      ),
      [secret],
    )

    expect(sanitized).not.toContain(secret)
    expect(sanitized).not.toContain(encoded)
    expect(sanitized).not.toContain('tok_abc123')
    expect(sanitized).toContain('[REDACTED]')
  })

  it('guarantees zero public admin registration or unauthenticated admin endpoints exist', () => {
    const apiRoot = path.join(WEB_ROOT, 'src/routes/api')
    const walk = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name)
        return entry.isDirectory() ? walk(full) : full.endsWith('.ts') ? [full] : []
      })

    const files = walk(apiRoot)
    const serializedNames = files.map((f) => path.relative(apiRoot, f).toLowerCase())
    expect(serializedNames.some((n) => n.includes('register') || n.includes('signup'))).toBe(false)

    const usersRoute = fs.readFileSync(path.join(apiRoot, 'admin/users.ts'), 'utf8')
    expect(usersRoute).toContain("requireAdminPermission(request, 'users:manage')")
  })

  it('routes qualified product demos and specialist enquiries to configured product/desk owners cleanly', () => {
    const baseEnv = {
      LEADS_NOTIFICATION_EMAIL: 'leads@covisioninfotech.com',
      DEMO_CRM_NOTIFICATION_EMAIL: 'crm-owner@covisioninfotech.com',
      DEMO_HRMS_NOTIFICATION_EMAIL: 'hrms-owner@covisioninfotech.com',
      DEMO_WEALTHFOUND_NOTIFICATION_EMAIL: 'wealth-owner@covisioninfotech.com',
      PARTNER_NOTIFICATION_EMAIL: 'partners@covisioninfotech.com',
      SUPPORT_NOTIFICATION_EMAIL: 'support@covisioninfotech.com',
    }

    expect(
      resolveLeadNotificationRouting('[Demo] Multi-Tenant CRM & Client Ticket Management Platform', baseEnv),
    ).toMatchObject({
      recipientEmail: 'crm-owner@covisioninfotech.com',
      routeKey: 'demo:multi-tenant-crm',
      configuredOwnerOverride: true,
    })

    expect(
      resolveLeadNotificationRouting('[Demo] Enterprise HRMS & ATS Platform', baseEnv),
    ).toMatchObject({
      recipientEmail: 'hrms-owner@covisioninfotech.com',
      routeKey: 'demo:enterprise-hrms-ats',
      configuredOwnerOverride: true,
    })

    expect(
      resolveLeadNotificationRouting('[Demo] Wealthfound — Mutual Fund Engine', baseEnv),
    ).toMatchObject({
      recipientEmail: 'wealth-owner@covisioninfotech.com',
      routeKey: 'demo:wealthfound',
      configuredOwnerOverride: true,
    })

    expect(
      resolveLeadNotificationRouting('[Partnership] Co-Delivery Partner', baseEnv).recipientEmail,
    ).toBe('partners@covisioninfotech.com')

    expect(
      resolveLeadNotificationRouting('[Support] Enterprise HRMS & ATS Platform', baseEnv).recipientEmail,
    ).toBe('support@covisioninfotech.com')

    // Falls back cleanly to primary leads inbox when per-product overrides are unset
    expect(
      resolveLeadNotificationRouting('[Demo] Multi-Tenant CRM', {
        LEADS_NOTIFICATION_EMAIL: 'leads@covisioninfotech.com',
      }),
    ).toMatchObject({
      recipientEmail: 'leads@covisioninfotech.com',
      configuredOwnerOverride: false,
    })
  })
})
