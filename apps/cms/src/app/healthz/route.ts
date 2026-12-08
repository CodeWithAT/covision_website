import config from '@payload-config'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import { getMediaStorageAdapter } from '../../lib/storage/adapter'

export const dynamic = 'force-dynamic'

export async function GET() {
  let dbOk = false
  let dbError: string | undefined

  try {
    const payload = await getPayload({ config })
    const adapter = payload.db as {
      pool?: { query: (sqlText: string) => Promise<unknown> }
    }
    if (adapter?.pool?.query) {
      await adapter.pool.query('SELECT 1')
    } else {
      await payload.find({ collection: 'users', limit: 1 })
    }
    dbOk = true
  } catch (error) {
    dbError = error instanceof Error ? error.message : String(error)
    dbOk = false
  }

  const storage = await getMediaStorageAdapter().checkHealth()
  const healthy = dbOk && storage.ok

  return NextResponse.json(
    {
      service: 'covision-cms-poc',
      status: healthy ? 'ok' : 'degraded',
      nodeVersion: process.version,
      standalone: true,
      database: {
        ok: dbOk,
        ...(dbError ? { error: dbError } : {}),
      },
      storage,
    },
    {
      status: healthy ? 200 : 503,
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  )
}
