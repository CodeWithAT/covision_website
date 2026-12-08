import type { GlobalConfig } from 'payload'
import { PAGE_BUILDER_BLOCKS } from '../blocks'
import { validateAbsoluteHttpUrl, validateSafeUrl } from '../fields/safeUrl'
import { seoFields } from '../fields/seo'
import { verificationStatusField } from '../fields/verification'
import { filterVerifiedOnlyForAnonymous, isAdminOrEditor } from '../lib/access'
import { createGlobalRevalidateHook } from '../lib/revalidate-webhook'

export const WebsiteSettings: GlobalConfig = {
  slug: 'website-settings',
  label: 'Website Settings',
  admin: { group: 'Site Configuration' },
  access: {
    read: () => true,
    update: isAdminOrEditor,
  },
  hooks: { afterChange: [createGlobalRevalidateHook('website-settings')] },
  fields: [
    { name: 'siteName', type: 'text', required: true, defaultValue: 'CoVision Infotech' },
    { name: 'siteTagline', type: 'text', maxLength: 200 },
    { name: 'brandLogo', type: 'upload', relationTo: 'media' },
    { name: 'maintenanceMode', type: 'checkbox', defaultValue: false },
    {
      name: 'analytics',
      type: 'group',
      fields: [
        { name: 'enabled', type: 'checkbox', defaultValue: false },
        { name: 'provider', type: 'select', options: ['none', 'plausible', 'ga4'], defaultValue: 'none' },
        { name: 'measurementId', type: 'text', maxLength: 80 },
      ],
    },
  ],
}

export const Homepage: GlobalConfig = {
  slug: 'homepage',
  label: 'Homepage',
  admin: { group: 'Site Configuration' },
  access: {
    read: () => true,
    update: isAdminOrEditor,
  },
  hooks: { afterChange: [createGlobalRevalidateHook('homepage')] },
  fields: [
    { name: 'heroBadge', type: 'text', maxLength: 80 },
    { name: 'heroHeadline', type: 'text', required: true, maxLength: 180 },
    { name: 'heroSubheadline', type: 'textarea', maxLength: 450 },
    { name: 'primaryCtaLabel', type: 'text', maxLength: 60 },
    { name: 'primaryCtaHref', type: 'text', validate: validateSafeUrl },
    { name: 'featuredServices', type: 'relationship', relationTo: 'services', hasMany: true },
    { name: 'featuredProducts', type: 'relationship', relationTo: 'saas-products', hasMany: true },
    { name: 'featuredCaseStudies', type: 'relationship', relationTo: 'case-studies', hasMany: true },
    { name: 'heroStats', type: 'relationship', relationTo: 'statistics', hasMany: true },
    {
      name: 'assurances',
      type: 'array',
      fields: [{ name: 'label', type: 'text', required: true, maxLength: 120 }],
    },
    { name: 'sections', type: 'blocks', blocks: PAGE_BUILDER_BLOCKS },
    seoFields(),
  ],
}

export const Navigation: GlobalConfig = {
  slug: 'navigation',
  label: 'Navigation',
  admin: { group: 'Site Configuration' },
  access: {
    read: () => true,
    update: isAdminOrEditor,
  },
  hooks: { afterChange: [createGlobalRevalidateHook('navigation')] },
  fields: [
    {
      name: 'primaryItems',
      type: 'array',
      fields: [
        { name: 'label', type: 'text', required: true, maxLength: 60 },
        { name: 'href', type: 'text', required: true, validate: validateSafeUrl },
        {
          name: 'children',
          type: 'array',
          fields: [
            { name: 'label', type: 'text', required: true, maxLength: 60 },
            { name: 'href', type: 'text', required: true, validate: validateSafeUrl },
            { name: 'summary', type: 'text', maxLength: 140 },
          ],
        },
      ],
    },
    { name: 'headerCtaLabel', type: 'text', maxLength: 50 },
    { name: 'headerCtaHref', type: 'text', validate: validateSafeUrl },
  ],
}

export const Footer: GlobalConfig = {
  slug: 'footer',
  label: 'Footer',
  admin: { group: 'Site Configuration' },
  access: {
    read: () => true,
    update: isAdminOrEditor,
  },
  hooks: {
    afterChange: [createGlobalRevalidateHook('footer')],
    afterRead: [
      ({ doc, req }) => {
        if (!doc || req.user) return doc
        const clone = { ...doc }
        if (clone.sisterBrand && clone.sisterBrand.verificationStatus !== 'VERIFIED') {
          clone.sisterBrand = undefined
        }
        return clone
      },
    ],
  },
  fields: [
    { name: 'brandStatement', type: 'textarea', maxLength: 400 },
    {
      name: 'columns',
      type: 'array',
      maxRows: 6,
      fields: [
        { name: 'heading', type: 'text', required: true, maxLength: 60 },
        {
          name: 'links',
          type: 'array',
          fields: [
            { name: 'label', type: 'text', required: true, maxLength: 80 },
            { name: 'href', type: 'text', required: true, validate: validateSafeUrl },
          ],
        },
      ],
    },
    {
      name: 'legalLinks',
      type: 'array',
      fields: [
        { name: 'label', type: 'text', required: true, maxLength: 60 },
        { name: 'href', type: 'text', required: true, validate: validateSafeUrl },
      ],
    },
    { name: 'lastLegalReviewLabel', type: 'text', maxLength: 100 },
    {
      name: 'sisterBrand',
      type: 'group',
      fields: [
        { name: 'label', type: 'text', maxLength: 80 },
        { name: 'tagline', type: 'text', maxLength: 200 },
        { name: 'url', type: 'text', maxLength: 240, validate: validateSafeUrl },
        {
          name: 'verificationStatus',
          type: 'select',
          defaultValue: 'OBSOLETE',
          options: [
            { label: 'Verified', value: 'VERIFIED' },
            { label: 'Needs Owner Confirmation', value: 'NEEDS_OWNER_CONFIRMATION' },
            { label: 'Obsolete', value: 'OBSOLETE' },
          ],
        },
      ],
    },
    { name: 'copyrightNotice', type: 'text', maxLength: 160 },
  ],
}

export const CompanyInformation: GlobalConfig = {
  slug: 'company-information',
  label: 'Company Information',
  admin: { group: 'Site Configuration' },
  access: {
    read: () => true,
    update: isAdminOrEditor,
  },
  hooks: {
    afterChange: [createGlobalRevalidateHook('company-information')],
    afterRead: [
      ({ doc, req }) => {
        if (!doc || req.user) return doc
        return {
          ...doc,
          phones: filterVerifiedOnlyForAnonymous(doc.phones, false),
          offices: filterVerifiedOnlyForAnonymous(doc.offices, false),
          socialProfiles: filterVerifiedOnlyForAnonymous(doc.socialProfiles, false),
          secondaryEmails: filterVerifiedOnlyForAnonymous(doc.secondaryEmails, false),
          regionalHubs: filterVerifiedOnlyForAnonymous(doc.regionalHubs, false),
          slaCommitments: filterVerifiedOnlyForAnonymous(doc.slaCommitments, false),
        }
      },
    ],
  },
  fields: [
    { name: 'legalEntityName', type: 'text', required: true, defaultValue: 'CoVision Infotech Private Limited' },
    { name: 'primaryContactEmail', type: 'email' },
    {
      name: 'secondaryEmails',
      type: 'array',
      fields: [
        { name: 'label', type: 'text', required: true, maxLength: 80 },
        { name: 'email', type: 'email', required: true },
        verificationStatusField('NEEDS_OWNER_CONFIRMATION'),
      ],
    },
    {
      name: 'phones',
      type: 'array',
      fields: [
        { name: 'label', type: 'text', required: true, maxLength: 60 },
        { name: 'phoneNumber', type: 'text', required: true, maxLength: 40 },
        verificationStatusField('NEEDS_OWNER_CONFIRMATION'),
      ],
    },
    {
      name: 'offices',
      type: 'array',
      fields: [
        { name: 'city', type: 'text', required: true, maxLength: 80 },
        { name: 'country', type: 'text', required: true, maxLength: 80 },
        { name: 'streetAddress', type: 'textarea', maxLength: 240 },
        verificationStatusField('NEEDS_OWNER_CONFIRMATION'),
      ],
    },
    {
      name: 'regionalHubs',
      type: 'array',
      fields: [
        { name: 'name', type: 'text', required: true, maxLength: 80 },
        { name: 'markets', type: 'text', maxLength: 160 },
        verificationStatusField('NEEDS_OWNER_CONFIRMATION'),
      ],
    },
    {
      name: 'slaCommitments',
      type: 'array',
      fields: [
        { name: 'label', type: 'text', required: true, maxLength: 100 },
        { name: 'value', type: 'text', required: true, maxLength: 120 },
        { name: 'conflictNote', type: 'textarea', maxLength: 300 },
        verificationStatusField('NEEDS_OWNER_CONFIRMATION'),
      ],
    },
    {
      name: 'socialProfiles',
      type: 'array',
      fields: [
        { name: 'platform', type: 'text', required: true, maxLength: 50 },
        { name: 'url', type: 'text', required: true, validate: validateAbsoluteHttpUrl },
        verificationStatusField('NEEDS_OWNER_CONFIRMATION'),
      ],
    },
  ],
}

export const GlobalSEOSettings: GlobalConfig = {
  slug: 'global-seo-settings',
  label: 'Global SEO Settings',
  admin: { group: 'Site Configuration' },
  access: {
    read: () => true,
    update: isAdminOrEditor,
  },
  hooks: { afterChange: [createGlobalRevalidateHook('global-seo-settings')] },
  fields: [
    { name: 'titleTemplate', type: 'text', defaultValue: '%s | CoVision Infotech', maxLength: 100 },
    { name: 'defaultMetaDescription', type: 'textarea', maxLength: 320 },
    { name: 'defaultOgImage', type: 'upload', relationTo: 'media' },
    { name: 'canonicalBaseUrl', type: 'text', validate: validateAbsoluteHttpUrl },
    { name: 'robotsPolicy', type: 'textarea', defaultValue: 'User-agent: *\nAllow: /' },
  ],
}

export const CMS_GLOBALS: GlobalConfig[] = [
  WebsiteSettings,
  Homepage,
  Navigation,
  Footer,
  CompanyInformation,
  GlobalSEOSettings,
]
