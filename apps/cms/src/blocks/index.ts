import type { Block } from 'payload'
import {
  CaseStudiesBlock,
  ClientLogosBlock,
  FAQsBlock,
  ProductGridBlock,
  ResourceListingBlock,
  ServicesGridBlock,
  StatisticsBlock,
  TestimonialsBlock,
} from './collectionBlocks'
import {
  CTABlock,
  HeroBlock,
  ImageAndTextBlock,
  RichTextBlock,
  VideoBlock,
} from './contentBlocks'

export const PAGE_BUILDER_BLOCKS: Block[] = [
  HeroBlock,
  RichTextBlock,
  ImageAndTextBlock,
  ServicesGridBlock,
  ProductGridBlock,
  StatisticsBlock,
  ClientLogosBlock,
  CaseStudiesBlock,
  TestimonialsBlock,
  FAQsBlock,
  CTABlock,
  VideoBlock,
  ResourceListingBlock,
]
