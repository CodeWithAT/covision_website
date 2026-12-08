import type { Metadata } from 'next'
import config from '@payload-config'
import { NotFoundPage, generatePageMetadata } from '@payloadcms/next/views'
import { importMap } from '../importMap.js'
import {
  normalizeSearchParams,
  normalizeSegmentsParams,
  type OptionalSearchParams,
  type OptionalSegmentsParams,
} from '@/lib/payload-route-args'

type Args = {
  params?: OptionalSegmentsParams
  searchParams?: OptionalSearchParams
}

export const generateMetadata = async (args: Args = {}): Promise<Metadata> =>
  generatePageMetadata({
    config,
    params: normalizeSegmentsParams(args.params, ['not-found']),
    searchParams: normalizeSearchParams(args.searchParams),
  })

const NotFound = async (args: Args = {}) => (
  <NotFoundPage
    config={config}
    params={normalizeSegmentsParams(args.params, ['not-found'])}
    searchParams={normalizeSearchParams(args.searchParams)}
    importMap={importMap}
  />
)

export default NotFound
