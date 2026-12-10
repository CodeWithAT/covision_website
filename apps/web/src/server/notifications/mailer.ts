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
}

export interface SmtpEnvConfig {
  host: string
  port: number
  secure: boolean
  user: string
  pass: string
  from: string
}

/** Strips CR/LF characters to prevent SMTP header injection in subjects/addresses. */
export function sanitizeMailHeader(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim()
}

export function escapeMailHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Reads SMTP configuration from server environment variables (never hardcoded). */
export function readSmtpEnvConfig(
  env: Record<string, string | undefined> = process.env,
): SmtpEnvConfig | null {
  const user = env.SMTP_USER?.trim()
  const pass = env.SMTP_PASS?.trim()
  if (!user || !pass) return null

  const defaultHost = user.toLowerCase().endsWith('@zohomail.in')
    ? 'smtp.zoho.in'
    : 'smtp.zoho.com'
  const host = env.SMTP_HOST?.trim() || defaultHost
  const parsedPort = Number(env.SMTP_PORT || '465')
  const port =
    Number.isFinite(parsedPort) && parsedPort >= 1 && parsedPort <= 65535 ? parsedPort : 465
  const secureEnv = env.SMTP_SECURE?.trim().toLowerCase()
  const secure =
    secureEnv === 'true' ? true : secureEnv === 'false' ? false : port === 465
  const from = sanitizeMailHeader(env.SMTP_FROM?.trim() || `CoVision Infotech <${user}>`)

  return { host, port, secure, user, pass, from }
}

export class SmtpMailTransport implements MailTransport {
  readonly name = 'zoho-smtp'
  private readonly config: SmtpEnvConfig
  private transporter: Transporter | null = null

  constructor(config: SmtpEnvConfig) {
    this.config = config
  }

  private getTransporter(): Transporter {
    if (!this.transporter) {
      this.transporter = nodemailer.createTransport({
        host: this.config.host,
        port: this.config.port,
        secure: this.config.secure,
        auth: {
          user: this.config.user,
          pass: this.config.pass,
        },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
      })
    }
    return this.transporter
  }

  async sendMail(message: OutboundMailMessage): Promise<MailSendResult> {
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
    const response = await fetch(this.endpointUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(message),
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
  }
}

let customTransport: MailTransport | null = null

export function setMailTransport(transport: MailTransport | null): void {
  customTransport = transport
}

export function getMailTransport(): MailTransport {
  if (customTransport) return customTransport
  const smtp = readSmtpEnvConfig()
  if (smtp) {
    return new SmtpMailTransport(smtp)
  }
  const relayUrl = process.env.MAIL_HTTP_RELAY_URL
  if (relayUrl) {
    return new WebhookHttpMailTransport(relayUrl, process.env.MAIL_HTTP_RELAY_TOKEN)
  }
  return new LoggingMailTransport()
}

export function resolveNotificationRecipient(
  env: Record<string, string | undefined> = process.env,
): string {
  return (
    env.LEADS_NOTIFICATION_EMAIL?.trim() ||
    env.SMTP_USER?.trim() ||
    'covisioninfotech@zohomail.in'
  )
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
  const rows: [string, string][] = [
    ['Reference', input.referenceCode],
    ['Full Name', input.fullName],
    ['Work Email', input.workEmail],
    ['Phone', input.phone || 'Not provided'],
    ['Company', input.company || 'Not provided'],
    ['Service / Topic', input.serviceInterest || 'General'],
    ['Budget / Scope / Window', input.budgetRange || 'Not specified'],
    ['Source Page', input.sourcePath || '/'],
  ]

  const text = `${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nMessage:\n${input.message}`
  const htmlRows = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:12px;font-weight:600;width:150px;">${escapeMailHtml(label)}</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:13px;">${escapeMailHtml(value)}</td></tr>`,
    )
    .join('')

  const html = [
    '<div style="font-family:Arial,Helvetica,sans-serif;max-width:620px;margin:0 auto;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">',
    '<div style="background:#0052cb;color:#ffffff;padding:18px 22px;"><h2 style="margin:0;font-size:18px;">New Website Enquiry</h2>',
    `<p style="margin:4px 0 0;font-size:12px;opacity:0.9;">Reference: ${escapeMailHtml(input.referenceCode)}</p></div>`,
    `<table style="width:100%;border-collapse:collapse;">${htmlRows}</table>`,
    `<div style="padding:16px 22px;background:#f8fafc;"><div style="font-size:12px;font-weight:700;color:#475569;margin-bottom:6px;">MESSAGE</div><div style="font-size:14px;line-height:1.55;color:#0f172a;white-space:pre-wrap;">${escapeMailHtml(input.message)}</div></div>`,
    '</div>',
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
  const firstName = sanitizeMailHeader(input.fullName).split(/\s+/)[0] || 'there'
  const topic = input.serviceInterest?.trim() || 'Enterprise Consultation'

  const subject = `[CoVision Infotech] Enquiry Received — Reference ${safeRef}`
  const text = [
    `Dear ${firstName},`,
    '',
    `Thank you for contacting CoVision Infotech. Your enquiry has been received and logged under reference ${safeRef}.`,
    '',
    `Topic / Route: ${topic}`,
    `Expected Response: Within 1 business day (Mon-Fri, 09:00-18:00 IST / UTC+5:30; EU & US morning overlap)`,
    '',
    `If you have additional context, architectural notes, or NDA requirements to share before we respond, simply reply to this email or write to ${supportEmail} referencing ${safeRef}.`,
    '',
    'Best regards,',
    'CoVision Infotech',
    supportEmail,
  ].join('\n')

  const html = [
    '<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background:#ffffff;">',
    '<div style="background:#0A1628;color:#ffffff;padding:20px 24px;">',
    '<div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#38bdf8;font-weight:700;">CoVision Infotech</div>',
    '<h2 style="margin:6px 0 0;font-size:18px;font-weight:700;color:#ffffff;">Thank you — we have received your enquiry</h2>',
    '</div>',
    '<div style="padding:22px 24px;color:#0f172a;font-size:14px;line-height:1.6;">',
    `<p style="margin:0 0 12px;">Dear ${escapeMailHtml(firstName)},</p>`,
    `<p style="margin:0 0 16px;">Your request has been logged cleanly and routed to our team for review.</p>`,
    '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;margin-bottom:16px;">',
    `<div style="font-size:12px;color:#475569;margin-bottom:4px;"><strong>Reference Number:</strong> <span style="font-family:monospace;color:#0052cb;font-weight:700;">${escapeMailHtml(safeRef)}</span></div>`,
    `<div style="font-size:12px;color:#475569;margin-bottom:4px;"><strong>Topic / Queue:</strong> ${escapeMailHtml(topic)}</div>`,
    '<div style="font-size:12px;color:#475569;"><strong>Expected Response Window:</strong> Within 1 business day (Mon–Fri, 09:00–18:00 IST / UTC+5:30)</div>',
    '</div>',
    `<p style="margin:0 0 16px;font-size:13px;color:#475569;">Need to share additional files or an NDA? Reply directly to <a href="mailto:${escapeMailHtml(supportEmail)}" style="color:#0052cb;font-weight:600;">${escapeMailHtml(supportEmail)}</a> with reference <strong>${escapeMailHtml(safeRef)}</strong>.</p>`,
    '<p style="margin:0;font-size:13px;color:#0f172a;">Best regards,<br/><strong>CoVision Infotech</strong></p>',
    '</div>',
    '</div>',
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
