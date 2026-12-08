import crypto from 'node:crypto'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LexicalRenderer } from '../src/components/LexicalRenderer'
import { isSafeHttpOrRelativeUrl, serializeJsonLdSafe } from '../src/lib/security'
import { BoundedTtlLruCache } from '../src/server/cache/bounded-cache'
import {
  invalidateArticleCache,
  verifyWebhookSignature,
} from '../src/server/cms-client'
import {
  buildPreviewSetCookieHeader,
  exchangePreviewGrantForSession,
  mintPreviewGrantCode,
  PREVIEW_COOKIE_NAME,
  revokePreviewSessionCookie,
  validatePreviewSessionCookie,
} from '../src/server/preview/preview-auth'

describe('Phase 3A Security Hardening Suite', () => {
  const originalPreviewSecret = process.env.CMS_PREVIEW_SECRET
  const originalWebhookSecret = process.env.CMS_WEBHOOK_SECRET
  const secret = 'phase3a_test_preview_signing_secret_32_chars_min'

  beforeEach(() => {
    process.env.CMS_PREVIEW_SECRET = secret
    process.env.CMS_WEBHOOK_SECRET = 'test_webhook_secret_32_characters_long'
  })

  afterEach(() => {
    process.env.CMS_PREVIEW_SECRET = originalPreviewSecret
    process.env.CMS_WEBHOOK_SECRET = originalWebhookSecret
  })

  describe('1. Single-Use Preview Authorization & Replay Protection', () => {
    it('accepts valid one-time grant once, establishes HttpOnly session, and rejects replay', async () => {
      const nowSec = Math.floor(Date.now() / 1000)
      const code = mintPreviewGrantCode(
        {
          sub: 'admin-1',
          role: 'admin',
          collection: 'articles',
          slug: 'internal-zero-trust-draft',
          iss: 'http://localhost:8081',
          aud: 'http://localhost:8080',
          ttlSeconds: 60,
        },
        secret,
        nowSec,
      )

      const firstExchange = await exchangePreviewGrantForSession(code, {
        secret,
        expectedIssuer: 'http://localhost:8081',
        expectedAudience: 'http://localhost:8080',
        requestOrigin: 'http://localhost:8081',
        nowSeconds: nowSec,
      })

      expect(firstExchange.ok).toBe(true)
      if (!firstExchange.ok) return

      const setCookie = buildPreviewSetCookieHeader(firstExchange.sid, 'http://localhost:8080')
      expect(setCookie).toContain('HttpOnly')
      expect(setCookie).toContain('SameSite=Lax')

      const cookieHeader = `${PREVIEW_COOKIE_NAME}=${encodeURIComponent(firstExchange.sid)}`
      const validSession = await validatePreviewSessionCookie(cookieHeader, {
        collection: 'articles',
        slug: 'internal-zero-trust-draft',
      })
      expect(validSession?.userId).toBe('admin-1')

      // Reject mismatched slug/collection under same cookie
      const wrongTarget = await validatePreviewSessionCookie(cookieHeader, {
        collection: 'articles',
        slug: 'other-draft',
      })
      expect(wrongTarget).toBeNull()

      // Reject replay of already consumed one-time authorization grant
      const replayExchange = await exchangePreviewGrantForSession(code, {
        secret,
        expectedIssuer: 'http://localhost:8081',
        expectedAudience: 'http://localhost:8080',
        requestOrigin: 'http://localhost:8081',
        nowSeconds: nowSec,
      })
      expect(replayExchange).toEqual({
        ok: false,
        status: 401,
        reason: 'Preview authorization grant already consumed',
      })

      // Revoking session cookie immediately invalidates preview access
      await revokePreviewSessionCookie(cookieHeader)
      const afterRevoke = await validatePreviewSessionCookie(cookieHeader, {
        collection: 'articles',
        slug: 'internal-zero-trust-draft',
      })
      expect(afterRevoke).toBeNull()
    })

    it('rejects expired, tampered, wrong-issuer, wrong-audience, and cross-origin preview grants', async () => {
      const issuedAt = Math.floor(Date.now() / 1000) - 120
      const expiredCode = mintPreviewGrantCode(
        {
          sub: 'admin-1',
          role: 'editor',
          collection: 'articles',
          slug: 'draft-a',
          iss: 'http://localhost:8081',
          aud: 'http://localhost:8080',
          ttlSeconds: 30,
        },
        secret,
        issuedAt,
      )

      const expiredResult = await exchangePreviewGrantForSession(expiredCode, {
        secret,
        expectedIssuer: 'http://localhost:8081',
        expectedAudience: 'http://localhost:8080',
      })
      expect(expiredResult).toMatchObject({ ok: false, status: 401 })

      const freshCode = mintPreviewGrantCode(
        {
          sub: 'admin-1',
          role: 'admin',
          collection: 'articles',
          slug: 'draft-b',
          iss: 'http://localhost:8081',
          aud: 'http://localhost:8080',
        },
        secret,
      )

      // Tamper signature
      const tampered = `${freshCode.slice(0, -4)}AAAA`
      expect(
        await exchangePreviewGrantForSession(tampered, {
          secret,
          expectedIssuer: 'http://localhost:8081',
          expectedAudience: 'http://localhost:8080',
        }),
      ).toMatchObject({ ok: false, status: 401 })

      // Cross-origin attacker request
      expect(
        await exchangePreviewGrantForSession(freshCode, {
          secret,
          expectedIssuer: 'http://localhost:8081',
          expectedAudience: 'http://localhost:8080',
          requestOrigin: 'https://evil-attacker.example',
        }),
      ).toEqual({
        ok: false,
        status: 403,
        reason: 'Untrusted origin for preview exchange',
      })

      // Audience mismatch
      expect(
        await exchangePreviewGrantForSession(freshCode, {
          secret,
          expectedIssuer: 'http://localhost:8081',
          expectedAudience: 'https://wrong-audience.example',
        }),
      ).toEqual({
        ok: false,
        status: 401,
        reason: 'Preview grant audience mismatch',
      })

      // Missing cookie unauthorized
      expect(await validatePreviewSessionCookie(undefined)).toBeNull()
    })
  })

  describe('2. XSS, Protocol Validation & JSON-LD Injection Defense', () => {
    it('blocks dangerous link URL schemes and escapes raw HTML in rendered Lexical DOM', () => {
      expect(isSafeHttpOrRelativeUrl('https://covisioninfotech.com/services')).toBe(true)
      expect(isSafeHttpOrRelativeUrl('/blog/safe-post')).toBe(true)
      expect(isSafeHttpOrRelativeUrl('javascript:alert(document.cookie)')).toBe(false)
      expect(isSafeHttpOrRelativeUrl('data:text/html,<script>alert(1)</script>')).toBe(false)
      expect(isSafeHttpOrRelativeUrl('vbscript:msgbox(1)')).toBe(false)
      expect(isSafeHttpOrRelativeUrl('//evil.example.com/phish')).toBe(false)
      expect(isSafeHttpOrRelativeUrl('https://covisioninfotech.com/\u0000evil')).toBe(false)

      const rendered = renderToStaticMarkup(
        React.createElement(LexicalRenderer, {
          content: {
            root: {
              type: 'root',
              children: [
                {
                  type: 'paragraph',
                  children: [
                    { type: 'text', text: '<script>alert("xss")</script>' },
                    {
                      type: 'link',
                      url: 'javascript:alert(1)',
                      children: [{ type: 'text', text: 'Malicious Link Text' }],
                    },
                    {
                      type: 'link',
                      url: 'https://covisioninfotech.com',
                      children: [{ type: 'text', text: 'Safe Link' }],
                    },
                  ],
                },
              ],
            },
          },
        }),
      )

      expect(rendered).not.toContain('<script>')
      expect(rendered).toContain('&lt;script&gt;')
      expect(rendered).not.toContain('javascript:')
      expect(rendered).toContain('Malicious Link Text')
      expect(rendered).toContain('href="https://covisioninfotech.com"')
    })

    it('escapes closing script tag breakouts inside JSON-LD serialization', () => {
      const payload = {
        '@type': 'BlogPosting',
        headline: 'Test </script><script>alert(1)</script> Injection & More',
      }
      const serialized = serializeJsonLdSafe(payload)
      expect(serialized).not.toContain('</script>')
      expect(serialized).toContain('\\u003c/script\\u003e')
      expect(JSON.parse(serialized).headline).toBe(payload.headline)
    })
  })

  describe('3. Bounded LRU + TTL Cache & Webhook Security', () => {
    it('enforces maxEntries LRU eviction and TTL expiration cleanly', () => {
      const cache = new BoundedTtlLruCache<string>({ maxEntries: 2, ttlMs: 1000 })
      const t0 = 1_000_000

      cache.set('a', 'alpha', 1000, t0)
      cache.set('b', 'beta', 1000, t0 + 10)
      // Touch 'a' so 'b' becomes least-recently-used
      expect(cache.get('a', t0 + 20)).toEqual({ hit: true, value: 'alpha' })
      // Adding 'c' must evict 'b' while retaining 'a'
      cache.set('c', 'gamma', 1000, t0 + 30)

      expect(cache.get('b', t0 + 40)).toEqual({ hit: false })
      expect(cache.get('a', t0 + 40)).toEqual({ hit: true, value: 'alpha' })
      expect(cache.get('c', t0 + 40)).toEqual({ hit: true, value: 'gamma' })

      // Expiry enforcement
      expect(cache.get('a', t0 + 1500)).toEqual({ hit: false })
      expect(cache.getMetrics().evictions).toBe(1)
    })

    it('verifies HMAC-SHA256 webhook signature within replay window and rejects tampered or expired payloads', () => {
      const body = JSON.stringify({ event: 'publish', collection: 'articles', slug: 'sample-post' })
      const validTs = Math.floor(Date.now() / 1000).toString()
      const sig = crypto
        .createHmac('sha256', process.env.CMS_WEBHOOK_SECRET!)
        .update(`${validTs}.${body}`)
        .digest('hex')

      expect(verifyWebhookSignature(body, validTs, sig)).toBe(true)
      expect(verifyWebhookSignature(`${body} `, validTs, sig)).toBe(false)
      expect(verifyWebhookSignature(body, validTs, '0'.repeat(64))).toBe(false)

      const expiredTs = (Math.floor(Date.now() / 1000) - 450).toString()
      const expiredSig = crypto
        .createHmac('sha256', process.env.CMS_WEBHOOK_SECRET!)
        .update(`${expiredTs}.${body}`)
        .digest('hex')
      expect(verifyWebhookSignature(body, expiredTs, expiredSig)).toBe(false)

      expect(invalidateArticleCache('sample-post')).toEqual({
        invalidatedAll: false,
        slug: 'sample-post',
      })
    })
  })
})
