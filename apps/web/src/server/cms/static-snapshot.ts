import rawSnapshotJson from './cms-snapshot.json?raw'

interface SnapshotPayload {
  generatedAt: string
  globals: Record<string, unknown>
  collections: Record<string, Array<Record<string, unknown>>>
}

let cachedSnapshot: SnapshotPayload | null = null

function getSnapshot(): SnapshotPayload {
  if (!cachedSnapshot) {
    cachedSnapshot = JSON.parse(rawSnapshotJson) as SnapshotPayload
  }
  return cachedSnapshot
}

export function resolveStaticCmsPath(pathWithQuery: string): {
  ok: boolean
  data: unknown
  cmsUnavailable: boolean
} {
  const snapshot = getSnapshot()
  const parsed = new URL(pathWithQuery, 'https://snapshot.local')
  const pathname = parsed.pathname.replace(/\/+$/, '')

  if (pathname.startsWith('/api/globals/')) {
    const slug = decodeURIComponent(pathname.slice('/api/globals/'.length))
    const globalDoc = snapshot.globals[slug] ?? null
    return {
      ok: Boolean(globalDoc),
      data: globalDoc,
      cmsUnavailable: false,
    }
  }

  if (pathname.startsWith('/api/')) {
    const collectionSlug = decodeURIComponent(pathname.slice('/api/'.length))
    const rawDocs = snapshot.collections[collectionSlug]
    if (!Array.isArray(rawDocs)) {
      return { ok: false, data: null, cmsUnavailable: false }
    }

    const slugEq = parsed.searchParams.get('where[slug][equals]')
    const categoryEq = parsed.searchParams.get('where[category][equals]')
    const filenameEq = parsed.searchParams.get('where[filename][equals]')
    const activeEq = parsed.searchParams.get('where[isActive][equals]')
    const statusEq = parsed.searchParams.get('where[_status][equals]')
    const limitRaw = Number(parsed.searchParams.get('limit') || rawDocs.length)
    const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? limitRaw : rawDocs.length

    const filtered = rawDocs
      .filter((doc) => {
        if (slugEq !== null && String(doc.slug || '') !== slugEq) return false
        if (categoryEq !== null && String(doc.category || '') !== categoryEq) return false
        if (filenameEq !== null && String(doc.filename || '') !== filenameEq) return false
        if (activeEq === 'true' && doc.isActive === false) return false
        if (statusEq !== null && doc._status !== undefined && doc._status !== statusEq) return false
        return true
      })
      .slice(0, limit)

    return {
      ok: true,
      data: {
        docs: filtered,
        totalDocs: filtered.length,
      },
      cmsUnavailable: false,
    }
  }

  return { ok: false, data: null, cmsUnavailable: false }
}
