import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import {
  getRequestHeader,
  setResponseHeader,
  setResponseStatus,
} from '@tanstack/react-start/server'
import { useLivePreview } from '@payloadcms/live-preview-react'
import { formatMediaUrl } from '@covision/shared'
import { LexicalRenderer } from '../components/LexicalRenderer'
import { getPublicCmsUrl } from '../server/cms-client'
import {
  fetchDraftDocumentForPreview,
  PREVIEWABLE_COLLECTIONS,
} from '../server/cms/preview-loader'
import { ensurePostgresPreviewStore } from '../server/db/preview-store'
import { validatePreviewSessionCookie } from '../server/preview/preview-auth'

const getPreviewDocumentFn = createServerFn({ method: 'GET' })
  .validator((input: { collection: string; slug: string }) => input)
  .handler(async ({ data }) => {
    setResponseHeader('Cache-Control', 'no-store, no-cache, must-revalidate')
    setResponseHeader('X-Robots-Tag', 'noindex, nofollow')
    setResponseHeader('Referrer-Policy', 'no-referrer')

    if (!PREVIEWABLE_COLLECTIONS.has(data.collection)) {
      setResponseStatus(400, 'Bad Request')
      return {
        authorized: false as const,
        docJson: null,
        collection: data.collection,
        publicCmsUrl: '',
        publicMediaBaseUrl: '',
        sessionRole: null,
      }
    }

    await ensurePostgresPreviewStore()
    const cookieHeader = getRequestHeader('cookie')
    const session = await validatePreviewSessionCookie(cookieHeader, {
      collection: data.collection,
      slug: data.slug,
    })

    if (!session) {
      setResponseStatus(401, 'Unauthorized')
      return {
        authorized: false as const,
        docJson: null,
        collection: data.collection,
        publicCmsUrl: '',
        publicMediaBaseUrl: '',
        sessionRole: null,
      }
    }

    const { doc, publicMediaBaseUrl } = await fetchDraftDocumentForPreview(
      data.collection,
      data.slug,
    )
    if (!doc) {
      setResponseStatus(404, 'Not Found')
      return {
        authorized: true as const,
        docJson: null,
        collection: data.collection,
        publicCmsUrl: getPublicCmsUrl(),
        publicMediaBaseUrl,
        sessionRole: session.role,
      }
    }

    return {
      authorized: true as const,
      docJson: JSON.stringify(doc),
      collection: data.collection,
      publicCmsUrl: getPublicCmsUrl(),
      publicMediaBaseUrl,
      sessionRole: session.role,
    }
  })

export const Route = createFileRoute('/preview/$collection/$slug')({
  loader: ({ params }) =>
    getPreviewDocumentFn({
      data: { collection: params.collection, slug: params.slug },
    }),
  head: () => ({
    meta: [
      { title: 'Draft Preview | CoVision Infotech' },
      { name: 'robots', content: 'noindex, nofollow' },
      { name: 'referrer', content: 'no-referrer' },
    ],
  }),
  component: PreviewCollectionRoute,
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
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ apiPath, endpoint, data }),
  })

function pickPreviewMediaUrl(
  doc: Record<string, unknown>,
  publicMediaBaseUrl: string,
): { url: string; alt: string } | null {
  for (const field of ['coverImage', 'heroImage', 'thumbnail', 'logo'] as const) {
    const val = doc[field]
    if (val && typeof val === 'object' && 'url' in val) {
      const mediaUrl = formatMediaUrl(
        typeof val.url === 'string' ? val.url : null,
        publicMediaBaseUrl,
      )
      if (mediaUrl) {
        const alt =
          'alt' in val && typeof val.alt === 'string' && val.alt.trim()
            ? val.alt
            : 'Preview media'
        return { url: mediaUrl, alt }
      }
    }
  }
  return null
}

function UniversalPreviewCanvas({
  collection,
  initialDoc,
  publicCmsUrl,
  publicMediaBaseUrl,
  sessionRole,
}: {
  collection: string
  initialDoc: Record<string, unknown>
  publicCmsUrl: string
  publicMediaBaseUrl: string
  sessionRole: string | null
}) {
  const { data } = useLivePreview<Record<string, unknown>>({
    initialData: initialDoc,
    serverURL: publicCmsUrl,
    depth: 2,
    requestHandler: serverProxiedMergeHandler,
  })

  const activeDoc = data && typeof data === 'object' ? data : initialDoc
  const title = String(activeDoc.title ?? activeDoc.name ?? activeDoc.slug ?? 'Untitled Draft')
  const description = String(
    activeDoc.excerpt ?? activeDoc.summary ?? activeDoc.overview ?? activeDoc.tagline ?? '',
  )
  const verificationStatus = activeDoc.verificationStatus
    ? String(activeDoc.verificationStatus)
    : 'N/A'
  const media = pickPreviewMediaUrl(activeDoc, publicMediaBaseUrl)
  const richContent = (activeDoc.content ??
    activeDoc.detailedModalBody ??
    activeDoc.architectureSummary ??
    activeDoc.challenge ??
    activeDoc.body ??
    activeDoc.transcript) as { root?: Record<string, unknown> } | null | undefined

  const handleExitPreview = async () => {
    await fetch('/api/preview/exit', { method: 'POST', credentials: 'same-origin' })
    window.location.href = '/'
  }

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 space-y-6">
      <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 px-4 py-3 text-xs font-mono text-amber-900 dark:text-amber-100 flex flex-wrap items-center justify-between gap-2">
        <span>
          AUTHORIZED DRAFT PREVIEW • {collection} ({sessionRole || 'editor'} • Verification:{' '}
          {verificationStatus})
        </span>
        <div className="flex items-center gap-3">
          <span className="font-bold uppercase">
            Status: {String(activeDoc._status || 'draft')}
          </span>
          <button
            type="button"
            onClick={handleExitPreview}
            className="rounded border border-amber-400 dark:border-amber-600 bg-white dark:bg-[#1C2541] px-2.5 py-1 text-[0.6875rem] font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50"
          >
            Exit Preview
          </button>
        </div>
      </div>

      <section className="space-y-4">
        <h1 className="text-3xl font-bold text-[#0E1116] dark:text-white">{title}</h1>
        {description ? <p className="text-base text-slate-600 dark:text-slate-300">{description}</p> : null}
      </section>

      {media ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] shadow-sm">
          <img
            src={media.url}
            alt={media.alt}
            className="w-full max-h-[420px] object-cover"
          />
        </div>
      ) : null}

      {richContent?.root ? (
        <div className="rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] p-6">
          <LexicalRenderer content={richContent as Parameters<typeof LexicalRenderer>[0]['content']} />
        </div>
      ) : null}

      {Array.isArray(activeDoc.sections) && activeDoc.sections.length > 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-[#3A506B]/85 bg-slate-50 dark:bg-[#1C2541] p-6 space-y-4">
          <h2 className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-300 font-bold">
            Page Builder Blocks ({activeDoc.sections.length})
          </h2>
          {activeDoc.sections.map((section: Record<string, unknown>, idx: number) => (
            <div key={String(section.id || idx)} className="rounded-xl bg-white dark:bg-[#1C2541] p-4 border border-slate-200 dark:border-[#3A506B]/85 space-y-1">
              <div className="text-[0.6875rem] font-mono uppercase text-[#0052cb] dark:text-slate-200 font-semibold">
                {String(section.blockType || 'block')}
              </div>
              {section.heading || section.headline ? (
                <div className="font-semibold text-[#0E1116] dark:text-white">
                  {String(section.heading ?? section.headline)}
                </div>
              ) : null}
              {section.subheadline || section.intro || section.description ? (
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {String(section.subheadline ?? section.intro ?? section.description)}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </article>
  )
}

function PreviewCollectionRoute() {
  const result = Route.useLoaderData()

  if (!result.authorized) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-3">
        <div className="inline-flex rounded-full bg-rose-50 dark:bg-rose-950/50 px-3 py-1 text-xs font-mono font-bold text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
          HTTP 401 • UNAUTHORIZED PREVIEW
        </div>
        <h1 className="text-2xl font-bold text-[#0E1116] dark:text-white">Preview Authorization Required</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Missing, expired, or invalid preview session cookie. Launch preview from Payload CMS admin.
        </p>
      </div>
    )
  }

  if (!result.docJson) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-3">
        <h1 className="text-2xl font-bold text-[#0E1116] dark:text-white">Draft Record Not Found</h1>
      </div>
    )
  }

  const parsedDoc = JSON.parse(result.docJson) as Record<string, unknown>

  return (
    <UniversalPreviewCanvas
      collection={result.collection}
      initialDoc={parsedDoc}
      publicCmsUrl={result.publicCmsUrl}
      publicMediaBaseUrl={result.publicMediaBaseUrl}
      sessionRole={result.sessionRole}
    />
  )
}
