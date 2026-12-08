import type { CollectionConfig } from 'payload'
import { PAGE_BUILDER_BLOCKS } from '../blocks'
import {
  externalIdField,
  sourceComponentField,
  verificationNotesField,
  visibilityStateField,
} from '../fields/migration'
import { validateSafeUrl } from '../fields/safeUrl'
import { seoFields } from '../fields/seo'
import { slugField } from '../fields/slug'
import { verificationStatusField } from '../fields/verification'
import { isAdminOrEditor, isPublishedOrAuthenticated } from '../lib/access'
import { createCollectionRevalidateHooks } from '../lib/revalidate-webhook'

export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Page', plural: 'Pages' },
  admin: {
    group: 'Editorial',
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'pageType', '_status', 'updatedAt'],
  },
  access: {
    read: isPublishedOrAuthenticated,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  versions: {
    drafts: true,
    maxPerDoc: 25,
  },
  hooks: createCollectionRevalidateHooks('pages'),
  fields: [
    externalIdField(),
    { name: 'title', type: 'text', required: true, maxLength: 160 },
    slugField({ sourceField: 'title' }),
    {
      name: 'pageType',
      type: 'select',
      defaultValue: 'standard',
      options: [
        { label: 'Standard Corporate Page', value: 'standard' },
        { label: 'Legal Policy Page', value: 'legal' },
        { label: 'Archived / Replaced View', value: 'archive' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'summary', type: 'textarea', maxLength: 600 },
    {
      name: 'sections',
      type: 'blocks',
      blocks: PAGE_BUILDER_BLOCKS,
    },
    visibilityStateField('active'),
    sourceComponentField(),
    verificationStatusField('VERIFIED'),
    verificationNotesField(),
    seoFields(),
  ],
}

export const BlogPosts: CollectionConfig = {
  slug: 'blog-posts',
  labels: { singular: 'Blog Post', plural: 'Blog Posts' },
  admin: {
    group: 'Editorial',
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'author', '_status', 'publishedAt'],
  },
  access: {
    read: isPublishedOrAuthenticated,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  versions: {
    drafts: true,
    maxPerDoc: 25,
  },
  hooks: createCollectionRevalidateHooks('blog-posts'),
  fields: [
    externalIdField(),
    { name: 'title', type: 'text', required: true, maxLength: 180 },
    slugField({ sourceField: 'title' }),
    { name: 'excerpt', type: 'textarea', required: true, maxLength: 360 },
    { name: 'coverImage', type: 'upload', relationTo: 'media' },
    { name: 'author', type: 'relationship', relationTo: 'authors', required: true },
    { name: 'categories', type: 'relationship', relationTo: 'categories', hasMany: true },
    { name: 'tags', type: 'relationship', relationTo: 'tags', hasMany: true },
    { name: 'publishedAt', type: 'date', admin: { position: 'sidebar' } },
    { name: 'readingMinutes', type: 'number', min: 1, max: 120, admin: { position: 'sidebar' } },
    { name: 'content', type: 'richText', required: true },
    seoFields(),
  ],
}

export const VideoPosts: CollectionConfig = {
  slug: 'video-posts',
  labels: { singular: 'Video Post', plural: 'Video Posts' },
  admin: {
    group: 'Editorial',
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', '_status', 'publishedAt'],
  },
  access: {
    read: isPublishedOrAuthenticated,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  versions: {
    drafts: true,
    maxPerDoc: 20,
  },
  hooks: createCollectionRevalidateHooks('video-posts'),
  fields: [
    externalIdField(),
    { name: 'title', type: 'text', required: true, maxLength: 180 },
    slugField({ sourceField: 'title' }),
    { name: 'summary', type: 'textarea', required: true, maxLength: 360 },
    { name: 'videoUrl', type: 'text', required: true, validate: validateSafeUrl },
    { name: 'durationSeconds', type: 'number', min: 1 },
    { name: 'thumbnail', type: 'upload', relationTo: 'media' },
    { name: 'author', type: 'relationship', relationTo: 'authors' },
    { name: 'categories', type: 'relationship', relationTo: 'categories', hasMany: true },
    { name: 'tags', type: 'relationship', relationTo: 'tags', hasMany: true },
    { name: 'transcript', type: 'richText' },
    { name: 'publishedAt', type: 'date', admin: { position: 'sidebar' } },
    seoFields(),
  ],
}

export const Resources: CollectionConfig = {
  slug: 'resources',
  labels: { singular: 'Resource', plural: 'Resources' },
  admin: {
    group: 'Editorial',
    useAsTitle: 'title',
    defaultColumns: ['title', 'resourceType', '_status', 'updatedAt'],
  },
  access: {
    read: isPublishedOrAuthenticated,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  versions: {
    drafts: true,
    maxPerDoc: 20,
  },
  hooks: createCollectionRevalidateHooks('resources'),
  fields: [
    externalIdField(),
    { name: 'title', type: 'text', required: true, maxLength: 180 },
    slugField({ sourceField: 'title' }),
    {
      name: 'resourceType',
      type: 'select',
      required: true,
      defaultValue: 'guide',
      options: [
        { label: 'Whitepaper', value: 'whitepaper' },
        { label: 'Engineering Guide', value: 'guide' },
        { label: 'Checklist', value: 'checklist' },
        { label: 'Datasheet', value: 'datasheet' },
      ],
    },
    { name: 'summary', type: 'textarea', required: true, maxLength: 360 },
    { name: 'coverImage', type: 'upload', relationTo: 'media' },
    { name: 'attachment', type: 'upload', relationTo: 'media' },
    { name: 'categories', type: 'relationship', relationTo: 'categories', hasMany: true },
    { name: 'body', type: 'richText' },
    seoFields(),
  ],
}
