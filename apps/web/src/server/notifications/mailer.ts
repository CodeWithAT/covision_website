import nodemailer, { type Transporter } from 'nodemailer'

export interface OutboundMailMessage {
  to: string
  subject: string
  text: string
  html?: string
  replyTo?: string
  correlationId?: string | null
  headers?: Record<string, string>
}

export interface MailSendResult {
  provider: string
  providerMessageId: string
  deliveryStatus: 'sent' | 'simulated'
}

export interface MailTransport {
  readonly name: string
  sendMail(message: OutboundMailMessage): Promise<MailSendResult>
  verifyConnection?: () => Promise<SmtpVerificationResult>
  close?: () => void
}

export interface SmtpEnvConfig {
  host: string
  port: number
  secure: boolean
  user: string
  pass: string
  from: string
}

export interface SmtpTransportRuntimeOptions {
  requireTLS: boolean
  connectionTimeoutMs: number
  greetingTimeoutMs: number
  socketTimeoutMs: number
}

export interface SmtpVerificationResult {
  ok: boolean
  configured: boolean
  provider: string
  host?: string
  port?: number
  secure?: boolean
  verifiedAt?: string
  error?: string
}

/** Strips CR/LF characters to prevent SMTP header injection in subjects/addresses. */
export function sanitizeMailHeader(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim()
}

export function sanitizeMailError(error: unknown, secrets: string[] = []): string {
  const raw = error instanceof Error ? error.message : String(error ?? 'Unknown mail error')
  let sanitized = raw
    .replace(/(AUTH\s+(?:PLAIN|LOGIN)\s+)[^\r\n]+/gi, '$1[REDACTED]')
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi, '$1[REDACTED]')
    .replace(/([a-zA-Z0-9._%+-]+:)[^\s@]+(@)/g, '$1[REDACTED]$2')

  for (const secret of secrets) {
    const trimmed = secret?.trim()
    if (!trimmed || trimmed.length < 3) continue
    sanitized = sanitized.split(trimmed).join('[REDACTED]')
    const b64 = Buffer.from(trimmed, 'utf8').toString('base64')
    if (b64.length >= 4) {
      sanitized = sanitized.split(b64).join('[REDACTED]')
    }
  }
  return sanitized.slice(0, 500)
}

export function escapeMailHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function clampInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  const parsed = Number(raw)
  if (!Number.isFinite(parsed)) return fallback
  const rounded = Math.floor(parsed)
  if (rounded < min || rounded > max) return fallback
  return rounded
}

const ZOHO_REGION_HOSTS: Record<string, string> = {
  in: 'smtp.zoho.in',
  com: 'smtp.zoho.com',
  us: 'smtp.zoho.com',
  eu: 'smtp.zoho.eu',
  au: 'smtp.zoho.com.au',
  jp: 'smtp.zoho.jp',
}

/** Reads SMTP configuration from server environment variables (never hardcoded). */
export function readSmtpEnvConfig(
  env: Record<string, string | undefined> = process.env,
): SmtpEnvConfig | null {
  const explicitProvider = env.MAIL_PROVIDER?.trim().toLowerCase()
  if (explicitProvider === 'logging-stub' || explicitProvider === 'http-relay') {
    return null
  }

  const user = env.SMTP_USER?.trim() || env.ZOHO_MAIL_USER?.trim()
  const pass = env.SMTP_PASS?.trim() || env.ZOHO_MAIL_APP_PASSWORD?.trim()
  if (!user || !pass) return null

  const region = env.SMTP_REGION?.trim().toLowerCase()
  const regionHost = region ? ZOHO_REGION_HOSTS[region] : undefined
  const domainFallbackHost = user.toLowerCase().endsWith('@zohomail.in')
    ? 'smtp.zoho.in'
    : 'smtp.zoho.com'
  const host = env.SMTP_HOST?.trim() || env.ZOHO_SMTP_HOST?.trim() || regionHost || domainFallbackHost
  const port = clampInt(env.SMTP_PORT, 465, 1, 65535)
  const secureEnv = env.SMTP_SECURE?.trim().toLowerCase()
  const secure =
    secureEnv === 'true' ? true : secureEnv === 'false' ? false : port === 465
  const from = sanitizeMailHeader(env.SMTP_FROM?.trim() || `CoVision Infotech <${user}>`)

  return { host, port, secure, user, pass, from }
}

export function readSmtpTransportRuntimeOptions(
  env: Record<string, string | undefined> = process.env,
  port = clampInt(env.SMTP_PORT, 465, 1, 65535),
  secure = env.SMTP_SECURE?.trim().toLowerCase() === 'true'
    ? true
    : env.SMTP_SECURE?.trim().toLowerCase() === 'false'
      ? false
      : port === 465,
): SmtpTransportRuntimeOptions {
  const requireTlsEnv = env.SMTP_REQUIRE_TLS?.trim().toLowerCase()
  return {
    requireTLS:
      requireTlsEnv === 'true' ? true : requireTlsEnv === 'false' ? false : !secure && port === 587,
    connectionTimeoutMs: clampInt(env.SMTP_CONNECTION_TIMEOUT_MS, 10_000, 1_000, 60_000),
    greetingTimeoutMs: clampInt(env.SMTP_GREETING_TIMEOUT_MS, 10_000, 1_000, 60_000),
    socketTimeoutMs: clampInt(env.SMTP_SOCKET_TIMEOUT_MS, 15_000, 1_000, 120_000),
  }
}

export class SmtpMailTransport implements MailTransport {
  readonly name = 'zoho-smtp'
  private readonly config: SmtpEnvConfig
  private readonly runtimeOptions: SmtpTransportRuntimeOptions
  private transporter: Transporter | null = null

  constructor(
    config: SmtpEnvConfig,
    runtimeOptions: SmtpTransportRuntimeOptions = readSmtpTransportRuntimeOptions(
      process.env,
      config.port,
      config.secure,
    ),
  ) {
    this.config = config
    this.runtimeOptions = runtimeOptions
  }

  private getTransporter(): Transporter {
    if (!this.transporter) {
      this.transporter = nodemailer.createTransport({
        host: this.config.host,
        port: this.config.port,
        secure: this.config.secure,
        requireTLS: this.runtimeOptions.requireTLS,
        auth: {
          user: this.config.user,
          pass: this.config.pass,
        },
        connectionTimeout: this.runtimeOptions.connectionTimeoutMs,
        greetingTimeout: this.runtimeOptions.greetingTimeoutMs,
        socketTimeout: this.runtimeOptions.socketTimeoutMs,
      })
    }
    return this.transporter
  }

  async verifyConnection(): Promise<SmtpVerificationResult> {
    try {
      await this.getTransporter().verify()
      return {
        ok: true,
        configured: true,
        provider: this.name,
        host: this.config.host,
        port: this.config.port,
        secure: this.config.secure,
        verifiedAt: new Date().toISOString(),
      }
    } catch (error) {
      return {
        ok: false,
        configured: true,
        provider: this.name,
        host: this.config.host,
        port: this.config.port,
        secure: this.config.secure,
        error: sanitizeMailError(error, [this.config.pass, this.config.user]),
      }
    }
  }

  async sendMail(message: OutboundMailMessage): Promise<MailSendResult> {
    try {
      const info = await this.getTransporter().sendMail({
        from: this.config.from,
        to: sanitizeMailHeader(message.to),
        replyTo: message.replyTo ? sanitizeMailHeader(message.replyTo) : undefined,
        subject: sanitizeMailHeader(message.subject),
        text: message.text,
        html: message.html,
        headers: message.correlationId
          ? { 'X-Correlation-Id': sanitizeMailHeader(message.correlationId), ...message.headers }
          : message.headers,
      })

      return {
        provider: this.name,
        providerMessageId: info.messageId || `smtp_${Date.now()}`,
        deliveryStatus: 'sent',
      }
    } catch (error) {
      throw new Error(sanitizeMailError(error, [this.config.pass, this.config.user]))
    }
  }

  close(): void {
    if (this.transporter) {
      this.transporter.close()
      this.transporter = null
    }
  }
}

export class LoggingMailTransport implements MailTransport {
  readonly name = 'logging-stub'

  async sendMail(message: OutboundMailMessage): Promise<MailSendResult> {
    const providerMessageId = `sim_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
    console.info(
      JSON.stringify({
        level: 'info',
        event: 'mail.simulated',
        provider: this.name,
        to: message.to,
        subject: message.subject,
        correlationId: message.correlationId ?? null,
        providerMessageId,
      }),
    )
    return {
      provider: this.name,
      providerMessageId,
      deliveryStatus: 'simulated',
    }
  }
}

export class WebhookHttpMailTransport implements MailTransport {
  readonly name = 'http-relay'
  private readonly endpointUrl: string
  private readonly bearerToken?: string

  constructor(endpointUrl: string, bearerToken?: string) {
    this.endpointUrl = endpointUrl
    this.bearerToken = bearerToken
  }

  async sendMail(message: OutboundMailMessage): Promise<MailSendResult> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }
    if (this.bearerToken) {
      headers.Authorization = `Bearer ${this.bearerToken}`
    }
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 15_000)
    try {
      const response = await fetch(this.endpointUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(message),
        signal: controller.signal,
      })
      if (!response.ok) {
        throw new Error(`HTTP mail relay failed with status ${response.status}`)
      }
      const data = (await response.json().catch(() => ({}))) as { id?: string }
      return {
        provider: this.name,
        providerMessageId: data.id || `http_${Date.now()}`,
        deliveryStatus: 'sent',
      }
    } catch (error) {
      throw new Error(sanitizeMailError(error, this.bearerToken ? [this.bearerToken] : []))
    } finally {
      clearTimeout(timer)
    }
  }
}

let customTransport: MailTransport | null = null

export function setMailTransport(transport: MailTransport | null): void {
  customTransport = transport
}

export function getMailTransport(env: Record<string, string | undefined> = process.env): MailTransport {
  if (customTransport) return customTransport
  const explicitProvider = env.MAIL_PROVIDER?.trim().toLowerCase()
  if (explicitProvider === 'logging-stub') {
    return new LoggingMailTransport()
  }
  const smtp = readSmtpEnvConfig(env)
  if (smtp && (explicitProvider === undefined || explicitProvider === 'zoho-smtp')) {
    return new SmtpMailTransport(smtp, readSmtpTransportRuntimeOptions(env, smtp.port, smtp.secure))
  }
  const relayUrl = env.MAIL_HTTP_RELAY_URL?.trim() || env.MAIL_WEBHOOK_URL?.trim()
  if (relayUrl && (explicitProvider === undefined || explicitProvider === 'http-relay')) {
    return new WebhookHttpMailTransport(relayUrl, env.MAIL_HTTP_RELAY_TOKEN)
  }
  return new LoggingMailTransport()
}

export async function verifySmtpTransportConnection(
  env: Record<string, string | undefined> = process.env,
): Promise<SmtpVerificationResult> {
  const smtp = readSmtpEnvConfig(env)
  if (!smtp) {
    return {
      ok: false,
      configured: false,
      provider: getMailTransport(env).name,
      error: 'Zoho SMTP credentials are not configured (active mode uses fallback transport).',
    }
  }
  const transport = new SmtpMailTransport(
    smtp,
    readSmtpTransportRuntimeOptions(env, smtp.port, smtp.secure),
  )
  try {
    return await transport.verifyConnection()
  } finally {
    transport.close()
  }
}

export function resolveNotificationRecipient(
  env: Record<string, string | undefined> = process.env,
): string {
  return (
    env.LEADS_NOTIFICATION_EMAIL?.trim() ||
    env.LEAD_NOTIFICATION_EMAIL?.trim() ||
    env.ADMIN_INBOX_EMAIL?.trim() ||
    env.SMTP_USER?.trim() ||
    env.ZOHO_MAIL_USER?.trim() ||
    'covisioninfotech@zohomail.in'
  )
}

export interface LeadRecipientRoutingResult {
  recipientEmail: string
  deskName: string
  routeKey: string
  configuredOwnerOverride: boolean
}

/**
 * Routes qualified product demo and specialised enquiries to the configured product or desk owner,
 * falling back cleanly to the primary leads inbox when per-product env vars are unset.
 */
export function resolveLeadNotificationRouting(
  serviceInterest?: string | null,
  env: Record<string, string | undefined> = process.env,
): LeadRecipientRoutingResult {
  const defaultRecipient = resolveNotificationRecipient(env)
  const raw = (serviceInterest || '').trim()
  const lower = raw.toLowerCase()

  if (lower.startsWith('[demo]') || lower.startsWith('[product demo]')) {
    if (lower.includes('crm') || lower.includes('ticket')) {
      const owner = env.DEMO_CRM_NOTIFICATION_EMAIL?.trim() || env.DEMO_NOTIFICATION_EMAIL?.trim()
      return {
        recipientEmail: owner || defaultRecipient,
        deskName: 'Product Specialists Desk (Multi-Tenant CRM)',
        routeKey: 'demo:multi-tenant-crm',
        configuredOwnerOverride: Boolean(owner),
      }
    }
    if (lower.includes('hrms') || lower.includes('ats') || lower.includes('human resource')) {
      const owner = env.DEMO_HRMS_NOTIFICATION_EMAIL?.trim() || env.DEMO_NOTIFICATION_EMAIL?.trim()
      return {
        recipientEmail: owner || defaultRecipient,
        deskName: 'Product Specialists Desk (Enterprise HRMS & ATS)',
        routeKey: 'demo:enterprise-hrms-ats',
        configuredOwnerOverride: Boolean(owner),
      }
    }
    if (lower.includes('wealthfound') || lower.includes('mutual fund') || lower.includes('fintech')) {
      const owner =
        env.DEMO_WEALTHFOUND_NOTIFICATION_EMAIL?.trim() || env.DEMO_NOTIFICATION_EMAIL?.trim()
      return {
        recipientEmail: owner || defaultRecipient,
        deskName: 'Product Specialists Desk (Wealthfound FinTech)',
        routeKey: 'demo:wealthfound',
        configuredOwnerOverride: Boolean(owner),
      }
    }
    const demoOwner = env.DEMO_NOTIFICATION_EMAIL?.trim()
    return {
      recipientEmail: demoOwner || defaultRecipient,
      deskName: 'Product Specialists Desk',
      routeKey: 'demo:suite',
      configuredOwnerOverride: Boolean(demoOwner),
    }
  }

  if (raw.startsWith('[Technical Review]')) {
    const owner = env.TECHNICAL_NOTIFICATION_EMAIL?.trim() || env.SECURITY_NOTIFICATION_EMAIL?.trim()
    return {
      recipientEmail: owner || defaultRecipient,
      deskName: 'Architecture & Security Desk',
      routeKey: 'desk:technical',
      configuredOwnerOverride: Boolean(owner),
    }
  }

  if (raw.startsWith('[Partnership]')) {
    const owner = env.PARTNER_NOTIFICATION_EMAIL?.trim()
    return {
      recipientEmail: owner || defaultRecipient,
      deskName: 'Partnerships & Ecosystem Desk',
      routeKey: 'desk:partner',
      configuredOwnerOverride: Boolean(owner),
    }
  }

  if (raw.startsWith('[Support]')) {
    const owner = env.SUPPORT_NOTIFICATION_EMAIL?.trim()
    return {
      recipientEmail: owner || defaultRecipient,
      deskName: 'Client Support Queue',
      routeKey: 'desk:support',
      configuredOwnerOverride: Boolean(owner),
    }
  }

  return {
    recipientEmail: defaultRecipient,
    deskName: 'Solutions Engineering Desk',
    routeKey: 'desk:project',
    configuredOwnerOverride: false,
  }
}

const EMAIL_FONT_STACK =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"

interface ParsedLeadRouteMeta {
  intentLabel: string
  topic: string
  deskName: string
  responseSla: string
}

function parseLeadRouteMeta(serviceInterest?: string | null): ParsedLeadRouteMeta {
  const raw = (serviceInterest || '').trim()
  const lower = raw.toLowerCase()
  if (lower.startsWith('[demo]') || lower.startsWith('[product demo]')) {
    return {
      intentLabel: 'Guided Product Demo',
      topic: raw.replace(/^\[(product\s+)?demo\]\s*/i, '').trim() || 'CoVision SaaS Platform Suite',
      deskName: 'Product Specialists Desk',
      responseSla: 'Within 1 business day (with tailored agenda & calendar slots)',
    }
  }
  if (raw.startsWith('[Technical Review]')) {
    return {
      intentLabel: 'Technical & Security Review',
      topic: raw.slice('[Technical Review]'.length).trim() || 'Architecture & Security Overview',
      deskName: 'Architecture & Security Desk',
      responseSla: 'Within 1 business day (Mon–Fri, 09:00–18:00 IST / UTC+5:30)',
    }
  }
  if (raw.startsWith('[Partnership]')) {
    return {
      intentLabel: 'Partnership & Ecosystem Inquiry',
      topic: raw.slice('[Partnership]'.length).trim() || 'Co-Delivery & Channel Alliance',
      deskName: 'Partnerships & Ecosystem Desk',
      responseSla: 'Within 2 business days for initial partner alignment',
    }
  }
  if (raw.startsWith('[Support]')) {
    return {
      intentLabel: 'Client & Product Support',
      topic: raw.slice('[Support]'.length).trim() || 'Existing Platform / Managed Service',
      deskName: 'Client Support Queue',
      responseSla: 'Within 1 business day (priority triage for active production impact)',
    }
  }
  const cleanTopic = raw.startsWith('[Project]')
    ? raw.slice('[Project]'.length).trim()
    : raw
  return {
    intentLabel: 'Project Consultation',
    topic: cleanTopic || 'Custom Software & AI Architecture',
    deskName: 'Solutions Engineering Desk',
    responseSla: 'Within 1 business day (Mon–Fri, 09:00–18:00 IST / UTC+5:30)',
  }
}

export function buildLeadNotificationEmail(input: {
  referenceCode: string
  fullName: string
  workEmail: string
  phone?: string | null
  company?: string | null
  serviceInterest?: string | null
  budgetRange?: string | null
  message: string
  sourcePath: string
}): Omit<OutboundMailMessage, 'to' | 'correlationId'> {
  const companySuffix = input.company ? ` (${sanitizeMailHeader(input.company)})` : ''
  const subject = `[CoVision Lead ${input.referenceCode}] New enquiry${companySuffix}`
  const meta = parseLeadRouteMeta(input.serviceInterest)
  const rows: [string, string][] = [
    ['Reference', input.referenceCode],
    ['Route / Desk', `${meta.intentLabel} — ${meta.deskName}`],
    ['Full Name', input.fullName],
    ['Work Email', input.workEmail],
    ['Phone', input.phone || 'Not provided'],
    ['Organisation', input.company || 'Not provided'],
    ['Topic / Product', meta.topic],
    ['Timeline / Scope', input.budgetRange || 'Not specified'],
    ['Source Page', input.sourcePath || '/'],
  ]

  const text = `${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nMessage:\n${input.message}`
  const htmlRows = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:12px;font-weight:600;width:160px;vertical-align:top;">${escapeMailHtml(label)}</td><td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:13px;font-weight:500;">${escapeMailHtml(value)}</td></tr>`,
    )
    .join('')

  const html = [
    '<!DOCTYPE html><html><body style="margin:0;padding:0;background-color:#f4f7fb;">',
    `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f7fb;padding:28px 16px;font-family:${EMAIL_FONT_STACK};">`,
    '<tr><td align="center">',
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">',
    '<tr><td style="height:4px;background-color:#0052cb;font-size:0;line-height:0;">&nbsp;</td></tr>',
    '<tr><td style="background-color:#0A1628;padding:22px 26px;">',
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>',
    '<td><div style="font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#38bdf8;">CoVision Infotech • Lead Intake</div><div style="margin-top:6px;font-size:19px;font-weight:700;color:#ffffff;">New Website Enquiry Received</div></td>',
    `<td align="right" valign="middle"><span style="display:inline-block;padding:6px 12px;border-radius:999px;background-color:#152540;border:1px solid #2b446e;font-family:monospace;font-size:12px;font-weight:700;color:#ffffff;">${escapeMailHtml(input.referenceCode)}</span></td>`,
    '</tr></table>',
    '</td></tr>',
    `<tr><td style="padding:8px 10px 0;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">${htmlRows}</table></td></tr>`,
    '<tr><td style="padding:20px 26px 26px;">',
    '<div style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px 18px;">',
    '<div style="font-size:11px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;color:#475569;margin-bottom:8px;">Enquiry Details</div>',
    `<div style="font-size:14px;line-height:1.6;color:#0f172a;white-space:pre-wrap;">${escapeMailHtml(input.message)}</div>`,
    '</div>',
    '</td></tr>',
    '</table>',
    '</td></tr></table></body></html>',
  ].join('')

  return { subject, text, html, replyTo: input.workEmail }
}

export function shouldSendVisitorAutoReply(
  workEmail: string,
  internalRecipient = resolveNotificationRecipient(),
): boolean {
  const normalized = workEmail.trim().toLowerCase()
  if (!normalized || !normalized.includes('@')) return false
  if (normalized === internalRecipient.trim().toLowerCase()) return false
  const [localPart = '', domain = ''] = normalized.split('@')
  if (
    !domain ||
    domain.endsWith('.example') ||
    domain.endsWith('.local') ||
    domain.endsWith('.test') ||
    domain.endsWith('.invalid') ||
    domain === 'localhost' ||
    domain.endsWith('.localhost')
  ) {
    return false
  }
  if (
    /^(no-?reply|noreply|mailer-daemon|postmaster|bounce|do-not-reply)/i.test(localPart)
  ) {
    return false
  }
  return true
}

export function buildLeadConfirmationAutoReplyEmail(input: {
  referenceCode: string
  fullName: string
  serviceInterest?: string | null
  supportEmail?: string
}): Omit<OutboundMailMessage, 'to' | 'correlationId'> {
  const supportEmail = sanitizeMailHeader(input.supportEmail || resolveNotificationRecipient())
  const safeRef = sanitizeMailHeader(input.referenceCode)
  const fullNameClean = sanitizeMailHeader(input.fullName) || 'there'
  const firstName = fullNameClean.split(/\s+/)[0] || 'there'
  const meta = parseLeadRouteMeta(input.serviceInterest)
  const preheader = `Reference ${safeRef} confirmed — routed to CoVision Infotech ${meta.deskName}. Expected response ${meta.responseSla}.`

  const subject = `Thank you for contacting CoVision Infotech — Reference ${safeRef}`
  const text = [
    `Dear ${firstName},`,
    '',
    `Thank you for reaching out to CoVision Infotech. We have received your ${meta.intentLabel.toLowerCase()} and assigned it to our ${meta.deskName} for review.`,
    '',
    `Reference Number: ${safeRef}`,
    `Enquiry Type: ${meta.intentLabel}`,
    `Topic / Focus: ${meta.topic}`,
    `Assigned Desk: ${meta.deskName}`,
    `Expected Response: ${meta.responseSla}`,
    '',
    'What happens next:',
    '1. Initial Triage — A senior specialist reviews your goals, scope, and technical requirements.',
    '2. Tailored Response — You will hear back within 1 business day with clear next steps or proposed meeting times.',
    '3. Confidentiality Ready — Mutual Non-Disclosure (MNDA) terms are available upon request prior to technical deep dives.',
    '',
    `Need to add context, architectural notes, or request an MNDA right away? Simply reply directly to this email (${supportEmail}) keeping ${safeRef} in the subject line.`,
    '',
    'Useful Links:',
    '- Security & Trust Center: https://covisioninfotech.com/security',
    '- Software & AI Platforms: https://covisioninfotech.com/saas',
    '- Engineering Case Studies: https://covisioninfotech.com/case-studies',
    '',
    'Warm regards,',
    'CoVision Infotech Team',
    'Solutions Engineering & Enterprise Delivery',
    'https://covisioninfotech.com',
  ].join('\n')

  const nextStepsHtml = [
    ['1', 'Initial Triage', 'A senior specialist reviews your objectives, timeline, and technical context.'],
    ['2', 'Personal Response', 'We reply within 1 business day with practical recommendations or proposed calendar slots.'],
    ['3', 'MNDA Ready', 'Mutual Non-Disclosure protection is available prior to sharing sensitive specifications.'],
  ]
    .map(
      ([step, title, desc]) =>
        `<tr><td width="34" valign="top" style="padding:6px 0;"><div style="width:24px;height:24px;border-radius:999px;background-color:#eff6ff;border:1px solid #bfdbfe;color:#0052cb;font-size:12px;font-weight:700;line-height:24px;text-align:center;">${step}</div></td><td valign="top" style="padding:6px 0 6px 10px;"><div style="font-size:13px;font-weight:700;color:#0f172a;">${title}</div><div style="font-size:12.5px;line-height:1.5;color:#475569;margin-top:2px;">${desc}</div></td></tr>`,
    )
    .join('')

  const html = [
    '<!DOCTYPE html><html lang="en"><body style="margin:0;padding:0;background-color:#f4f7fb;">',
    `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeMailHtml(preheader)}</div>`,
    `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f7fb;padding:32px 16px;font-family:${EMAIL_FONT_STACK};">`,
    '<tr><td align="center">',
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">',
    '<tr><td style="height:4px;background-color:#0052cb;font-size:0;line-height:0;">&nbsp;</td></tr>',
    '<tr><td style="background-color:#0A1628;padding:24px 28px;">',
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>',
    '<td><div style="font-size:15px;font-weight:800;letter-spacing:-0.02em;color:#ffffff;">CoVision Infotech<span style="color:#38bdf8;">.</span></div><div style="margin-top:3px;font-size:10.5px;letter-spacing:1.3px;text-transform:uppercase;color:#94a3b8;font-weight:600;">Enterprise Engineering &amp; Applied AI</div></td>',
    `<td align="right" valign="middle"><span style="display:inline-block;padding:6px 12px;border-radius:999px;background-color:#152540;border:1px solid #2b446e;font-family:monospace;font-size:11.5px;font-weight:700;color:#e2e8f0;">${escapeMailHtml(safeRef)}</span></td>`,
    '</tr></table>',
    '</td></tr>',
    '<tr><td style="padding:28px 28px 12px;">',
    `<h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;font-weight:700;color:#0A1628;">We&rsquo;ve received your enquiry, ${escapeMailHtml(firstName)}</h1>`,
    `<p style="margin:0 0 20px;font-size:14px;line-height:1.65;color:#334155;">Thank you for contacting CoVision Infotech. Your request has been routed to our <strong style="color:#0A1628;">${escapeMailHtml(meta.deskName)}</strong> and is now queued for specialist review.</p>`,
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;border-collapse:separate;">',
    `<tr><td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;font-weight:600;width:155px;">Reference Number</td><td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;font-family:monospace;font-size:13px;font-weight:700;color:#0052cb;">${escapeMailHtml(safeRef)}</td></tr>`,
    `<tr><td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;font-weight:600;">Enquiry Route</td><td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:600;color:#0f172a;">${escapeMailHtml(meta.intentLabel)}</td></tr>`,
    `<tr><td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;font-weight:600;">Topic / Focus</td><td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;">${escapeMailHtml(meta.topic)}</td></tr>`,
    `<tr><td style="padding:10px 16px;font-size:12px;color:#64748b;font-weight:600;">Response Window</td><td style="padding:10px 16px;font-size:13px;color:#0f172a;">${escapeMailHtml(meta.responseSla)}</td></tr>`,
    '</table>',
    '<div style="margin-top:22px;padding-top:18px;border-top:1px solid #e2e8f0;">',
    '<div style="font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#64748b;margin-bottom:10px;">What Happens Next</div>',
    `<table role="presentation" width="100%" cellspacing="0" cellpadding="0">${nextStepsHtml}</table>`,
    '</div>',
    '<div style="margin-top:20px;padding:14px 16px;border-radius:10px;background-color:#f8fafc;border-left:3px solid #0052cb;">',
    `<p style="margin:0;font-size:13px;line-height:1.55;color:#334155;">Need to add specifications, RFP files, or request a Mutual NDA before our call? Reply directly to this message or write to <a href="mailto:${escapeMailHtml(supportEmail)}?subject=${encodeURIComponent(`Re: Enquiry ${safeRef}`)}" style="color:#0052cb;font-weight:600;text-decoration:none;">${escapeMailHtml(supportEmail)}</a>.</p>`,
    '</div>',
    '<div style="margin-top:22px;padding-top:18px;border-top:1px solid #e2e8f0;">',
    '<p style="margin:0;font-size:13.5px;line-height:1.6;color:#0f172a;">Warm regards,<br/><strong>CoVision Infotech Team</strong><br/><span style="font-size:12px;color:#64748b;">Solutions Engineering &amp; Enterprise Delivery</span></p>',
    '</div>',
    '</td></tr>',
    '<tr><td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 28px;">',
    '<div style="font-size:12px;margin-bottom:8px;"><a href="https://covisioninfotech.com/security" style="color:#0052cb;text-decoration:none;font-weight:600;">Security &amp; Trust Center</a> &nbsp;&bull;&nbsp; <a href="https://covisioninfotech.com/saas" style="color:#0052cb;text-decoration:none;font-weight:600;">Platforms</a> &nbsp;&bull;&nbsp; <a href="https://covisioninfotech.com/case-studies" style="color:#0052cb;text-decoration:none;font-weight:600;">Case Studies</a></div>',
    '<div style="font-size:11px;line-height:1.5;color:#64748b;">CoVision Infotech Private Limited &bull; <a href="https://covisioninfotech.com" style="color:#64748b;text-decoration:none;">covisioninfotech.com</a><br/>You received this confirmation because an enquiry was submitted on covisioninfotech.com using this address.</div>',
    '</td></tr>',
    '</table>',
    '</td></tr></table></body></html>',
  ].join('')

  return {
    subject,
    text,
    html,
    replyTo: supportEmail,
    headers: {
      'Auto-Submitted': 'auto-replied',
      'X-Auto-Response-Suppress': 'All',
    },
  }
}

export function buildNewsletterNotificationEmail(input: {
  email: string
  fullName?: string | null
  sourcePath: string
  topics: string[]
}): Omit<OutboundMailMessage, 'to' | 'correlationId'> {
  const cleanEmail = sanitizeMailHeader(input.email)
  const subject = `[CoVision Newsletter] New subscriber: ${cleanEmail}`
  const topicsText = input.topics.length > 0 ? input.topics.join(', ') : 'general'
  const text = [
    `Subscriber Email: ${cleanEmail}`,
    `Name: ${input.fullName || 'Not provided'}`,
    `Source Page: ${input.sourcePath || '/'}`,
    `Topics: ${topicsText}`,
  ].join('\n')

  const html = [
    '<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e2e8f0;border-radius:10px;padding:20px;">',
    '<h2 style="margin:0 0 12px;font-size:17px;color:#0052cb;">New Newsletter Subscription Request</h2>',
    `<p style="margin:4px 0;font-size:13px;"><strong>Email:</strong> ${escapeMailHtml(cleanEmail)}</p>`,
    `<p style="margin:4px 0;font-size:13px;"><strong>Name:</strong> ${escapeMailHtml(input.fullName || 'Not provided')}</p>`,
    `<p style="margin:4px 0;font-size:13px;"><strong>Source Page:</strong> ${escapeMailHtml(input.sourcePath || '/')}</p>`,
    `<p style="margin:4px 0;font-size:13px;"><strong>Topics:</strong> ${escapeMailHtml(topicsText)}</p>`,
    '</div>',
  ].join('')

  return { subject, text, html, replyTo: cleanEmail }
}
