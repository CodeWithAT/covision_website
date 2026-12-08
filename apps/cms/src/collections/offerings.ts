import type { CollectionConfig } from 'payload'
import { PAGE_BUILDER_BLOCKS } from '../blocks'
import {
  externalIdField,
  keyValueMetricsField,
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

export const Services: CollectionConfig = {
  slug: 'services',
  labels: { singular: 'Service', plural: 'Services' },
  admin: {
    group: 'Offerings',
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', '_status', 'updatedAt'],
  },
  access: {
    read: isPublishedOrAuthenticated,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  versions: { drafts: true, maxPerDoc: 20 },
  hooks: createCollectionRevalidateHooks('services'),
  fields: [
    externalIdField(),
    { name: 'title', type: 'text', required: true, maxLength: 160 },
    slugField({ sourceField: 'title' }),
    { name: 'serviceNumber', type: 'text', maxLength: 16, admin: { position: 'sidebar' } },
    { name: 'sortOrder', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
    { name: 'tagline', type: 'text', maxLength: 200 },
    { name: 'summary', type: 'textarea', required: true, maxLength: 600 },
    { name: 'sla', type: 'text', maxLength: 160 },
    { name: 'heroImage', type: 'upload', relationTo: 'media' },
    { name: 'technologies', type: 'relationship', relationTo: 'technologies', hasMany: true },
    { name: 'relatedCaseStudies', type: 'relationship', relationTo: 'case-studies', hasMany: true },
    keyValueMetricsField('metrics'),
    {
      name: 'deliverables',
      type: 'array',
      fields: [
        { name: 'label', type: 'text', required: true, maxLength: 180 },
        { name: 'detail', type: 'textarea', maxLength: 500 },
      ],
    },
    { name: 'detailedModalBody', type: 'richText' },
    { name: 'sections', type: 'blocks', blocks: PAGE_BUILDER_BLOCKS },
    visibilityStateField('active'),
    sourceComponentField(),
    verificationStatusField('VERIFIED'),
    verificationNotesField(),
    seoFields(),
  ],
}

export const Solutions: CollectionConfig = {
  slug: 'solutions',
  labels: { singular: 'Solution', plural: 'Solutions' },
  admin: {
    group: 'Offerings',
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', '_status', 'updatedAt'],
  },
  access: {
    read: isPublishedOrAuthenticated,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  versions: { drafts: true, maxPerDoc: 20 },
  hooks: createCollectionRevalidateHooks('solutions'),
  fields: [
    externalIdField(),
    { name: 'title', type: 'text', required: true, maxLength: 160 },
    slugField({ sourceField: 'title' }),
    { name: 'badge', type: 'text', maxLength: 80 },
    { name: 'sortOrder', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
    { name: 'tagline', type: 'text', maxLength: 200 },
    { name: 'summary', type: 'textarea', required: true, maxLength: 600 },
    { name: 'heroImage', type: 'upload', relationTo: 'media' },
    { name: 'industries', type: 'relationship', relationTo: 'industries', hasMany: true },
    { name: 'services', type: 'relationship', relationTo: 'services', hasMany: true },
    { name: 'technologies', type: 'relationship', relationTo: 'technologies', hasMany: true },
    keyValueMetricsField('metrics'),
    { name: 'sections', type: 'blocks', blocks: PAGE_BUILDER_BLOCKS },
    visibilityStateField('active'),
    sourceComponentField(),
    verificationStatusField('NEEDS_OWNER_CONFIRMATION'),
    verificationNotesField(),
    seoFields(),
  ],
}

export const SaaSProducts: CollectionConfig = {
  slug: 'saas-products',
  labels: { singular: 'SaaS Product', plural: 'SaaS Products' },
  admin: {
    group: 'Offerings',
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'verificationStatus', '_status'],
  },
  access: {
    read: isPublishedOrAuthenticated,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  versions: { drafts: true, maxPerDoc: 20 },
  hooks: createCollectionRevalidateHooks('saas-products'),
  fields: [
    externalIdField(),
    { name: 'name', type: 'text', required: true, maxLength: 160 },
    slugField({ sourceField: 'name' }),
    { name: 'badge', type: 'text', maxLength: 100 },
    { name: 'sortOrder', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
    { name: 'tagline', type: 'text', required: true, maxLength: 200 },
    { name: 'summary', type: 'textarea', required: true, maxLength: 600 },
    { name: 'logo', type: 'upload', relationTo: 'media' },
    { name: 'heroImage', type: 'upload', relationTo: 'media' },
    { name: 'productUrl', type: 'text', validate: validateSafeUrl },
    { name: 'legacyUnverifiedUrl', type: 'text', maxLength: 260, admin: { position: 'sidebar' } },
    { name: 'legacyDemoUrl', type: 'text', maxLength: 260, admin: { position: 'sidebar' } },
    { name: 'legacyDocsUrl', type: 'text', maxLength: 260, admin: { position: 'sidebar' } },
    verificationStatusField('NEEDS_OWNER_CONFIRMATION'),
    verificationNotesField(),
    { name: 'technologies', type: 'relationship', relationTo: 'technologies', hasMany: true },
    keyValueMetricsField('metrics'),
    {
      name: 'capabilities',
      type: 'array',
      fields: [
        { name: 'title', type: 'text', required: true, maxLength: 140 },
        { name: 'description', type: 'textarea', maxLength: 500 },
      ],
    },
    { name: 'architectureSummary', type: 'richText' },
    seoFields(),
  ],
}

export const Industries: CollectionConfig = {
  slug: 'industries',
  labels: { singular: 'Industry', plural: 'Industries' },
  admin: {
    group: 'Offerings',
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', '_status', 'updatedAt'],
  },
  access: {
    read: isPublishedOrAuthenticated,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  versions: { drafts: true, maxPerDoc: 20 },
  hooks: createCollectionRevalidateHooks('industries'),
  fields: [
    externalIdField(),
    { name: 'title', type: 'text', required: true, maxLength: 160 },
    slugField({ sourceField: 'title' }),
    { name: 'subtitle', type: 'text', maxLength: 200 },
    { name: 'sortOrder', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
    { name: 'overview', type: 'textarea', required: true, maxLength: 600 },
    { name: 'heroImage', type: 'upload', relationTo: 'media' },
    { name: 'solutions', type: 'relationship', relationTo: 'solutions', hasMany: true },
    {
      name: 'specs',
      type: 'array',
      fields: [{ name: 'label', type: 'text', required: true, maxLength: 140 }],
    },
    keyValueMetricsField('metrics'),
    { name: 'body', type: 'richText' },
    visibilityStateField('active'),
    sourceComponentField(),
    verificationStatusField('NEEDS_OWNER_CONFIRMATION'),
    verificationNotesField(),
    seoFields(),
  ],
}

export const CaseStudies: CollectionConfig = {
  slug: 'case-studies',
  labels: { singular: 'Case Study', plural: 'Case Studies' },
  admin: {
    group: 'Offerings',
    useAsTitle: 'title',
    defaultColumns: ['title', 'client', 'verificationStatus', '_status'],
  },
  access: {
    read: isPublishedOrAuthenticated,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  versions: { drafts: true, maxPerDoc: 20 },
  hooks: createCollectionRevalidateHooks('case-studies'),
  fields: [
    externalIdField(),
    { name: 'title', type: 'text', required: true, maxLength: 180 },
    slugField({ sourceField: 'title' }),
    { name: 'sortOrder', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
    { name: 'legacyCategory', type: 'text', maxLength: 120 },
    { name: 'metricValue', type: 'text', maxLength: 80 },
    { name: 'metricLabel', type: 'text', maxLength: 120 },
    { name: 'summary', type: 'textarea', required: true, maxLength: 600 },
    { name: 'client', type: 'relationship', relationTo: 'clients' },
    { name: 'industry', type: 'relationship', relationTo: 'industries' },
    { name: 'services', type: 'relationship', relationTo: 'services', hasMany: true },
    { name: 'technologies', type: 'relationship', relationTo: 'technologies', hasMany: true },
    { name: 'outcomes', type: 'relationship', relationTo: 'statistics', hasMany: true },
    { name: 'coverImage', type: 'upload', relationTo: 'media' },
    { name: 'challenge', type: 'richText' },
    { name: 'architecture', type: 'richText' },
    verificationStatusField('NEEDS_OWNER_CONFIRMATION'),
    verificationNotesField(),
    seoFields(),
  ],
}
