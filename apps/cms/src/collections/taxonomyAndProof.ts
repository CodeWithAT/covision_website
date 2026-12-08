import type { CollectionConfig } from 'payload'
import { externalIdField, verificationNotesField } from '../fields/migration'
import { validateSafeUrl } from '../fields/safeUrl'
import { slugField } from '../fields/slug'
import { verificationStatusField } from '../fields/verification'
import { isAdminOrEditor, isPublishedOrAuthenticated } from '../lib/access'
import { createCollectionRevalidateHooks } from '../lib/revalidate-webhook'

export const Authors: CollectionConfig = {
  slug: 'authors',
  labels: { singular: 'Author', plural: 'Authors' },
  admin: {
    group: 'Taxonomy & Proof',
    useAsTitle: 'fullName',
    defaultColumns: ['fullName', 'roleTitle', 'verificationStatus'],
  },
  access: {
    read: () => true,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  hooks: createCollectionRevalidateHooks('authors', { versioned: false }),
  fields: [
    externalIdField(),
    { name: 'fullName', type: 'text', required: true, maxLength: 140 },
    slugField({ sourceField: 'fullName' }),
    { name: 'roleTitle', type: 'text', required: true, maxLength: 140 },
    { name: 'bio', type: 'richText' },
    { name: 'avatar', type: 'upload', relationTo: 'media' },
    { name: 'profileUrl', type: 'text', validate: validateSafeUrl },
    verificationStatusField('NEEDS_OWNER_CONFIRMATION'),
    verificationNotesField(),
  ],
}

export const Categories: CollectionConfig = {
  slug: 'categories',
  labels: { singular: 'Category', plural: 'Categories' },
  admin: {
    group: 'Taxonomy & Proof',
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug'],
  },
  access: {
    read: () => true,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  hooks: createCollectionRevalidateHooks('categories', { versioned: false }),
  fields: [
    externalIdField(),
    { name: 'name', type: 'text', required: true, maxLength: 100 },
    slugField({ sourceField: 'name' }),
    { name: 'description', type: 'textarea', maxLength: 280 },
    { name: 'parentCategory', type: 'relationship', relationTo: 'categories' },
  ],
}

export const Tags: CollectionConfig = {
  slug: 'tags',
  labels: { singular: 'Tag', plural: 'Tags' },
  admin: {
    group: 'Taxonomy & Proof',
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug'],
  },
  access: {
    read: () => true,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  hooks: createCollectionRevalidateHooks('tags', { versioned: false }),
  fields: [
    externalIdField(),
    { name: 'name', type: 'text', required: true, maxLength: 80 },
    slugField({ sourceField: 'name' }),
  ],
}

export const Technologies: CollectionConfig = {
  slug: 'technologies',
  labels: { singular: 'Technology', plural: 'Technologies' },
  admin: {
    group: 'Taxonomy & Proof',
    useAsTitle: 'name',
    defaultColumns: ['name', 'category', 'slug'],
  },
  access: {
    read: () => true,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  hooks: createCollectionRevalidateHooks('technologies', { versioned: false }),
  fields: [
    externalIdField(),
    { name: 'name', type: 'text', required: true, maxLength: 100 },
    slugField({ sourceField: 'name' }),
    {
      name: 'category',
      type: 'select',
      required: true,
      defaultValue: 'backend',
      options: [
        { label: 'Frontend', value: 'frontend' },
        { label: 'Backend', value: 'backend' },
        { label: 'Cloud & Infrastructure', value: 'cloud' },
        { label: 'Data & AI', value: 'ai_data' },
        { label: 'Database', value: 'database' },
        { label: 'DevOps & Security', value: 'devops' },
      ],
    },
    { name: 'icon', type: 'upload', relationTo: 'media' },
    { name: 'summary', type: 'textarea', maxLength: 260 },
  ],
}

export const Clients: CollectionConfig = {
  slug: 'clients',
  labels: { singular: 'Client', plural: 'Clients' },
  admin: {
    group: 'Taxonomy & Proof',
    useAsTitle: 'name',
    defaultColumns: ['name', 'entityKind', 'verificationStatus', '_status', 'featuredOnHomepage'],
  },
  access: {
    read: isPublishedOrAuthenticated,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  versions: { drafts: true, maxPerDoc: 15 },
  hooks: createCollectionRevalidateHooks('clients'),
  fields: [
    externalIdField(),
    { name: 'name', type: 'text', required: true, maxLength: 140 },
    slugField({ sourceField: 'name' }),
    {
      name: 'entityKind',
      type: 'select',
      defaultValue: 'enterprise_brand',
      options: [
        { label: 'Enterprise Brand', value: 'enterprise_brand' },
        { label: 'Product / Ecosystem Entry', value: 'product_ecosystem' },
        { label: 'Industry Vertical Placeholder', value: 'industry_vertical_placeholder' },
      ],
    },
    { name: 'sector', type: 'text', maxLength: 140 },
    { name: 'scale', type: 'text', maxLength: 140 },
    { name: 'impact', type: 'textarea', maxLength: 320 },
    { name: 'sortOrder', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
    { name: 'logo', type: 'upload', relationTo: 'media' },
    { name: 'websiteUrl', type: 'text', validate: validateSafeUrl },
    { name: 'industry', type: 'relationship', relationTo: 'industries' },
    { name: 'featuredOnHomepage', type: 'checkbox', defaultValue: false },
    verificationStatusField('NEEDS_OWNER_CONFIRMATION'),
    verificationNotesField(),
  ],
}

export const Testimonials: CollectionConfig = {
  slug: 'testimonials',
  labels: { singular: 'Testimonial', plural: 'Testimonials' },
  admin: {
    group: 'Taxonomy & Proof',
    useAsTitle: 'authorName',
    defaultColumns: ['authorName', 'companyName', 'verificationStatus', '_status', 'featured'],
  },
  access: {
    read: isPublishedOrAuthenticated,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  versions: { drafts: true, maxPerDoc: 15 },
  hooks: createCollectionRevalidateHooks('testimonials'),
  fields: [
    externalIdField(),
    { name: 'quote', type: 'textarea', required: true, maxLength: 1000 },
    { name: 'authorName', type: 'text', required: true, maxLength: 120 },
    { name: 'authorRole', type: 'text', maxLength: 140 },
    { name: 'companyName', type: 'text', maxLength: 140 },
    { name: 'avatar', type: 'upload', relationTo: 'media' },
    { name: 'client', type: 'relationship', relationTo: 'clients' },
    { name: 'service', type: 'relationship', relationTo: 'services' },
    { name: 'featured', type: 'checkbox', defaultValue: false },
    { name: 'sortOrder', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
    verificationStatusField('NEEDS_OWNER_CONFIRMATION'),
    verificationNotesField(),
  ],
}

export const FAQs: CollectionConfig = {
  slug: 'faqs',
  labels: { singular: 'FAQ', plural: 'FAQs' },
  admin: {
    group: 'Taxonomy & Proof',
    useAsTitle: 'question',
    defaultColumns: ['question', 'category', 'verificationStatus', '_status', 'sortOrder'],
  },
  access: {
    read: isPublishedOrAuthenticated,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  versions: { drafts: true, maxPerDoc: 15 },
  hooks: createCollectionRevalidateHooks('faqs'),
  fields: [
    externalIdField(),
    { name: 'question', type: 'text', required: true, maxLength: 300 },
    { name: 'answer', type: 'richText', required: true },
    {
      name: 'category',
      type: 'select',
      required: true,
      defaultValue: 'general',
      options: [
        { label: 'General', value: 'general' },
        { label: 'Services', value: 'services' },
        { label: 'SaaS Products', value: 'products' },
        { label: 'Security & Compliance', value: 'security' },
        { label: 'Engagement & Pricing', value: 'pricing' },
      ],
    },
    { name: 'sourceGroup', type: 'text', maxLength: 80 },
    { name: 'sortOrder', type: 'number', defaultValue: 0 },
    verificationStatusField('NEEDS_OWNER_CONFIRMATION'),
    verificationNotesField(),
  ],
}

export const Statistics: CollectionConfig = {
  slug: 'statistics',
  labels: { singular: 'Statistic', plural: 'Statistics' },
  admin: {
    group: 'Taxonomy & Proof',
    useAsTitle: 'label',
    defaultColumns: ['label', 'metricValue', 'verificationStatus', '_status'],
  },
  access: {
    read: isPublishedOrAuthenticated,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  versions: { drafts: true, maxPerDoc: 15 },
  hooks: createCollectionRevalidateHooks('statistics'),
  fields: [
    externalIdField(),
    { name: 'label', type: 'text', required: true, maxLength: 140 },
    { name: 'metricValue', type: 'text', required: true, maxLength: 40 },
    { name: 'unitOrSuffix', type: 'text', maxLength: 40 },
    { name: 'context', type: 'textarea', maxLength: 320 },
    { name: 'sourceSection', type: 'text', maxLength: 120 },
    { name: 'sortOrder', type: 'number', defaultValue: 0 },
    verificationStatusField('NEEDS_OWNER_CONFIRMATION'),
    verificationNotesField(),
  ],
}

export const Redirects: CollectionConfig = {
  slug: 'redirects',
  labels: { singular: 'Redirect Rule', plural: 'Redirects' },
  admin: {
    group: 'Platform Ops',
    useAsTitle: 'sourcePath',
    defaultColumns: ['sourcePath', 'destinationUrl', 'statusCode', 'isActive'],
  },
  access: {
    read: () => true,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  hooks: createCollectionRevalidateHooks('redirects', { versioned: false }),
  fields: [
    externalIdField(),
    {
      name: 'sourcePath',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      validate: (value: unknown) => {
        if (typeof value !== 'string' || !/^\/[a-zA-Z0-9\-_./]*$/.test(value)) {
          return 'Source path must begin with / and contain valid URL path characters'
        }
        return true
      },
    },
    {
      name: 'destinationUrl',
      type: 'text',
      required: true,
      validate: validateSafeUrl,
    },
    {
      name: 'statusCode',
      type: 'select',
      required: true,
      defaultValue: '301',
      options: [
        { label: '301 Permanent Redirect', value: '301' },
        { label: '302 Temporary Redirect', value: '302' },
        { label: '307 Temporary Preserve Method', value: '307' },
        { label: '308 Permanent Preserve Method', value: '308' },
      ],
    },
    { name: 'isActive', type: 'checkbox', defaultValue: true },
    { name: 'note', type: 'text', maxLength: 240 },
  ],
}
