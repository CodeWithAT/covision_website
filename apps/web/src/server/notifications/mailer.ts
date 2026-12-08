export interface OutboundMailMessage {
  to: string
  subject: string
  text: string
  html?: string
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
  const relayUrl = process.env.MAIL_HTTP_RELAY_URL
  if (relayUrl) {
    return new WebhookHttpMailTransport(relayUrl, process.env.MAIL_HTTP_RELAY_TOKEN)
  }
  return new LoggingMailTransport()
}
