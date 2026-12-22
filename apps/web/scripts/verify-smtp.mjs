import fs from 'node:fs'
import path from 'node:path'
import nodemailer from 'nodemailer'

function readOptionalEnvFile(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return {}
  const map = {}
  const raw = fs.readFileSync(filePath, 'utf8')
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const idx = trimmed.indexOf('=')
    if (idx === -1) continue
    map[trimmed.slice(0, idx).trim()] = trimmed
      .slice(idx + 1)
      .trim()
      .replace(/^"(.*)"$/, '$1')
  }
  return map
}

function sanitize(text, secrets) {
  let out = String(text || 'Unknown SMTP error')
  for (const secret of secrets) {
    if (!secret || secret.length < 3) continue
    out = out.split(secret).join('[REDACTED]')
  }
  return out
}

const envArg = process.argv.find((a) => a.startsWith('--dotenv='))
const envFile = envArg ? path.resolve(envArg.slice('--dotenv='.length)) : null
const env = { ...readOptionalEnvFile(envFile), ...process.env }

const user = env.SMTP_USER?.trim() || env.ZOHO_MAIL_USER?.trim()
const pass = env.SMTP_PASS?.trim() || env.ZOHO_MAIL_APP_PASSWORD?.trim()

if (!user || !pass) {
  console.log(
    JSON.stringify({
      ok: false,
      configured: false,
      message:
        'SMTP credentials are not configured (set SMTP_USER/SMTP_PASS or ZOHO_MAIL_USER/ZOHO_MAIL_APP_PASSWORD). No external connection attempted.',
    }),
  )
  process.exit(0)
}

const host =
  env.SMTP_HOST?.trim() ||
  env.ZOHO_SMTP_HOST?.trim() ||
  (user.toLowerCase().endsWith('@zohomail.in') ? 'smtp.zoho.in' : 'smtp.zoho.com')
const port = Number(env.SMTP_PORT || '465') || 465
const secure =
  env.SMTP_SECURE?.trim().toLowerCase() === 'false'
    ? false
    : env.SMTP_SECURE?.trim().toLowerCase() === 'true'
      ? true
      : port === 465

const transporter = nodemailer.createTransport({
  host,
  port,
  secure,
  requireTLS: !secure && port === 587,
  auth: { user, pass },
  connectionTimeout: Number(env.SMTP_CONNECTION_TIMEOUT_MS || '10000'),
  greetingTimeout: Number(env.SMTP_GREETING_TIMEOUT_MS || '10000'),
  socketTimeout: Number(env.SMTP_SOCKET_TIMEOUT_MS || '15000'),
})

try {
  await transporter.verify()
  console.log(
    JSON.stringify({
      ok: true,
      configured: true,
      provider: 'zoho-smtp',
      host,
      port,
      secure,
      verifiedAt: new Date().toISOString(),
    }),
  )
} catch (error) {
  console.error(
    JSON.stringify({
      ok: false,
      configured: true,
      provider: 'zoho-smtp',
      host,
      port,
      secure,
      error: sanitize(error instanceof Error ? error.message : String(error), [pass, user]),
    }),
  )
  process.exitCode = 1
} finally {
  transporter.close()
}
