import type { Metadata } from 'next'
import config from '@payload-config'
import { RootPage, generatePageMetadata } from '@payloadcms/next/views'
import { importMap } from '../importMap.js'
import {
  normalizeSearchParams,
  normalizeSegmentsParams,
  type OptionalSearchParams,
  type OptionalSegmentsParams,
} from '@/lib/payload-route-args'

export const dynamic = 'force-dynamic'

type Args = {
  params: OptionalSegmentsParams
  searchParams: OptionalSearchParams
}

export const generateMetadata = async ({ params, searchParams }: Args): Promise<Metadata> =>
  generatePageMetadata({
    config,
    params: normalizeSegmentsParams(params),
    searchParams: normalizeSearchParams(searchParams),
  })

const Page = async ({ params, searchParams }: Args) => (
  <RootPage
    config={config}
    params={normalizeSegmentsParams(params)}
    searchParams={normalizeSearchParams(searchParams)}
    importMap={importMap}
  />
)

export default Page
