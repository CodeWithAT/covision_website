import { z } from 'zod'

export const VerificationStatusSchema = z.enum([
  'VERIFIED',
  'NEEDS_OWNER_CONFIRMATION',
  'OBSOLETE',
])

export const VisibilityStateSchema = z.enum([
  'active',
  'hidden_commented',
  'archived_route',
  'draft_legal',
])

export interface LexicalAstNode {
  type?: string
  tag?: string
  listType?: 'bullet' | 'number'
  url?: string
  text?: string
  format?: number | string | null
  direction?: string | null
  indent?: number
  version?: number
  fields?: {
    url?: string
    newTab?: boolean
    linkType?: string
  }
  children?: LexicalAstNode[]
}

export const LexicalNodeSchema: z.ZodType<LexicalAstNode> = z.lazy(() =>
  z.object({
    type: z.string().optional(),
    tag: z.string().optional(),
    listType: z.enum(['bullet', 'number']).optional(),
    url: z.string().optional(),
    text: z.string().optional(),
    format: z.union([z.number(), z.string()]).nullable().optional(),
    direction: z.string().nullable().optional(),
    indent: z.number().optional(),
    version: z.number().optional(),
    fields: z
      .object({
        url: z.string().optional(),
        newTab: z.boolean().optional(),
        linkType: z.string().optional(),
      })
      .optional(),
    children: z.array(LexicalNodeSchema).optional(),
  }),
)

export const RichTextDocSchema = z
  .object({
    root: LexicalNodeSchema.optional(),
  })
  .nullable()
  .optional()

export const CmsMediaSchema = z.object({
  id: z.union([z.number(), z.string()]),
  alt: z.string().default('CoVision media'),
  caption: z.string().nullable().optional(),
  url: z.string().nullable().optional(),
  filename: z.string().nullable().optional(),
  mimeType: z.string().nullable().optional(),
  width: z.number().nullable().optional(),
  height: z.number().nullable().optional(),
  verificationStatus: VerificationStatusSchema.optional(),
  sizes: z
    .record(
      z.string(),
      z.object({
        url: z.string().nullable().optional(),
        width: z.number().nullable().optional(),
        height: z.number().nullable().optional(),
      }),
    )
    .optional(),
})

export type CmsMedia = z.infer<typeof CmsMediaSchema>

export const MediaRefSchema = z.union([CmsMediaSchema, z.number(), z.string()]).nullable().optional()

export const SeoFieldsSchema = z
  .object({
    metaTitle: z.string().nullable().optional(),
    metaDescription: z.string().nullable().optional(),
    canonicalUrl: z.string().nullable().optional(),
    canonicalPath: z.string().nullable().optional(),
    ogImage: MediaRefSchema,
    noIndex: z.boolean().nullable().optional(),
  })
  .nullable()
  .optional()

export const KeyValueMetricSchema = z.object({
  label: z.string(),
  value: z.string(),
})

export const CategorySchema = z
  .object({
    id: z.union([z.number(), z.string()]),
    name: z.string(),
    slug: z.string(),
    description: z.string().nullable().optional(),
    updatedAt: z.string().optional(),
  })
  
export type CategoryDto = z.infer<typeof CategorySchema>

export const TagSchema = z
  .object({
    id: z.union([z.number(), z.string()]),
    name: z.string(),
    slug: z.string(),
  })
  
export type TagDto = z.infer<typeof TagSchema>

export const TechnologySchema = z
  .object({
    id: z.union([z.number(), z.string()]),
    name: z.string(),
    slug: z.string(),
    category: z.enum(['frontend', 'backend', 'cloud', 'ai_data', 'database', 'devops']).default('backend'),
    icon: MediaRefSchema,
    summary: z.string().nullable().optional(),
  })
  
export type TechnologyDto = z.infer<typeof TechnologySchema>

export const AuthorSchema = z
  .object({
    id: z.union([z.number(), z.string()]),
    fullName: z.string(),
    slug: z.string(),
    roleTitle: z.string(),
    bio: RichTextDocSchema,
    avatar: MediaRefSchema,
    profileUrl: z.string().nullable().optional(),
    verificationStatus: VerificationStatusSchema.optional(),
    updatedAt: z.string().optional(),
  })
  
export type AuthorDto = z.infer<typeof AuthorSchema>

export const StatisticSchema = z
  .object({
    id: z.union([z.number(), z.string()]),
    label: z.string(),
    metricValue: z.string(),
    unitOrSuffix: z.string().nullable().optional(),
    context: z.string().nullable().optional(),
    sourceSection: z.string().nullable().optional(),
    sortOrder: z.number().nullable().optional(),
    verificationStatus: VerificationStatusSchema.optional(),
    _status: z.enum(['draft', 'published']).optional(),
  })
  
export type StatisticDto = z.infer<typeof StatisticSchema>

export const FaqSchema = z
  .object({
    id: z.union([z.number(), z.string()]),
    question: z.string(),
    answer: RichTextDocSchema,
    category: z.preprocess(
      (val) => {
        if (val === 'saas') return 'products'
        if (val === 'engagement') return 'pricing'
        return val
      },
      z.enum(['general', 'services', 'products', 'security', 'pricing']).default('general'),
    ),
    sortOrder: z.number().nullable().optional(),
    verificationStatus: VerificationStatusSchema.optional(),
    _status: z.enum(['draft', 'published']).optional(),
  })
  
export type FaqDto = z.infer<typeof FaqSchema>

export const ClientSchema = z
  .object({
    id: z.union([z.number(), z.string()]),
    name: z.string(),
    slug: z.string(),
    entityKind: z
      .enum(['enterprise_brand', 'product_ecosystem', 'industry_vertical_placeholder'])
      .nullable()
      .optional(),
    sector: z.string().nullable().optional(),
    scale: z.string().nullable().optional(),
    impact: z.string().nullable().optional(),
    logo: MediaRefSchema,
    websiteUrl: z.string().nullable().optional(),
    featuredOnHomepage: z.boolean().nullable().optional(),
    verificationStatus: VerificationStatusSchema.optional(),
    _status: z.enum(['draft', 'published']).optional(),
  })
  
export type ClientDto = z.infer<typeof ClientSchema>

export const ServiceSchema = z
  .object({
    id: z.union([z.number(), z.string()]),
    title: z.string(),
    slug: z.string(),
    serviceNumber: z.string().nullable().optional(),
    sortOrder: z.number().nullable().optional(),
    tagline: z.string().nullable().optional(),
    summary: z.string(),
    sla: z.string().nullable().optional(),
    heroImage: MediaRefSchema,
    technologies: z.array(z.union([TechnologySchema, z.number(), z.string()])).nullable().optional(),
    metrics: z.array(KeyValueMetricSchema).nullable().optional(),
    deliverables: z
      .array(
        z.object({
          label: z.string(),
          detail: z.string().nullable().optional(),
        }),
      )
      .nullable()
      .optional(),
    detailedModalBody: RichTextDocSchema,
    relatedCaseStudies: z.array(z.any()).nullable().optional(),
    sections: z.array(z.any()).nullable().optional(),
    visibilityState: VisibilityStateSchema.optional(),
    verificationStatus: VerificationStatusSchema.optional(),
    seo: SeoFieldsSchema,
    _status: z.enum(['draft', 'published']).optional(),
    updatedAt: z.string().optional(),
  })
  
export type ServiceDto = z.infer<typeof ServiceSchema>

export const SaaSProductSchema = z
  .object({
    id: z.union([z.number(), z.string()]),
    name: z.string(),
    slug: z.string(),
    badge: z.string().nullable().optional(),
    sortOrder: z.number().nullable().optional(),
    tagline: z.string(),
    summary: z.string(),
    logo: MediaRefSchema,
    heroImage: MediaRefSchema,
    productUrl: z.string().nullable().optional(),
    verificationStatus: VerificationStatusSchema.optional(),
    technologies: z.array(z.union([TechnologySchema, z.number(), z.string()])).nullable().optional(),
    metrics: z.array(KeyValueMetricSchema).nullable().optional(),
    capabilities: z
      .array(
        z.object({
          title: z.string(),
          description: z.string().nullable().optional(),
        }),
      )
      .nullable()
      .optional(),
    architectureSummary: RichTextDocSchema,
    seo: SeoFieldsSchema,
    _status: z.enum(['draft', 'published']).optional(),
    updatedAt: z.string().optional(),
  })
  
export type SaaSProductDto = z.infer<typeof SaaSProductSchema>

export const IndustrySchema = z
  .object({
    id: z.union([z.number(), z.string()]),
    title: z.string(),
    slug: z.string(),
    subtitle: z.string().nullable().optional(),
    sortOrder: z.number().nullable().optional(),
    overview: z.string(),
    heroImage: MediaRefSchema,
    specs: z.array(z.object({ label: z.string() })).nullable().optional(),
    metrics: z.array(KeyValueMetricSchema).nullable().optional(),
    body: RichTextDocSchema,
    visibilityState: VisibilityStateSchema.optional(),
    verificationStatus: VerificationStatusSchema.optional(),
    seo: SeoFieldsSchema,
    _status: z.enum(['draft', 'published']).optional(),
    updatedAt: z.string().optional(),
  })
  
export type IndustryDto = z.infer<typeof IndustrySchema>

export const SolutionSchema = z
  .object({
    id: z.union([z.number(), z.string()]),
    title: z.string(),
    slug: z.string(),
    badge: z.string().nullable().optional(),
    sortOrder: z.number().nullable().optional(),
    tagline: z.string().nullable().optional(),
    summary: z.string(),
    heroImage: MediaRefSchema,
    industries: z.array(z.union([IndustrySchema, z.number(), z.string()])).nullable().optional(),
    services: z.array(z.union([ServiceSchema, z.number(), z.string()])).nullable().optional(),
    technologies: z.array(z.union([TechnologySchema, z.number(), z.string()])).nullable().optional(),
    metrics: z.array(KeyValueMetricSchema).nullable().optional(),
    sections: z.array(z.any()).nullable().optional(),
    visibilityState: VisibilityStateSchema.optional(),
    verificationStatus: VerificationStatusSchema.optional(),
    seo: SeoFieldsSchema,
    _status: z.enum(['draft', 'published']).optional(),
    updatedAt: z.string().optional(),
  })
  
export type SolutionDto = z.infer<typeof SolutionSchema>

export const CaseStudySchema = z
  .object({
    id: z.union([z.number(), z.string()]),
    title: z.string(),
    slug: z.string(),
    sortOrder: z.number().nullable().optional(),
    legacyCategory: z.string().nullable().optional(),
    metricValue: z.string().nullable().optional(),
    metricLabel: z.string().nullable().optional(),
    summary: z.string(),
    client: z.union([ClientSchema, z.number(), z.string()]).nullable().optional(),
    industry: z.union([IndustrySchema, z.number(), z.string()]).nullable().optional(),
    services: z.array(z.union([ServiceSchema, z.number(), z.string()])).nullable().optional(),
    technologies: z.array(z.union([TechnologySchema, z.number(), z.string()])).nullable().optional(),
    outcomes: z.array(z.union([StatisticSchema, z.number(), z.string()])).nullable().optional(),
    coverImage: MediaRefSchema,
    challenge: RichTextDocSchema,
    architecture: RichTextDocSchema,
    verificationStatus: VerificationStatusSchema.optional(),
    seo: SeoFieldsSchema,
    _status: z.enum(['draft', 'published']).optional(),
    updatedAt: z.string().optional(),
  })
  
export type CaseStudyDto = z.infer<typeof CaseStudySchema>

export const TestimonialSchema = z
  .object({
    id: z.union([z.number(), z.string()]),
    quote: z.string(),
    authorName: z.string(),
    authorRole: z.string().nullable().optional(),
    companyName: z.string().nullable().optional(),
    avatar: MediaRefSchema,
    client: z.union([ClientSchema, z.number(), z.string()]).nullable().optional(),
    service: z.union([ServiceSchema, z.number(), z.string()]).nullable().optional(),
    featured: z.boolean().nullable().optional(),
    verificationStatus: VerificationStatusSchema.optional(),
    _status: z.enum(['draft', 'published']).optional(),
  })
  
export type TestimonialDto = z.infer<typeof TestimonialSchema>

export const BlogPostSchema = z
  .object({
    id: z.union([z.number(), z.string()]),
    title: z.string(),
    slug: z.string(),
    excerpt: z.string(),
    coverImage: MediaRefSchema,
    author: z.union([AuthorSchema, z.number(), z.string()]).nullable().optional(),
    categories: z.array(z.union([CategorySchema, z.number(), z.string()])).nullable().optional(),
    tags: z.array(z.union([TagSchema, z.number(), z.string()])).nullable().optional(),
    publishedAt: z.string().nullable().optional(),
    readingMinutes: z.number().nullable().optional(),
    content: RichTextDocSchema,
    seo: SeoFieldsSchema,
    _status: z.enum(['draft', 'published']).optional(),
    updatedAt: z.string().optional(),
  })
  
export type BlogPostDto = z.infer<typeof BlogPostSchema>

export const VideoPostSchema = z
  .object({
    id: z.union([z.number(), z.string()]),
    title: z.string(),
    slug: z.string(),
    summary: z.string(),
    videoUrl: z.string(),
    durationSeconds: z.number().nullable().optional(),
    thumbnail: MediaRefSchema,
    author: z.union([AuthorSchema, z.number(), z.string()]).nullable().optional(),
    categories: z.array(z.union([CategorySchema, z.number(), z.string()])).nullable().optional(),
    tags: z.array(z.union([TagSchema, z.number(), z.string()])).nullable().optional(),
    transcript: RichTextDocSchema,
    publishedAt: z.string().nullable().optional(),
    seo: SeoFieldsSchema,
    _status: z.enum(['draft', 'published']).optional(),
    updatedAt: z.string().optional(),
  })
  
export type VideoPostDto = z.infer<typeof VideoPostSchema>

export const ResourceSchema = z
  .object({
    id: z.union([z.number(), z.string()]),
    title: z.string(),
    slug: z.string(),
    resourceType: z.enum(['whitepaper', 'guide', 'checklist', 'datasheet']).default('guide'),
    summary: z.string(),
    coverImage: MediaRefSchema,
    attachment: MediaRefSchema,
    categories: z.array(z.union([CategorySchema, z.number(), z.string()])).nullable().optional(),
    body: RichTextDocSchema,
    seo: SeoFieldsSchema,
    _status: z.enum(['draft', 'published']).optional(),
    updatedAt: z.string().optional(),
  })
  
export type ResourceDto = z.infer<typeof ResourceSchema>

export const PageBuilderBlockSchema = z.discriminatedUnion('blockType', [
  z
    .object({
      id: z.string().optional(),
      blockType: z.literal('hero'),
      eyebrow: z.string().nullable().optional(),
      headline: z.string(),
      subheadline: z.string().nullable().optional(),
      primaryCtaLabel: z.string().nullable().optional(),
      primaryCtaHref: z.string().nullable().optional(),
      secondaryCtaLabel: z.string().nullable().optional(),
      secondaryCtaHref: z.string().nullable().optional(),
      media: MediaRefSchema,
    })
    ,
  z
    .object({
      id: z.string().optional(),
      blockType: z.literal('rich-text'),
      sectionId: z.string().nullable().optional(),
      heading: z.string().nullable().optional(),
      body: RichTextDocSchema,
    })
    ,
  z
    .object({
      id: z.string().optional(),
      blockType: z.literal('image-and-text'),
      heading: z.string(),
      body: RichTextDocSchema,
      image: MediaRefSchema,
      mediaPosition: z.enum(['left', 'right']).default('right'),
      ctaLabel: z.string().nullable().optional(),
      ctaHref: z.string().nullable().optional(),
    })
    ,
  z
    .object({
      id: z.string().optional(),
      blockType: z.literal('cta'),
      headline: z.string(),
      description: z.string().nullable().optional(),
      primaryLabel: z.string(),
      primaryHref: z.string(),
      secondaryLabel: z.string().nullable().optional(),
      secondaryHref: z.string().nullable().optional(),
    })
    ,
  z
    .object({
      id: z.string().optional(),
      blockType: z.literal('video'),
      heading: z.string().nullable().optional(),
      videoPost: z.union([VideoPostSchema, z.number(), z.string()]).nullable().optional(),
      fallbackVideoUrl: z.string().nullable().optional(),
      posterImage: MediaRefSchema,
      caption: z.string().nullable().optional(),
    })
    ,
  z
    .object({
      id: z.string().optional(),
      blockType: z.literal('services-grid'),
      heading: z.string(),
      intro: z.string().nullable().optional(),
      services: z.array(z.union([ServiceSchema, z.number(), z.string()])).nullable().optional(),
    })
    ,
  z
    .object({
      id: z.string().optional(),
      blockType: z.literal('product-grid'),
      heading: z.string(),
      intro: z.string().nullable().optional(),
      products: z.array(z.union([SaaSProductSchema, z.number(), z.string()])).nullable().optional(),
    })
    ,
  z
    .object({
      id: z.string().optional(),
      blockType: z.literal('statistics'),
      heading: z.string().nullable().optional(),
      items: z.array(z.union([StatisticSchema, z.number(), z.string()])).nullable().optional(),
    })
    ,
  z
    .object({
      id: z.string().optional(),
      blockType: z.literal('client-logos'),
      heading: z.string().nullable().optional(),
      clients: z.array(z.union([ClientSchema, z.number(), z.string()])).nullable().optional(),
    })
    ,
  z
    .object({
      id: z.string().optional(),
      blockType: z.literal('case-studies'),
      heading: z.string(),
      intro: z.string().nullable().optional(),
      caseStudies: z.array(z.union([CaseStudySchema, z.number(), z.string()])).nullable().optional(),
    })
    ,
  z
    .object({
      id: z.string().optional(),
      blockType: z.literal('testimonials'),
      heading: z.string().nullable().optional(),
      testimonials: z.array(z.union([TestimonialSchema, z.number(), z.string()])).nullable().optional(),
    })
    ,
  z
    .object({
      id: z.string().optional(),
      blockType: z.literal('faqs'),
      heading: z.string(),
      faqs: z.array(z.union([FaqSchema, z.number(), z.string()])).nullable().optional(),
    })
    ,
  z
    .object({
      id: z.string().optional(),
      blockType: z.literal('resource-listing'),
      heading: z.string(),
      intro: z.string().nullable().optional(),
      resources: z.array(z.union([ResourceSchema, z.number(), z.string()])).nullable().optional(),
      viewAllHref: z.string().nullable().optional(),
    })
    ,
])

export type PageBuilderBlock = z.infer<typeof PageBuilderBlockSchema>

export const PageSchema = z
  .object({
    id: z.union([z.number(), z.string()]),
    title: z.string(),
    slug: z.string(),
    pageType: z.enum(['standard', 'legal', 'archive']).default('standard'),
    summary: z.string().nullable().optional(),
    sections: z.array(z.any()).nullable().optional(),
    visibilityState: VisibilityStateSchema.optional(),
    verificationStatus: VerificationStatusSchema.optional(),
    seo: SeoFieldsSchema,
    _status: z.enum(['draft', 'published']).optional(),
    updatedAt: z.string().optional(),
  })
  
export type PageDto = z.infer<typeof PageSchema>

export const NavigationGlobalSchema = z
  .object({
    primaryItems: z
      .array(
        z.object({
          label: z.string(),
          href: z.string(),
          children: z
            .array(
              z.object({
                label: z.string(),
                href: z.string(),
                summary: z.string().nullable().optional(),
              }),
            )
            .nullable()
            .optional(),
        }),
      )
      .default([]),
    headerCtaLabel: z.string().nullable().optional(),
    headerCtaHref: z.string().nullable().optional(),
  })
  
export type NavigationGlobalDto = z.infer<typeof NavigationGlobalSchema>

export const FooterGlobalSchema = z
  .object({
    brandStatement: z.string().nullable().optional(),
    columns: z
      .array(
        z.object({
          heading: z.string(),
          links: z.array(z.object({ label: z.string(), href: z.string() })).default([]),
        }),
      )
      .default([]),
    legalLinks: z.array(z.object({ label: z.string(), href: z.string() })).default([]),
    lastLegalReviewLabel: z.string().nullable().optional(),
    copyrightNotice: z.string().nullable().optional(),
  })
  
export type FooterGlobalDto = z.infer<typeof FooterGlobalSchema>

export const WebsiteSettingsGlobalSchema = z
  .object({
    siteName: z.string().default('CoVision Infotech'),
    siteTagline: z.string().nullable().optional(),
    brandLogo: MediaRefSchema,
    maintenanceMode: z.boolean().default(false),
  })
  
export type WebsiteSettingsGlobalDto = z.infer<typeof WebsiteSettingsGlobalSchema>

export const CompanyInformationGlobalSchema = z
  .object({
    legalEntityName: z.string().default('CoVision Infotech Private Limited'),
    primaryContactEmail: z.string().nullable().optional(),
    secondaryEmails: z
      .array(z.object({ label: z.string(), email: z.string(), verificationStatus: VerificationStatusSchema.optional() }))
      .default([]),
    phones: z
      .array(z.object({ label: z.string(), phoneNumber: z.string(), verificationStatus: VerificationStatusSchema.optional() }))
      .default([]),
    offices: z
      .array(
        z.object({
          city: z.string(),
          country: z.string(),
          streetAddress: z.string().nullable().optional(),
          verificationStatus: VerificationStatusSchema.optional(),
        }),
      )
      .default([]),
    regionalHubs: z
      .array(
        z.object({
          regionName: z.string().optional(),
          label: z.string().optional(),
          verificationStatus: VerificationStatusSchema.optional(),
        }),
      )
      .default([]),
    slaCommitments: z
      .array(
        z.object({
          label: z.string().optional(),
          value: z.string().optional(),
          verificationStatus: VerificationStatusSchema.optional(),
        }),
      )
      .default([]),
    socialProfiles: z
      .array(z.object({ platform: z.string(), url: z.string(), verificationStatus: VerificationStatusSchema.optional() }))
      .default([]),
  })
  
export type CompanyInformationGlobalDto = z.infer<typeof CompanyInformationGlobalSchema>

export const GlobalSeoSettingsSchema = z
  .object({
    titleTemplate: z.string().default('%s | CoVision Infotech'),
    defaultMetaDescription: z.string().nullable().optional(),
    defaultOgImage: MediaRefSchema,
    canonicalBaseUrl: z.string().nullable().optional(),
    robotsPolicy: z.string().nullable().optional(),
  })
  
export type GlobalSeoSettingsDto = z.infer<typeof GlobalSeoSettingsSchema>

export const HomepageGlobalSchema = z
  .object({
    heroBadge: z.string().nullable().optional(),
    heroHeadline: z.string(),
    heroSubheadline: z.string().nullable().optional(),
    heroMedia: MediaRefSchema,
    primaryCtaLabel: z.string().nullable().optional(),
    primaryCtaHref: z.string().nullable().optional(),
    assurances: z.array(z.object({ label: z.string() })).default([]),
    featuredServices: z.array(z.union([ServiceSchema, z.number(), z.string()])).default([]),
    featuredProducts: z.array(z.union([SaaSProductSchema, z.number(), z.string()])).default([]),
    featuredCaseStudies: z.array(z.union([CaseStudySchema, z.number(), z.string()])).default([]),
    heroStats: z.array(z.union([StatisticSchema, z.number(), z.string()])).default([]),
    sections: z.array(z.any()).default([]),
    seo: SeoFieldsSchema,
    updatedAt: z.string().optional(),
  })
  
export type HomepageGlobalDto = z.infer<typeof HomepageGlobalSchema>
