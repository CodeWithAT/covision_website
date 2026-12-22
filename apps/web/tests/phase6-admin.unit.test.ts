import { describe, expect, it } from 'vitest'
import { sanitizeAuditMetadata } from '../src/server/admin/audit-service'
import { validateAdminCsrf } from '../src/server/admin/http-guard'
import { sanitizeCsvCell } from '../src/server/admin/newsletter-admin-service'
import { getTransportRuntimeStatus } from '../src/server/admin/notifications-admin-service'
import {
  ADMIN_PERMISSIONS,
  getRolePermissions,
  hasAdminPermission,
} from '../src/server/admin/permissions'

describe('Phase 6 Admin Security & Operations Unit Tests', () => {
  it('enforces strict role-based permission boundaries across Super Admin, Sales, Marketing, and Viewer', () => {
    for (const perm of ADMIN_PERMISSIONS) {
      expect(hasAdminPermission('super_admin', perm)).toBe(true)
    }

    expect(hasAdminPermission('admin', 'users:manage')).toBe(false)
    expect(hasAdminPermission('admin', 'audit:read')).toBe(true)
    expect(hasAdminPermission('admin', 'notifications:retry')).toBe(true)

    expect(hasAdminPermission('sales_manager', 'leads:read')).toBe(true)
    expect(hasAdminPermission('sales_manager', 'leads:write')).toBe(true)
    expect(hasAdminPermission('sales_manager', 'newsletter:read')).toBe(false)
    expect(hasAdminPermission('sales_manager', 'newsletter:export')).toBe(false)
    expect(hasAdminPermission('sales_manager', 'notifications:retry')).toBe(false)
    expect(hasAdminPermission('sales_manager', 'audit:read')).toBe(false)
    expect(hasAdminPermission('sales_manager', 'users:manage')).toBe(false)

    expect(hasAdminPermission('marketing_admin', 'newsletter:read')).toBe(true)
    expect(hasAdminPermission('marketing_admin', 'newsletter:write')).toBe(true)
    expect(hasAdminPermission('marketing_admin', 'newsletter:export')).toBe(true)
    expect(hasAdminPermission('marketing_admin', 'leads:read')).toBe(false)
    expect(hasAdminPermission('marketing_admin', 'leads:write')).toBe(false)
    expect(hasAdminPermission('marketing_admin', 'audit:read')).toBe(false)

    expect(hasAdminPermission('viewer', 'dashboard:view')).toBe(true)
    expect(hasAdminPermission('viewer', 'leads:read')).toBe(true)
    expect(hasAdminPermission('viewer', 'leads:write')).toBe(false)
    expect(hasAdminPermission('viewer', 'newsletter:read')).toBe(false)
    expect(hasAdminPermission('viewer', 'newsletter:export')).toBe(false)
    expect(hasAdminPermission('viewer', 'notifications:retry')).toBe(false)
    expect(hasAdminPermission('viewer', 'audit:read')).toBe(false)
    expect(hasAdminPermission('viewer', 'users:manage')).toBe(false)

    expect(getRolePermissions('unknown_role')).toEqual([])
  })

  it('rejects missing anti-CSRF header and cross-origin mutations cleanly', () => {
    const missingHeader = new Request('http://localhost:3000/api/admin/leads', {
      method: 'PATCH',
      headers: { origin: 'http://localhost:3000' },
    })
    expect(validateAdminCsrf(missingHeader)).toMatchObject({
      ok: false,
      code: 'CSRF_TOKEN_MISSING',
    })

    const evilOrigin = new Request('http://localhost:3000/api/admin/leads', {
      method: 'PATCH',
      headers: {
        'x-covision-csrf': '1',
        origin: 'https://attacker.example',
      },
    })
    expect(validateAdminCsrf(evilOrigin)).toMatchObject({
      ok: false,
      code: 'CSRF_ORIGIN_MISMATCH',
    })

    const evilReferer = new Request('http://localhost:3000/api/admin/leads', {
      method: 'POST',
      headers: {
        'x-covision-csrf': '1',
        referer: 'https://attacker.example/form.html',
      },
    })
    expect(validateAdminCsrf(evilReferer)).toMatchObject({
      ok: false,
      code: 'CSRF_REFERER_MISMATCH',
    })

    const validSameOrigin = new Request('http://localhost:3000/api/admin/leads', {
      method: 'PATCH',
      headers: {
        'x-covision-csrf': '1',
        origin: 'http://localhost:3000',
      },
    })
    expect(validateAdminCsrf(validSameOrigin)).toEqual({ ok: true })
  })

  it('sanitizes CSV formula injection payloads and quotes special characters safely', () => {
    expect(sanitizeCsvCell("=cmd|'/C calc'!A0")).toBe("'=cmd|'/C calc'!A0")
    expect(sanitizeCsvCell('+123456')).toBe("'+123456")
    expect(sanitizeCsvCell('-2+3')).toBe("'-2+3")
    expect(sanitizeCsvCell('@SUM(A1:A2)')).toBe("'@SUM(A1:A2)")
    expect(sanitizeCsvCell('=1+1, "test"')).toBe('"\'=1+1, ""test"""')
    expect(sanitizeCsvCell('normal@covision.example')).toBe('normal@covision.example')
  })

  it('redacts sensitive secrets and personal fields in audit metadata without hiding operational fields', () => {
    const clean = sanitizeAuditMetadata({
      referenceCode: 'COV-2026-XYZ',
      previousStatus: 'new',
      newStatus: 'qualified',
      smtpPass: 'super-secret-value',
      confirmUrl: 'https://example.com/confirm?token=abc',
      nested: {
        apiKey: 'key_12345',
        workEmail: 'person@example.com',
        exportedCount: 42,
      },
    })

    expect(clean).toEqual({
      referenceCode: 'COV-2026-XYZ',
      previousStatus: 'new',
      newStatus: 'qualified',
      smtpPass: '[REDACTED]',
      confirmUrl: '[REDACTED]',
      nested: {
        apiKey: '[REDACTED]',
        workEmail: '[REDACTED]',
        exportedCount: 42,
      },
    })
  })

  it('never leaks raw credentials or secrets in mail transport runtime status', () => {
    const prevEnv = {
      MAIL_PROVIDER: process.env.MAIL_PROVIDER,
      SMTP_USER: process.env.SMTP_USER,
      SMTP_PASS: process.env.SMTP_PASS,
      ZOHO_MAIL_USER: process.env.ZOHO_MAIL_USER,
      ZOHO_MAIL_APP_PASSWORD: process.env.ZOHO_MAIL_APP_PASSWORD,
      MAIL_HTTP_RELAY_URL: process.env.MAIL_HTTP_RELAY_URL,
      MAIL_HTTP_RELAY_TOKEN: process.env.MAIL_HTTP_RELAY_TOKEN,
    }
    const fakeSecret = 'TEST_ONLY_FAKE_ZOHO_SECRET_SENTINEL'
    const fakeUser = 'test-only-smtp-user@example.invalid'
    const fakeRelayToken = 'TEST_ONLY_FAKE_RELAY_TOKEN_SENTINEL'

    try {
      delete process.env.MAIL_PROVIDER
      delete process.env.ZOHO_MAIL_USER
      delete process.env.ZOHO_MAIL_APP_PASSWORD
      process.env.SMTP_USER = fakeUser
      process.env.SMTP_PASS = fakeSecret
      process.env.MAIL_HTTP_RELAY_TOKEN = fakeRelayToken

      const status = getTransportRuntimeStatus()
      const serialized = JSON.stringify(status)
      expect(status.providerMode).toBe('zoho-smtp')
      expect(status.isLiveTransportConfigured).toBe(true)
      expect(serialized).not.toContain(fakeSecret)
      expect(serialized).not.toContain(fakeUser)
      expect(serialized).not.toContain(fakeRelayToken)
      expect(serialized).not.toContain('SMTP_PASS')
    } finally {
      for (const [key, val] of Object.entries(prevEnv)) {
        if (val === undefined) delete process.env[key]
        else process.env[key] = val
      }
    }
  })
})
