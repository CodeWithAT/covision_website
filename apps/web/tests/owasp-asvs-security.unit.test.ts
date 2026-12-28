import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { sanitizeLinkUrl, serializeJsonLdSafe } from '../src/lib/security'
import { extractClientIp } from '../src/server/observability/correlation'

const WEB_ROOT = path.resolve(__dirname, '..')

describe('OWASP ASVS Pre-Launch Security Invariants (#112 / L10)', () => {
  it('prevents script-tag breakout and HTML injection in JSON-LD serialization', () => {
    const payload = {
      name: '</script><script>alert(1)</script><!--comment-->',
      note: 'line\u2028break\u2029',
    }
    const serialized = serializeJsonLdSafe(payload)
    expect(serialized).not.toContain('</script>')
    expect(serialized).not.toContain('<script>')
    expect(serialized).not.toContain('<!--')
    expect(serialized).not.toContain('\u2028')
    expect(serialized).not.toContain('\u2029')
  })

  it('blocks unsafe javascript/data schemes and protocol-relative open redirects', () => {
    expect(sanitizeLinkUrl('javascript:alert(1)')).toBeNull()
    expect(sanitizeLinkUrl('data:text/html,<script>alert(1)</script>')).toBeNull()
    expect(sanitizeLinkUrl('vbscript:msgbox(1)')).toBeNull()
    expect(sanitizeLinkUrl('//evil.example/phish')).toBeNull()
    expect(sanitizeLinkUrl('/contact?intent=demo')).toBe('/contact?intent=demo')
    expect(sanitizeLinkUrl('https://covisioninfotech.com/security')).toBe(
      'https://covisioninfotech.com/security',
    )
  })

  it('enforces strict Vercel HTTP security headers and non-leaky global error boundary', () => {
    const vercelConfig = JSON.parse(
      fs.readFileSync(path.join(WEB_ROOT, 'vercel.json'), 'utf8'),
    ) as {
      headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>
    }

    const globalRule = vercelConfig.headers.find((h) => h.source === '/(.*)')
    expect(globalRule).toBeDefined()
    const map = Object.fromEntries((globalRule?.headers || []).map((h) => [h.key, h.value]))

    expect(map['Strict-Transport-Security']).toContain('max-age=63072000')
    expect(map['X-Content-Type-Options']).toBe('nosniff')
    expect(map['Referrer-Policy']).toBe('strict-origin-when-cross-origin')
    expect(map['Content-Security-Policy']).toContain("object-src 'none'")
    expect(map['Content-Security-Policy']).toContain("frame-ancestors 'self'")
    expect(map['Content-Security-Policy']).toContain("base-uri 'self'")
    expect(map['Content-Security-Policy']).not.toContain('unsafe-eval')

    const rootTsx = fs.readFileSync(path.join(WEB_ROOT, 'src/routes/__root.tsx'), 'utf8')
    expect(rootTsx).toContain('errorComponent: GlobalErrorView')
  })

  it('protects every admin data API route with requireAdminApiAuth', () => {
    const leadsAdmin = fs.readFileSync(
      path.join(WEB_ROOT, 'src/routes/api/admin/leads.ts'),
      'utf8',
    )
    const outboxAdmin = fs.readFileSync(
      path.join(WEB_ROOT, 'src/routes/api/admin/outbox.ts'),
      'utf8',
    )
    expect(leadsAdmin).toContain('requireAdminApiAuth')
    expect(outboxAdmin).toContain('requireAdminApiAuth')
  })

  it('never leaks http://localhost:8081 fallbacks inside public routes or client delivery bands', () => {
    const routesDir = path.join(WEB_ROOT, 'src/routes')
    const walk = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name)
        return entry.isDirectory() ? walk(full) : full.endsWith('.tsx') || full.endsWith('.ts') ? [full] : []
      })
    for (const file of walk(routesDir)) {
      const content = fs.readFileSync(file, 'utf8')
      expect(content, `Unexpected localhost:8081 fallback in ${file}`).not.toContain('localhost:8081')
    }
    const deliveryBand = fs.readFileSync(
      path.join(WEB_ROOT, 'src/components/services/EnterpriseDeliverySection.tsx'),
      'utf8',
    )
    expect(deliveryBand).not.toContain('localhost:8081')
  })

  it('hardens client IP extraction against spoofed X-Forwarded-For headers and supports static-mode /api/ready', () => {
    const vercelReq = new Request('https://covisioninfotech.com/api/leads', {
      headers: {
        'x-forwarded-for': '1.2.3.4, 9.9.9.9',
        'x-vercel-forwarded-for': '198.51.100.42',
      },
    })
    expect(extractClientIp(vercelReq)).toBe('198.51.100.42')

    const spoofedChainReq = new Request('https://covisioninfotech.com/api/leads', {
      headers: {
        'x-forwarded-for': 'spoofed-garbage, 203.0.113.7, 198.51.100.88',
      },
    })
    expect(extractClientIp(spoofedChainReq)).toBe('198.51.100.88')

    const malformedReq = new Request('https://covisioninfotech.com/api/leads', {
      headers: {
        'x-forwarded-for': 'not-an-ip-injection; DROP TABLE',
      },
    })
    expect(extractClientIp(malformedReq)).toBe('127.0.0.1')

    const readyRoute = fs.readFileSync(path.join(WEB_ROOT, 'src/routes/api/ready.ts'), 'utf8')
    expect(readyRoute).toContain("mode: 'static-snapshot'")
    expect(readyRoute).toContain("mode: 'static-snapshot-with-db'")

    const securityHelpers = fs.readFileSync(
      path.join(WEB_ROOT, 'src/server/db/security-helpers.ts'),
      'utf8',
    )
    expect(securityHelpers).toContain('crypto.randomBytes(32)')
  })
})
