/** Optional catch-all route params provided by Next.js App Router. */
export type OptionalSegmentsParams = Promise<{
  segments?: string[]
}>

/** Query parameters provided by Next.js App Router (values may be undefined). */
export type OptionalSearchParams = Promise<{
  [key: string]: string | string[] | undefined
}>

/** Normalizes Next.js optional catch-all route params to Payload's strict `segments: string[]` contract. */
export async function normalizeSegmentsParams(
  params?: OptionalSegmentsParams,
  fallback: string[] = [],
): Promise<{ segments: string[] }> {
  if (!params) {
    return { segments: fallback }
  }
  const resolved = await params
  return {
    segments: resolved.segments ?? fallback,
  }
}

/** Filters undefined query parameter entries to match Payload's strict `searchParams` contract. */
export async function normalizeSearchParams(
  searchParams?: OptionalSearchParams,
): Promise<{ [key: string]: string | string[] }> {
  if (!searchParams) {
    return {}
  }
  const resolved = await searchParams
  const normalized: { [key: string]: string | string[] } = {}
  for (const [key, value] of Object.entries(resolved)) {
    if (value !== undefined) {
      normalized[key] = value
    }
  }
  return normalized
}
