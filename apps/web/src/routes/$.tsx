import { createFileRoute, notFound, redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { setResponseStatus } from '@tanstack/react-start/server'
import { isSafeHttpOrRelativeUrl } from '@covision/shared'
import { lookupCmsRedirect } from '../server/cms/content-api'

const resolveCatchAllFn = createServerFn({ method: 'GET' })
  .validator((input: { splat: string }) => input)
  .handler(async ({ data }) => {
    const rawSplat = (data.splat || '').trim()
    const pathCandidate = rawSplat.startsWith('/') ? rawSplat : `/${rawSplat}`

    const matched = await lookupCmsRedirect(pathCandidate)
    if (matched && isSafeHttpOrRelativeUrl(matched.destinationUrl)) {
      return {
        redirectTo: matched.destinationUrl,
        statusCode: matched.statusCode,
      }
    }

    setResponseStatus(404, 'Not Found')
    return {
      redirectTo: null,
      statusCode: 404 as const,
    }
  })

export const Route = createFileRoute('/$')({
  loader: async ({ params }) => {
    const result = await resolveCatchAllFn({ data: { splat: params._splat || '' } })
    if (result.redirectTo) {
      throw redirect({
        href: result.redirectTo,
        statusCode: result.statusCode === 302 ? 302 : 301,
      })
    }
    throw notFound()
  },
  head: () => ({
    meta: [
      { title: 'Page Not Found | CoVision Infotech' },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
  }),
  component: () => null,
})
