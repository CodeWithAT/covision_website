import crypto from 'node:crypto'

const LOCAL_DEV_FALLBACK_PEPPER = 'covision-app-local-dev-hash-pepper'
let ephemeralProdPepper: string | null = null
let warnedMissingProdPepper = false

function getHashPepper(): string {
  const configured = process.env.APP_HASH_PEPPER?.trim() || process.env.CMS_WEBHOOK_SECRET?.trim()
  if (configured) return configured

  if (process.env.NODE_ENV === 'production') {
    if (!ephemeralProdPepper) {
      ephemeralProdPepper = crypto.randomBytes(32).toString('hex')
    }
    if (!warnedMissingProdPepper) {
      warnedMissingProdPepper = true
      console.warn(
        '[security] APP_HASH_PEPPER is not set in production; using ephemeral per-process cryptographic entropy. Configure APP_HASH_PEPPER for stable cross-instance IP hashing.',
      )
    }
    return ephemeralProdPepper
  }

  return LOCAL_DEV_FALLBACK_PEPPER
}

export function hashIpAddress(rawIp: string | null | undefined): string {
  const normalized = (rawIp || 'unknown').trim() || 'unknown'
  return crypto.createHmac('sha256', getHashPepper()).update(normalized, 'utf8').digest('hex')
}

export function hashOpaqueToken(token: string): string {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex')
}

export function hashRequestPayload(payload: unknown): string {
  const serialized = typeof payload === 'string' ? payload : JSON.stringify(payload)
  return crypto.createHash('sha256').update(serialized, 'utf8').digest('hex')
}

export function generateOpaqueToken(byteLength = 32): string {
  return crypto.randomBytes(byteLength).toString('base64url')
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `scrypt$${salt}$${derived}`
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$')
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false
  }
  const [, salt, hexDigest] = parts
  if (!salt || !hexDigest) return false
  const derived = crypto.scryptSync(password, salt, 64)
  const expected = Buffer.from(hexDigest, 'hex')
  if (derived.length !== expected.length) return false
  return crypto.timingSafeEqual(derived, expected)
}
