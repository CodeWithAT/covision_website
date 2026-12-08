import { getCmsBaseUrl, getCmsServiceJwt, getPublicMediaBaseUrl } from '../cms-client'
import { writeStructuredLog } from '../observability/logger'

export const PREVIEWABLE_COLLECTIONS = new Set([
  'articles',
  'blog-posts',
  'pages',
  'services',
  'solutions',
  'saas-products',
  'industries',
  'case-studies',
  'video-posts',
  'resources',
])

export async function fetchDraftDocumentForPreview(
  collection: string,
  slug: string,
): Promise<{ doc: Record<string, unknown> | null; publicMediaBaseUrl: string }> {
  if (!PREVIEWABLE_COLLECTIONS.has(collection)) {
    return { doc: null, publicMediaBaseUrl: getPublicMediaBaseUrl() }
  }

  try {
    const token = await getCmsServiceJwt()
    const cleanSlug = encodeURIComponent(slug.trim())
    const response = await fetch(
      `${getCmsBaseUrl()}/api/${encodeURIComponent(collection)}?where[slug][equals]=${cleanSlug}&draft=true&depth=2&limit=1`,
      {
        headers: {
          Accept: 'application/json',
          Authorization: `JWT ${token}`,
        },
      },
    )

    if (!response.ok) {
      writeStructuredLog('warn', 'cms.preview.fetch_failed', {
        collection,
        slug,
        status: response.status,
      })
      return { doc: null, publicMediaBaseUrl: getPublicMediaBaseUrl() }
    }

    const json = (await response.json()) as { docs?: Array<Record<string, unknown>> }
    return {
      doc: json.docs?.[0] ?? null,
      publicMediaBaseUrl: getPublicMediaBaseUrl(),
    }
  } catch (error) {
    writeStructuredLog('error', 'cms.preview.fetch_error', {
      collection,
      slug,
      error: error instanceof Error ? error.message : String(error),
    })
    return { doc: null, publicMediaBaseUrl: getPublicMediaBaseUrl() }
  }
}
