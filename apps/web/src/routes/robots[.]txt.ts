import { createFileRoute } from '@tanstack/react-router'
import { fetchSiteChromeGlobals } from '../server/cms/content-api'

const SEARCH_AND_RETRIEVAL_USER_AGENTS = [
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

const BLOCKED_TRAINING_USER_AGENTS = [
  'GPTBot',
  'ClaudeBot',
  'Applebot-Extended',
  'Google-Extended',
  'CCBot',
] as const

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

        const customPolicy = (chrome.globalSeo?.robotsPolicy || '').trim()
        const blocksAll = /^Disallow:\s*\/\s*$/im.test(customPolicy)

        if (blocksAll) {
          return new Response(`${customPolicy}\nSitemap: ${baseUrl}/sitemap.xml\n`, {
            status: 200,
            headers: {
              'Content-Type': 'text/plain; charset=utf-8',
              'Cache-Control': 'public, max-age=300',
            },
          })
        }

        const allowBlocks = SEARCH_AND_RETRIEVAL_USER_AGENTS.map(
          (ua) =>
            `User-agent: ${ua}\nAllow: /\nDisallow: /admin/\nDisallow: /api/\nDisallow: /preview/\n`,
        ).join('\n')

        const blockTraining = BLOCKED_TRAINING_USER_AGENTS.map(
          (ua) => `User-agent: ${ua}\nDisallow: /\n`,
        ).join('\n')

        const body = `${allowBlocks}\n${blockTraining}\nSitemap: ${baseUrl}/sitemap.xml\n`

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
