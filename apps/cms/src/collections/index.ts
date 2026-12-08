import type { CollectionConfig } from 'payload'
import { Articles } from './Articles'
import { Media } from './Media'
import { Users } from './Users'
import { BlogPosts, Pages, Resources, VideoPosts } from './editorial'
import { CaseStudies, Industries, SaaSProducts, Services, Solutions } from './offerings'
import {
  Authors,
  Categories,
  Clients,
  FAQs,
  Redirects,
  Statistics,
  Tags,
  Testimonials,
  Technologies,
} from './taxonomyAndProof'

export const CMS_COLLECTIONS: CollectionConfig[] = [
  Users,
  Media,
  // Production 19-collection enterprise content architecture + POC Articles compatibility
  Pages,
  Services,
  Solutions,
  SaaSProducts,
  Industries,
  CaseStudies,
  Clients,
  Testimonials,
  FAQs,
  Technologies,
  Statistics,
  BlogPosts,
  VideoPosts,
  Authors,
  Categories,
  Tags,
  Resources,
  Redirects,
  Articles,
]
