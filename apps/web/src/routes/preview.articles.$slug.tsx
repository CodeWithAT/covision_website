import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import {
  getRequestHeader,
  setResponseHeader,
  setResponseStatus,
} from '@tanstack/react-start/server'
import { useLivePreview } from '@payloadcms/live-preview-react'
import { LexicalRenderer } from '../components/LexicalRenderer'
import { formatMediaUrl } from '../lib/media-url'
import {
  fetchDraftArticleForPreview,
  getPublicCmsUrl,
  type CmsArticle,
} from '../server/cms-client'
import { ensurePostgresPreviewStore } from '../server/db/preview-store'
import { validatePreviewSessionCookie } from '../server/preview/preview-auth'

const getPreviewArticleFn = createServerFn({ method: 'GET' })
  .validator((input: { slug: string }) => input)
  .handler(async ({ data }) => {
    setResponseHeader('Cache-Control', 'no-store, no-cache, must-revalidate')
    setResponseHeader('X-Robots-Tag', 'noindex, nofollow')
    setResponseHeader('Referrer-Policy', 'no-referrer')

    await ensurePostgresPreviewStore()
    const cookieHeader = getRequestHeader('cookie')
    const session = await validatePreviewSessionCookie(cookieHeader, {
      collection: 'articles',
      slug: data.slug,
    })

    if (!session) {
      setResponseStatus(401, 'Unauthorized')
      return {
        authorized: false as const,
        article: null,
        publicCmsUrl: '',
        sessionRole: null,
      }
    }

    const article = await fetchDraftArticleForPreview(data.slug)
    if (!article) {
      setResponseStatus(404, 'Not Found')
      return {
        authorized: true as const,
        article: null,
        publicCmsUrl: getPublicCmsUrl(),
        sessionRole: session.role,
      }
    }

    return {
      authorized: true as const,
      article,
      publicCmsUrl: getPublicCmsUrl(),
      sessionRole: session.role,
    }
  })

export const Route = createFileRoute('/preview/articles/$slug')({
  loader: ({ params }) =>
    getPreviewArticleFn({
      data: { slug: params.slug },
    }),
  head: () => ({
    meta: [
      { title: 'Draft Preview | CoVision Infotech' },
      { name: 'robots', content: 'noindex, nofollow' },
      { name: 'referrer', content: 'no-referrer' },
    ],
  }),
  component: PreviewArticleRoute,
})

const serverProxiedMergeHandler = async ({
  apiPath,
  data,
  endpoint,
}: {
  apiPath: string
  data: Record<string, unknown>
  endpoint: string
  serverURL: string
}) =>
  fetch('/api/preview/merge', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ apiPath, endpoint, data }),
  })

function LivePreviewCanvas({
  initialArticle,
  publicCmsUrl,
  sessionRole,
}: {
  initialArticle: CmsArticle
  publicCmsUrl: string
  sessionRole: string | null
}) {
  const { data } = useLivePreview<CmsArticle>({
    initialData: initialArticle,
    serverURL: publicCmsUrl,
    depth: 1,
    requestHandler: serverProxiedMergeHandler,
  })

  const activeDoc = data && typeof data === 'object' && 'title' in data ? data : initialArticle
  const mediaUrl =
    activeDoc.coverImage && typeof activeDoc.coverImage === 'object'
      ? formatMediaUrl(activeDoc.coverImage.url, publicCmsUrl)
      : null

  const handleExitPreview = async () => {
    await fetch('/api/preview/exit', { method: 'POST', credentials: 'same-origin' })
    window.location.href = '/'
  }

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 space-y-6">
      <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 px-4 py-3 text-xs font-mono text-amber-900 dark:text-amber-100 flex flex-wrap items-center justify-between gap-2">
        <span>
          AUTHORIZED DRAFT PREVIEW SESSION ({sessionRole || 'editor'} • HttpOnly Cookie • postMessage Ready)
        </span>
        <div className="flex items-center gap-3">
          <span className="font-bold uppercase">Status: {activeDoc._status || 'draft'}</span>
          <button
            type="button"
            onClick={handleExitPreview}
            className="rounded border border-amber-400 dark:border-amber-600 bg-white dark:bg-[#1C2541] px-2.5 py-1 text-[0.6875rem] font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50"
          >
            Exit Preview
          </button>
        </div>
      </div>

      <nav
        aria-label="Preview sections"
        className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#0052cb] dark:text-slate-200 border-b border-slate-200 dark:border-[#3A506B]/85 pb-3"
      >
        <a href="#preview-overview" className="hover:underline">Overview</a>
        <a href="#preview-media" className="hover:underline">Cover Media</a>
        <a href="#preview-body" className="hover:underline">Article Body</a>
        <a href="#preview-seo" className="hover:underline">SEO Metadata</a>
      </nav>

      <section id="preview-overview" className="space-y-4">
        <h1 className="text-3xl font-bold text-[#0E1116] dark:text-white">{activeDoc.title}</h1>
        <p className="text-base text-slate-600 dark:text-slate-300">{activeDoc.excerpt}</p>
      </section>

      <section id="preview-media">
        {mediaUrl ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] shadow-sm">
            <img
              src={mediaUrl}
              alt={
                typeof activeDoc.coverImage === 'object' && activeDoc.coverImage?.alt
                  ? activeDoc.coverImage.alt
                  : activeDoc.title
              }
              className="w-full max-h-[420px] object-cover"
            />
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-[#3A506B] bg-slate-50 dark:bg-[#1C2541] px-4 py-3 text-xs text-slate-500 dark:text-slate-300">
            No cover image attached to this draft.
          </div>
        )}
      </section>

      <section id="preview-body" className="rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-6">
        <LexicalRenderer content={activeDoc.content} />
      </section>

      <section id="preview-seo" className="rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-slate-50 dark:bg-[#1C2541] p-5 space-y-2 text-xs">
        <div className="font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">SEO Preview</div>
        <div className="font-semibold text-[#0052cb] dark:text-slate-200">{activeDoc.seo?.metaTitle || activeDoc.title}</div>
        <div className="text-slate-600 dark:text-slate-300">{activeDoc.seo?.metaDescription || activeDoc.excerpt}</div>
      </section>
    </article>
  )
}

function PreviewArticleRoute() {
  const result = Route.useLoaderData()

  if (!result.authorized) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-3">
        <div className="inline-flex rounded-full bg-rose-50 dark:bg-rose-950/50 px-3 py-1 text-xs font-mono font-bold text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
          HTTP 401 • UNAUTHORIZED PREVIEW
        </div>
        <h1 className="text-2xl font-bold text-[#0E1116] dark:text-white">Preview Authorization Required</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Missing, expired, or invalid preview session cookie. Launch preview cleanly from an authenticated Payload CMS session.
        </p>
      </div>
    )
  }

  if (!result.article) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-3">
        <h1 className="text-2xl font-bold text-[#0E1116] dark:text-white">Draft Article Not Found</h1>
      </div>
    )
  }

  return (
    <LivePreviewCanvas
      initialArticle={result.article}
      publicCmsUrl={result.publicCmsUrl}
      sessionRole={result.sessionRole}
    />
  )
}
