import crypto from 'node:crypto'

export const PREVIEW_COOKIE_NAME = 'covision_preview_sid'
export const PREVIEW_CODE_MAX_TTL_SECONDS = 120
export const PREVIEW_SESSION_TTL_MS = 15 * 60 * 1000

export interface PreviewGrantClaims {
  v: 1
  jti: string
  sub: string
  role: 'admin' | 'editor'
  collection: string
  slug: string
  iss: string
  aud: string
  iat: number
  exp: number
}

export interface PreviewSessionRecord {
  sidHash: string
  userId: string
  role: 'admin' | 'editor'
  collection: string
  slug: string
  createdAt: number
  expiresAt: number
}

export interface PreviewReplayStore {
  consumeJti(jti: string, expiresAtMs: number): Promise<boolean>
  saveSession(record: PreviewSessionRecord): Promise<void>
  getSession(sidHash: string): Promise<PreviewSessionRecord | null>
  deleteSession(sidHash: string): Promise<void>
}

class InMemoryPreviewStore implements PreviewReplayStore {
  private readonly usedJtis = new Map<string, number>()
  private readonly sessions = new Map<string, PreviewSessionRecord>()

  async consumeJti(jti: string, expiresAtMs: number): Promise<boolean> {
    const now = Date.now()
    for (const [k, exp] of this.usedJtis.entries()) {
      if (exp <= now) this.usedJtis.delete(k)
    }
    if (this.usedJtis.has(jti)) {
      return false
    }
    this.usedJtis.set(jti, expiresAtMs)
    return true
  }

  async saveSession(record: PreviewSessionRecord): Promise<void> {
    const now = Date.now()
    for (const [k, s] of this.sessions.entries()) {
      if (s.expiresAt <= now) this.sessions.delete(k)
    }
    this.sessions.set(record.sidHash, record)
  }

  async getSession(sidHash: string): Promise<PreviewSessionRecord | null> {
    const s = this.sessions.get(sidHash)
    if (!s) return null
    if (s.expiresAt <= Date.now()) {
      this.sessions.delete(sidHash)
      return null
    }
    return s
  }

  async deleteSession(sidHash: string): Promise<void> {
    this.sessions.delete(sidHash)
  }
}

let activeStore: PreviewReplayStore = new InMemoryPreviewStore()

export function setPreviewReplayStore(store: PreviewReplayStore): void {
  activeStore = store
}

export function hashPreviewSid(sid: string): string {
  return crypto.createHash('sha256').update(sid, 'utf8').digest('hex')
}

export function mintPreviewGrantCode(
  claims: Omit<PreviewGrantClaims, 'v' | 'jti' | 'iat' | 'exp'> & { ttlSeconds?: number },
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): string {
  const ttl = Math.min(PREVIEW_CODE_MAX_TTL_SECONDS, Math.max(5, claims.ttlSeconds ?? 60))
  const fullClaims: PreviewGrantClaims = {
    v: 1,
    jti: crypto.randomUUID(),
    sub: claims.sub,
    role: claims.role,
    collection: claims.collection,
    slug: claims.slug,
    iss: claims.iss,
    aud: claims.aud,
    iat: nowSeconds,
    exp: nowSeconds + ttl,
  }
  const encoded = Buffer.from(JSON.stringify(fullClaims), 'utf8').toString('base64url')
  const sig = crypto.createHmac('sha256', secret).update(encoded, 'utf8').digest('base64url')
  return `${encoded}.${sig}`
}

export function verifyPreviewGrantSignature(
  code: string,
  options: {
    secret: string
    expectedIssuer: string
    expectedAudience: string
    nowSeconds?: number
  },
): { ok: true; claims: PreviewGrantClaims } | { ok: false; reason: string } {
  if (!code || !options.secret) {
    return { ok: false, reason: 'Missing grant code or preview secret' }
  }

  const parts = code.split('.')
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { ok: false, reason: 'Malformed preview authorization grant' }
  }

  const [payloadB64, sigB64] = parts
  const expectedSig = crypto
    .createHmac('sha256', options.secret)
    .update(payloadB64, 'utf8')
    .digest('base64url')

  const actualBuf = Buffer.from(sigB64, 'utf8')
  const expectedBuf = Buffer.from(expectedSig, 'utf8')
  if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return { ok: false, reason: 'Invalid preview authorization signature' }
  }

  let claims: PreviewGrantClaims
  try {
    claims = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as PreviewGrantClaims
  } catch {
    return { ok: false, reason: 'Unreadable preview authorization payload' }
  }

  const now = options.nowSeconds ?? Math.floor(Date.now() / 1000)
  if (claims.v !== 1 || !claims.jti || !claims.slug || !claims.collection) {
    return { ok: false, reason: 'Incomplete preview claims' }
  }
  if (claims.role !== 'admin' && claims.role !== 'editor') {
    return { ok: false, reason: 'Insufficient role for preview' }
  }
  if (claims.iss !== options.expectedIssuer) {
    return { ok: false, reason: 'Preview grant issuer mismatch' }
  }
  if (claims.aud !== options.expectedAudience) {
    return { ok: false, reason: 'Preview grant audience mismatch' }
  }
  if (claims.exp <= now || claims.iat > now + 15 || claims.exp - claims.iat > PREVIEW_CODE_MAX_TTL_SECONDS) {
    return { ok: false, reason: 'Preview authorization grant expired or invalid window' }
  }

  return { ok: true, claims }
}

export async function exchangePreviewGrantForSession(
  code: string,
  options: {
    secret: string
    expectedIssuer: string
    expectedAudience: string
    requestOrigin?: string | null
    nowSeconds?: number
    store?: PreviewReplayStore
  },
): Promise<
  | { ok: true; sid: string; session: PreviewSessionRecord }
  | { ok: false; status: 401 | 403; reason: string }
> {
  if (options.requestOrigin) {
    const allowedOrigins = new Set([options.expectedIssuer, options.expectedAudience])
    if (!allowedOrigins.has(options.requestOrigin)) {
      return { ok: false, status: 403, reason: 'Untrusted origin for preview exchange' }
    }
  }

  const verified = verifyPreviewGrantSignature(code, options)
  if (!verified.ok) {
    return { ok: false, status: 401, reason: verified.reason }
  }

  const store = options.store ?? activeStore
  const consumed = await store.consumeJti(verified.claims.jti, verified.claims.exp * 1000)
  if (!consumed) {
    return { ok: false, status: 401, reason: 'Preview authorization grant already consumed' }
  }

  const sid = crypto.randomBytes(32).toString('base64url')
  const nowMs = (options.nowSeconds ?? Math.floor(Date.now() / 1000)) * 1000
  const session: PreviewSessionRecord = {
    sidHash: hashPreviewSid(sid),
    userId: verified.claims.sub,
    role: verified.claims.role,
    collection: verified.claims.collection,
    slug: verified.claims.slug,
    createdAt: nowMs,
    expiresAt: nowMs + PREVIEW_SESSION_TTL_MS,
  }
  await store.saveSession(session)

  return { ok: true, sid, session }
}

export function extractPreviewSidFromCookieHeader(cookieHeader: string | null | undefined): string | null {
  if (!cookieHeader) return null
  for (const rawPair of cookieHeader.split(';')) {
    const eq = rawPair.indexOf('=')
    if (eq <= 0) continue
    const name = rawPair.slice(0, eq).trim()
    if (name === PREVIEW_COOKIE_NAME) {
      const value = rawPair.slice(eq + 1).trim()
      return value ? decodeURIComponent(value) : null
    }
  }
  return null
}

export async function validatePreviewSessionCookie(
  cookieHeader: string | null | undefined,
  requiredTarget?: { collection: string; slug: string },
  store: PreviewReplayStore = activeStore,
): Promise<PreviewSessionRecord | null> {
  const sid = extractPreviewSidFromCookieHeader(cookieHeader)
  if (!sid) return null
  const session = await store.getSession(hashPreviewSid(sid))
  if (!session) return null
  if (session.expiresAt <= Date.now()) {
    await store.deleteSession(session.sidHash)
    return null
  }
  if (
    requiredTarget &&
    (session.collection !== requiredTarget.collection || session.slug !== requiredTarget.slug)
  ) {
    return null
  }
  return session
}

export async function revokePreviewSessionCookie(
  cookieHeader: string | null | undefined,
  store: PreviewReplayStore = activeStore,
): Promise<void> {
  const sid = extractPreviewSidFromCookieHeader(cookieHeader)
  if (!sid) return
  await store.deleteSession(hashPreviewSid(sid))
}

export function buildPreviewSetCookieHeader(sid: string, publicWebUrl: string, maxAgeSeconds = 900): string {
  const isHttps = publicWebUrl.startsWith('https://')
  const crossSite = process.env.PREVIEW_COOKIE_CROSS_SITE === 'true' && isHttps
  const sameSite = crossSite ? 'SameSite=None; Secure' : isHttps ? 'SameSite=Lax; Secure' : 'SameSite=Lax'
  return `${PREVIEW_COOKIE_NAME}=${encodeURIComponent(sid)}; Path=/; HttpOnly; ${sameSite}; Max-Age=${maxAgeSeconds}`
}

export function buildClearPreviewCookieHeader(publicWebUrl: string): string {
  return buildPreviewSetCookieHeader('', publicWebUrl, 0)
}
