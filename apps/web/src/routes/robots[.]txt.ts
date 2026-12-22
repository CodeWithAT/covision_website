import { createFileRoute } from '@tanstack/react-router'
import { fetchSiteChromeGlobals } from '../server/cms/content-api'

/**
 * Search-indexing and user-prompt retrieval crawlers allowed to crawl public pages.
 * Note: robots.txt directives express crawler guidance only — private/admin access controls
 * are enforced server-side via authentication cookies, RBAC, and HTTP headers.
 * Vendor notes:
 * - ChatGPT-User & Claude-User handle user-triggered fetches and are NOT guaranteed search indexers.
 * - ClaudeBot (training) vs Claude-SearchBot (search) and Applebot (search) vs Applebot-Extended
 *   (AI training) are kept strictly separated per vendor documentation.
 */
export const SEARCH_AND_ASSISTANT_CRAWLERS = [
  '*',
  'Googlebot',
  'Bingbot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'PerplexityBot',
  'Claude-SearchBot',
  'Claude-User',
  'Applebot',
] as const

export interface ControlledTrainingCrawler {
  agent: string
  envKey: string
  optionKey:
    | 'allowGptBotTraining'
    | 'allowClaudeBotTraining'
    | 'allowAppleBotExtendedTraining'
    | 'allowGoogleExtendedTraining'
    | 'allowCcBotTraining'
}

export const CONTROLLED_TRAINING_CRAWLERS: readonly ControlledTrainingCrawler[] = [
  { agent: 'GPTBot', envKey: 'ALLOW_GPTBOT_TRAINING', optionKey: 'allowGptBotTraining' },
  { agent: 'ClaudeBot', envKey: 'ALLOW_CLAUDEBOT_TRAINING', optionKey: 'allowClaudeBotTraining' },
  {
    agent: 'Applebot-Extended',
    envKey: 'ALLOW_APPLEBOT_EXTENDED_TRAINING',
    optionKey: 'allowAppleBotExtendedTraining',
  },
  {
    agent: 'Google-Extended',
    envKey: 'ALLOW_GOOGLE_EXTENDED_TRAINING',
    optionKey: 'allowGoogleExtendedTraining',
  },
  { agent: 'CCBot', envKey: 'ALLOW_CCBOT_TRAINING', optionKey: 'allowCcBotTraining' },
]

/**
 * Non-public system, preview, and operations paths disallowed for all crawlers.
 * Public assets (/assets/, /fonts/, /cms-media/, /favicon.svg) remain crawlable.
 */
export const DISALLOWED_SYSTEM_PATHS = ['/admin', '/admin/', '/api/', '/preview/'] as const

/**
 * Parses an explicit boolean environment flag safely.
 * Returns `true` strictly for exact `"true"` (case-insensitive), `false` for `"false"` or any
 * other non-empty invalid value, and `undefined` only when unset so explicit false overrides work.
 */
export function parseBooleanEnvFlag(val: string | undefined): boolean | undefined {
  if (val === undefined) return undefined
  const normalized = val.trim().toLowerCase()
  if (!normalized) return undefined
  return normalized === 'true'
}

export interface BuildRobotsTxtOptions {
  baseUrl: string
  customPolicy?: string | null
  allowTrainingCrawlers?: boolean
  allowGptBotTraining?: boolean
  allowClaudeBotTraining?: boolean
  allowAppleBotExtendedTraining?: boolean
  allowGoogleExtendedTraining?: boolean
  allowCcBotTraining?: boolean
}

export function buildRobotsTxtContent(options: BuildRobotsTxtOptions): string {
  const cleanBase = options.baseUrl.trim().replace(/\/+$/, '') || 'https://covisioninfotech.com'
  const customPolicy = (options.customPolicy || '').trim()

  if (/^Disallow:\s*\/\s*$/im.test(customPolicy)) {
    return `${customPolicy}\nSitemap: ${cleanBase}/sitemap.xml\n`
  }

  const emittedAgents = new Set<string>()
  const blocks: string[] = []
  const systemDisallows = DISALLOWED_SYSTEM_PATHS.map((p) => `Disallow: ${p}`).join('\n')

  for (const ua of SEARCH_AND_ASSISTANT_CRAWLERS) {
    const key = ua.toLowerCase()
    if (emittedAgents.has(key)) continue
    emittedAgents.add(key)
    blocks.push(`User-agent: ${ua}\nAllow: /\n${systemDisallows}\n`)
  }

  const globalTrainingDefault = options.allowTrainingCrawlers === true

  for (const entry of CONTROLLED_TRAINING_CRAWLERS) {
    const key = entry.agent.toLowerCase()
    if (emittedAgents.has(key)) continue
    emittedAgents.add(key)

    const explicitBotFlag = options[entry.optionKey]
    const allowed =
      explicitBotFlag !== undefined ? explicitBotFlag === true : globalTrainingDefault

    if (allowed) {
      // Even if a training crawler is explicitly enabled via env, private paths remain excluded.
      blocks.push(`User-agent: ${entry.agent}\nAllow: /\n${systemDisallows}\n`)
    } else {
      blocks.push(`User-agent: ${entry.agent}\nDisallow: /\n`)
    }
  }

  return `${blocks.join('\n')}\nSitemap: ${cleanBase}/sitemap.xml\n`
}

export const Route = createFileRoute('/robots.txt')({
  server: {
    handlers: {
      GET: async () => {
        const chrome = await fetchSiteChromeGlobals()
        const baseUrl = (
          chrome.globalSeo?.canonicalBaseUrl ||
          process.env.PUBLIC_WEB_URL ||
          'https://covisioninfotech.com'
        )
          .trim()
          .replace(/\/+$/, '')

        const body = buildRobotsTxtContent({
          baseUrl,
          customPolicy: chrome.globalSeo?.robotsPolicy,
          allowTrainingCrawlers: parseBooleanEnvFlag(process.env.ALLOW_AI_TRAINING_CRAWLERS),
          allowGptBotTraining: parseBooleanEnvFlag(process.env.ALLOW_GPTBOT_TRAINING),
          allowClaudeBotTraining: parseBooleanEnvFlag(process.env.ALLOW_CLAUDEBOT_TRAINING),
          allowAppleBotExtendedTraining: parseBooleanEnvFlag(
            process.env.ALLOW_APPLEBOT_EXTENDED_TRAINING,
          ),
          allowGoogleExtendedTraining: parseBooleanEnvFlag(
            process.env.ALLOW_GOOGLE_EXTENDED_TRAINING,
          ),
          allowCcBotTraining: parseBooleanEnvFlag(process.env.ALLOW_CCBOT_TRAINING),
        })

        return new Response(body, {
          status: 200,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'public, max-age=300',
          },
        })
      },
    },
  },
})
