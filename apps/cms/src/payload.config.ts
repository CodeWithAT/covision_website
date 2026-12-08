import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { CMS_COLLECTIONS } from './collections'
import { CMS_GLOBALS } from './globals'
import { getMediaStorageAdapter, resolveMediaStorageConfig } from './lib/storage/adapter'
import { migrations } from './migrations'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const mediaStorage = resolveMediaStorageConfig()

export default buildConfig({
  admin: {
    user: Users.slug,
    avatar: 'default',
    importMap: {
      baseDir: path.resolve(dirname),
    },
    livePreview: {
      collections: [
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
      ],
      url: ({ data, collectionConfig }) => {
        const webOrigin = process.env.PUBLIC_WEB_URL || 'http://localhost:8080'
        const collection = collectionConfig?.slug || 'articles'
        const slug = typeof data?.slug === 'string' && data.slug ? data.slug : 'preview-pending'
        return `${webOrigin}/preview/launch?collection=${encodeURIComponent(collection)}&slug=${encodeURIComponent(slug)}`
      },
      breakpoints: [
        { label: 'Mobile', name: 'mobile', width: 390, height: 844 },
        { label: 'Desktop', name: 'desktop', width: 1280, height: 800 },
      ],
    },
  },
  collections: CMS_COLLECTIONS,
  globals: CMS_GLOBALS,
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || 'poc-dev-fallback-secret-must-be-replaced',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  cors: [
    process.env.PUBLIC_WEB_URL || 'http://localhost:8080',
    'http://localhost:3000',
    'http://localhost:8081',
    'http://localhost:3001',
  ],
  csrf: [
    process.env.PUBLIC_CMS_URL || 'http://localhost:8081',
    'http://localhost:3001',
  ],
  db: postgresAdapter({
    pool: {
      connectionString: process.env.CMS_DATABASE_URL || '',
    },
    prodMigrations: migrations,
    push: process.env.PAYLOAD_DB_PUSH === 'true',
  }),
  plugins: [
    s3Storage({
      collections: {
        media: true,
      },
      bucket: mediaStorage.bucket,
      config: {
        forcePathStyle: mediaStorage.forcePathStyle,
        endpoint: mediaStorage.endpoint,
        region: mediaStorage.region,
        credentials: {
          accessKeyId: mediaStorage.accessKeyId,
          secretAccessKey: mediaStorage.secretAccessKey,
        },
      },
    }),
  ],
  sharp,
  onInit: async (payload) => {
    await getMediaStorageAdapter().ensureBucketReady()
    const adminEmail = process.env.CMS_ADMIN_EMAIL
    const adminPassword = process.env.CMS_ADMIN_PASSWORD
    if (adminEmail && adminPassword) {
      const existingUsers = await payload.find({
        collection: 'users',
        where: { email: { equals: adminEmail } },
        limit: 1,
      })
      if (existingUsers.totalDocs === 0) {
        await payload.create({
          collection: 'users',
          data: {
            email: adminEmail,
            password: adminPassword,
            name: 'CoVision POC Admin',
            role: 'admin',
          },
        })
      }
    }

    const serviceEmail = process.env.CMS_SERVICE_EMAIL
    const servicePassword = process.env.CMS_SERVICE_PASSWORD
    if (serviceEmail && servicePassword) {
      const existingService = await payload.find({
        collection: 'users',
        where: { email: { equals: serviceEmail } },
        limit: 1,
      })
      if (existingService.totalDocs === 0) {
        await payload.create({
          collection: 'users',
          data: {
            email: serviceEmail,
            password: servicePassword,
            name: 'TanStack SSR Reader Service',
            role: 'service',
          },
        })
      }
    }

    // Seed initial POC articles idempotently only if empty
    const existingArticles = await payload.find({
      collection: 'articles',
      limit: 1,
      draft: true,
    })

    if (existingArticles.totalDocs === 0) {
      await payload.create({
        collection: 'articles',
        data: {
          title: 'Engineering Living Technology with TanStack Start & Decoupled CMS Architecture',
          slug: 'living-technology-tanstack-start-poc',
          excerpt:
            'Architectural proof of concept demonstrating real SSR HTML rendering, strict Postgres data isolation, and S3-compatible media delivery for CoVision Infotech.',
          authorName: 'CoVision Editorial Team',
          publishedAt: '2026-12-02T00:00:00.000Z',
          _status: 'published',
          content: {
            root: {
              type: 'root',
              format: '',
              indent: 0,
              version: 1,
              direction: 'ltr',
              children: [
                {
                  type: 'paragraph',
                  format: '',
                  indent: 0,
                  version: 1,
                  direction: 'ltr',
                  children: [
                    {
                      type: 'text',
                      text: 'This article is served directly from PostgreSQL via Payload CMS 3 and server-side rendered into complete HTML by TanStack Start running in an independent Node.js 24 container.',
                      version: 1,
                    },
                  ],
                },
              ],
            },
          },
          seo: {
            metaTitle: 'Living Technology with TanStack Start & Payload CMS 3 | CoVision Infotech',
            metaDescription:
              'Phase 2 Proof of Concept verifying SSR HTML generation, Postgres persistence, MinIO S3 storage, and secure draft preview.',
            canonicalPath: '/blog/living-technology-tanstack-start-poc',
          },
        },
      })

      await payload.create({
        collection: 'articles',
        data: {
          title: 'UNPUBLISHED INTERNAL DRAFT — Zero-Trust Enterprise AI Blueprint',
          slug: 'internal-zero-trust-draft',
          excerpt: 'Draft security blueprint restricted strictly to authorized preview sessions.',
          authorName: 'CoVision Editorial Team',
          _status: 'draft',
          content: {
            root: {
              type: 'root',
              format: '',
              indent: 0,
              version: 1,
              direction: 'ltr',
              children: [
                {
                  type: 'paragraph',
                  format: '',
                  indent: 0,
                  version: 1,
                  direction: 'ltr',
                  children: [
                    {
                      type: 'text',
                      text: 'Confidential draft body that must NEVER appear on public routes without preview authorization.',
                      version: 1,
                    },
                  ],
                },
              ],
            },
          },
          seo: {
            metaTitle: 'Draft: Zero-Trust Enterprise AI Blueprint',
            metaDescription: 'Draft article for authenticated preview validation only.',
            canonicalPath: '/blog/internal-zero-trust-draft',
          },
        },
      })
    }
  },
})
