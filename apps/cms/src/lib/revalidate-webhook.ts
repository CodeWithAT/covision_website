import crypto from 'node:crypto'
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
} from 'payload'

export async function dispatchRevalidateWebhook(payload: {
  event: 'publish' | 'unpublish' | 'delete' | 'global_update'
  collection: string
  slug?: string | null
}): Promise<void> {
  const revalidateUrl = process.env.WEB_REVALIDATE_URL
  const webhookSecret = process.env.CMS_WEBHOOK_SECRET
  if (!revalidateUrl || !webhookSecret) {
    return
  }

  const timestamp = Math.floor(Date.now() / 1000).toString()
  const rawBody = JSON.stringify({
    event: payload.event,
    collection: payload.collection,
    slug: payload.slug ?? undefined,
  })
  const signature = crypto
    .createHmac('sha256', webhookSecret)
    .update(`${timestamp}.${rawBody}`)
    .digest('hex')

  try {
    await fetch(revalidateUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-covision-timestamp': timestamp,
        'x-covision-signature': signature,
      },
      body: rawBody,
    })
  } catch (error) {
    console.warn('[CMS Webhook] Revalidation notification skipped:', error)
  }
}

export function createCollectionRevalidateHooks(
  collectionSlug: string,
  options?: { versioned?: boolean },
): {
  afterChange: CollectionAfterChangeHook[]
  afterDelete: CollectionAfterDeleteHook[]
} {
  const versioned = options?.versioned ?? true

  const afterChange: CollectionAfterChangeHook = async ({ doc, previousDoc }) => {
    const record = doc as { _status?: string; slug?: string } | undefined
    const prevRecord = previousDoc as { _status?: string; slug?: string } | undefined

    if (versioned) {
      if (record?._status === 'published') {
        await dispatchRevalidateWebhook({
          event: 'publish',
          collection: collectionSlug,
          slug: record.slug ?? null,
        })
      } else if (prevRecord?._status === 'published') {
        await dispatchRevalidateWebhook({
          event: 'unpublish',
          collection: collectionSlug,
          slug: prevRecord.slug ?? record?.slug ?? null,
        })
      }
      return doc
    }

    await dispatchRevalidateWebhook({
      event: 'publish',
      collection: collectionSlug,
      slug: record?.slug ?? null,
    })
    return doc
  }

  const afterDelete: CollectionAfterDeleteHook = async ({ doc }) => {
    const record = doc as { slug?: string } | undefined
    await dispatchRevalidateWebhook({
      event: 'delete',
      collection: collectionSlug,
      slug: record?.slug ?? null,
    })
    return doc
  }

  return {
    afterChange: [afterChange],
    afterDelete: [afterDelete],
  }
}

export function createGlobalRevalidateHook(globalSlug: string): GlobalAfterChangeHook {
  return async ({ doc }) => {
    await dispatchRevalidateWebhook({
      event: 'global_update',
      collection: globalSlug,
      slug: globalSlug,
    })
    return doc
  }
}
