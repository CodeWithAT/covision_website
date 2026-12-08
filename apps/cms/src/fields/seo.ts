import type { Field } from 'payload'
import { validateSafeUrl } from './safeUrl'

export function seoFields(): Field {
  return {
    name: 'seo',
    type: 'group',
    label: 'SEO & Discoverability',
    fields: [
      {
        name: 'metaTitle',
        type: 'text',
        maxLength: 120,
      },
      {
        name: 'metaDescription',
        type: 'textarea',
        maxLength: 320,
      },
      {
        name: 'canonicalUrl',
        type: 'text',
        validate: validateSafeUrl,
      },
      {
        name: 'ogImage',
        type: 'upload',
        relationTo: 'media',
      },
      {
        name: 'noIndex',
        type: 'checkbox',
        defaultValue: false,
      },
    ],
  }
}
