import { buildCanonicalUrl } from './seo'

export const DEFAULT_INDEX_PAGE_SIZE = 9

export function parsePageSearchParam(raw: unknown): number {
  const n = typeof raw === 'number' ? raw : Number(String(raw ?? '1'))
  if (!Number.isFinite(n) || n < 1) return 1
  return Math.floor(n)
}

/** Keeps `/blog`, `/videos`, `/resources` at HTTP 200 without redirecting to `?page=1`. */
export function validateOptionalPageSearch(search: Record<string, unknown>): { page?: number } {
  if (search.page === undefined || search.page === null || search.page === '') {
    return {}
  }
  const n = parsePageSearchParam(search.page)
  return n > 1 ? { page: n } : {}
}

export function paginateItems<T>(
  items: readonly T[],
  requestedPage: number,
  pageSize = DEFAULT_INDEX_PAGE_SIZE,
) {
  const totalItems = items.length
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const outOfRange = totalItems > 0 ? requestedPage > totalPages : requestedPage > 1
  const currentPage = outOfRange ? totalPages : requestedPage
  const start = (currentPage - 1) * pageSize
  const pagedItems = items.slice(start, start + pageSize)

  return {
    items: pagedItems,
    currentPage,
    requestedPage,
    totalPages,
    totalItems,
    pageSize,
    outOfRange,
  }
}

export function buildPaginatedSeoPaths(options: {
  basePath: string
  currentPage: number
  totalPages: number
  canonicalBaseUrl?: string | null
}) {
  const cleanBase = options.basePath.replace(/\/+$/, '') || '/'
  const pathFor = (page: number) => (page <= 1 ? cleanBase : `${cleanBase}?page=${page}`)

  const pathname = pathFor(options.currentPage)
  const prevUrl =
    options.currentPage > 1
      ? buildCanonicalUrl(pathFor(options.currentPage - 1), options.canonicalBaseUrl)
      : null
  const nextUrl =
    options.currentPage < options.totalPages
      ? buildCanonicalUrl(pathFor(options.currentPage + 1), options.canonicalBaseUrl)
      : null

  return { pathname, prevUrl, nextUrl }
}
