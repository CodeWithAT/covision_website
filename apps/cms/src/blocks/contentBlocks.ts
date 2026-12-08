import type { Block } from 'payload'
import { validateSafeUrl } from '../fields/safeUrl'

export const HeroBlock: Block = {
  slug: 'hero',
  labels: { singular: 'Hero Section', plural: 'Hero Sections' },
  fields: [
    { name: 'eyebrow', type: 'text', maxLength: 80 },
    { name: 'headline', type: 'text', required: true, maxLength: 180 },
    { name: 'subheadline', type: 'textarea', maxLength: 500 },
    { name: 'primaryCtaLabel', type: 'text', maxLength: 60 },
    { name: 'primaryCtaHref', type: 'text', validate: validateSafeUrl },
    { name: 'secondaryCtaLabel', type: 'text', maxLength: 60 },
    { name: 'secondaryCtaHref', type: 'text', validate: validateSafeUrl },
    { name: 'media', type: 'upload', relationTo: 'media' },
  ],
}

export const RichTextBlock: Block = {
  slug: 'rich-text',
  labels: { singular: 'Rich Text Section', plural: 'Rich Text Sections' },
  fields: [
    { name: 'sectionId', type: 'text', maxLength: 80 },
    { name: 'heading', type: 'text', maxLength: 160 },
    { name: 'body', type: 'richText', required: true },
  ],
}

export const ImageAndTextBlock: Block = {
  slug: 'image-and-text',
  labels: { singular: 'Image and Text', plural: 'Image and Text Sections' },
  fields: [
    { name: 'heading', type: 'text', required: true, maxLength: 160 },
    { name: 'body', type: 'richText', required: true },
    { name: 'image', type: 'upload', relationTo: 'media', required: true },
    {
      name: 'mediaPosition',
      type: 'select',
      defaultValue: 'right',
      options: [
        { label: 'Left', value: 'left' },
        { label: 'Right', value: 'right' },
      ],
    },
    { name: 'ctaLabel', type: 'text', maxLength: 60 },
    { name: 'ctaHref', type: 'text', validate: validateSafeUrl },
  ],
}

export const CTABlock: Block = {
  slug: 'cta',
  labels: { singular: 'Call to Action', plural: 'Calls to Action' },
  fields: [
    { name: 'headline', type: 'text', required: true, maxLength: 160 },
    { name: 'description', type: 'textarea', maxLength: 400 },
    { name: 'primaryLabel', type: 'text', required: true, maxLength: 60 },
    { name: 'primaryHref', type: 'text', required: true, validate: validateSafeUrl },
    { name: 'secondaryLabel', type: 'text', maxLength: 60 },
    { name: 'secondaryHref', type: 'text', validate: validateSafeUrl },
  ],
}

export const VideoBlock: Block = {
  slug: 'video',
  labels: { singular: 'Video Embed / Spotlight', plural: 'Video Sections' },
  fields: [
    { name: 'heading', type: 'text', maxLength: 160 },
    { name: 'videoPost', type: 'relationship', relationTo: 'video-posts' },
    { name: 'fallbackVideoUrl', type: 'text', validate: validateSafeUrl },
    { name: 'posterImage', type: 'upload', relationTo: 'media' },
    { name: 'caption', type: 'text', maxLength: 240 },
  ],
}
