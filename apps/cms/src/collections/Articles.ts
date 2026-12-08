import crypto from 'node:crypto'
import type { CollectionConfig, CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'
import { isAdminOrEditor } from '../lib/access'

async function dispatchRevalidationWebhook(payload: {
  event: 'publish' | 'unpublish' | 'delete'
  collection: string
  slug?: string
}) {
  const targetUrl = process.env.WEB_REVALIDATE_URL
  const webhookSecret = process.env.CMS_WEBHOOK_SECRET
  if (!targetUrl || !webhookSecret) return

  const timestamp = Math.floor(Date.now() / 1000).toString()
  const body = JSON.stringify(payload)
  const signature = crypto
    .createHmac('sha256', webhookSecret)
    .update(`${timestamp}.${body}`)
    .digest('hex')

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 3500)
    await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-covision-timestamp': timestamp,
        'x-covision-signature': signature,
      },
      body,
      signal: controller.signal,
    })
    clearTimeout(timer)
  } catch (err) {
    console.warn('[CMS Webhook] Revalidation request failed cleanly without blocking save:', err)
  }
}

const afterChangeArticle: CollectionAfterChangeHook = async ({ doc, previousDoc }) => {
  const isPublishedNow = doc?._status === 'published'
  const wasPublishedBefore = previousDoc?._status === 'published'

  if (isPublishedNow) {
    await dispatchRevalidationWebhook({
      event: 'publish',
      collection: 'articles',
      slug: doc.slug,
    })
  } else if (wasPublishedBefore && !isPublishedNow) {
    await dispatchRevalidationWebhook({
      event: 'unpublish',
      collection: 'articles',
      slug: doc.slug || previousDoc?.slug,
    })
  }

  return doc
}

const afterDeleteArticle: CollectionAfterDeleteHook = async ({ doc }) => {
  if (doc?._status === 'published' || doc?.slug) {
    await dispatchRevalidationWebhook({
      event: 'delete',
      collection: 'articles',
      slug: doc.slug,
    })
  }
  return doc
}

export const Articles: CollectionConfig = {
  slug: 'articles',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', '_status', 'updatedAt'],
  },
  versions: {
    drafts: {
      autosave: false,
    },
    maxPerDoc: 20,
  },
  access: {
    read: ({ req: { user } }) => {
      if (user) return true
      return {
        _status: {
          equals: 'published',
        },
      }
    },
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  hooks: {
    afterChange: [afterChangeArticle],
    afterDelete: [afterDeleteArticle],
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'excerpt',
      type: 'textarea',
      required: true,
    },
    {
      name: 'content',
      type: 'richText',
      required: true,
    },
    {
      name: 'coverImage',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'authorName',
      type: 'text',
      required: true,
      defaultValue: 'CoVision Editorial Team',
    },
    {
      name: 'publishedAt',
      type: 'date',
    },
    {
      name: 'seo',
      type: 'group',
      fields: [
        {
          name: 'metaTitle',
          type: 'text',
          required: true,
        },
        {
          name: 'metaDescription',
          type: 'textarea',
          required: true,
        },
        {
          name: 'canonicalPath',
          type: 'text',
        },
      ],
    },
  ],
}
