import type { Block } from 'payload'
import { validateSafeUrl } from '../fields/safeUrl'

export const ServicesGridBlock: Block = {
  slug: 'services-grid',
  labels: { singular: 'Services Grid', plural: 'Services Grids' },
  fields: [
    { name: 'heading', type: 'text', required: true, maxLength: 160 },
    { name: 'intro', type: 'textarea', maxLength: 400 },
    { name: 'services', type: 'relationship', relationTo: 'services', hasMany: true },
  ],
}

export const ProductGridBlock: Block = {
  slug: 'product-grid',
  labels: { singular: 'Product Grid', plural: 'Product Grids' },
  fields: [
    { name: 'heading', type: 'text', required: true, maxLength: 160 },
    { name: 'intro', type: 'textarea', maxLength: 400 },
    { name: 'products', type: 'relationship', relationTo: 'saas-products', hasMany: true },
  ],
}

export const StatisticsBlock: Block = {
  slug: 'statistics',
  labels: { singular: 'Statistics Strip', plural: 'Statistics Strips' },
  fields: [
    { name: 'heading', type: 'text', maxLength: 160 },
    { name: 'items', type: 'relationship', relationTo: 'statistics', hasMany: true, required: true },
  ],
}

export const ClientLogosBlock: Block = {
  slug: 'client-logos',
  labels: { singular: 'Client Logos', plural: 'Client Logos' },
  fields: [
    { name: 'heading', type: 'text', maxLength: 160 },
    { name: 'clients', type: 'relationship', relationTo: 'clients', hasMany: true, required: true },
  ],
}

export const CaseStudiesBlock: Block = {
  slug: 'case-studies',
  labels: { singular: 'Case Studies Showcase', plural: 'Case Studies Showcases' },
  fields: [
    { name: 'heading', type: 'text', required: true, maxLength: 160 },
    { name: 'intro', type: 'textarea', maxLength: 400 },
    { name: 'caseStudies', type: 'relationship', relationTo: 'case-studies', hasMany: true },
  ],
}

export const TestimonialsBlock: Block = {
  slug: 'testimonials',
  labels: { singular: 'Testimonials', plural: 'Testimonials' },
  fields: [
    { name: 'heading', type: 'text', maxLength: 160 },
    { name: 'testimonials', type: 'relationship', relationTo: 'testimonials', hasMany: true },
  ],
}

export const FAQsBlock: Block = {
  slug: 'faqs',
  labels: { singular: 'FAQs', plural: 'FAQs' },
  fields: [
    { name: 'heading', type: 'text', required: true, maxLength: 160 },
    { name: 'faqs', type: 'relationship', relationTo: 'faqs', hasMany: true, required: true },
  ],
}

export const ResourceListingBlock: Block = {
  slug: 'resource-listing',
  labels: { singular: 'Resource Listing', plural: 'Resource Listings' },
  fields: [
    { name: 'heading', type: 'text', required: true, maxLength: 160 },
    { name: 'intro', type: 'textarea', maxLength: 400 },
    { name: 'resources', type: 'relationship', relationTo: 'resources', hasMany: true },
    { name: 'viewAllHref', type: 'text', validate: validateSafeUrl },
  ],
}
