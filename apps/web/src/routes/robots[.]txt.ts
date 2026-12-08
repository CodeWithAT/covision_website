import { createFileRoute } from '@tanstack/react-router'
import { fetchSiteChromeGlobals } from '../server/cms/content-api'

const AI_AND_SEARCH_USER_AGENTS = [
  '*',
  'Googlebot',
  'Bingbot',
  'GPTBot',
  'ChatGPT-User',
  'OAI-SearchBot',
  'PerplexityBot',
  'ClaudeBot',
  'anthropic-ai',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
]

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

        const blocks = AI_AND_SEARCH_USER_AGENTS.map(
          (ua) =>
            `User-agent: ${ua}\nAllow: /\nDisallow: /api/\nDisallow: /preview/\n`,
        ).join('\n')

        const body = `${blocks}\nSitemap: ${baseUrl}/sitemap.xml\n`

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
