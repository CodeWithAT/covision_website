import { PageBuilderBlockSchema, type LexicalAstNode, type ServiceDto } from '@covision/shared'

export function sanitizeCmsText(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  const cleaned = raw
    .replace(/\bundefined\b/g, '')
    .replace(/\bNaN\b/g, '')
    .replace(/\[object Object\]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
  return cleaned
}

export function extractPlainTextFromLexicalNode(node: LexicalAstNode | null | undefined): string {
  if (!node || typeof node !== 'object') return ''
  const own = typeof node.text === 'string' ? node.text : ''
  const childrenText = Array.isArray(node.children)
    ? node.children.map((child) => extractPlainTextFromLexicalNode(child)).join('')
    : ''
  return sanitizeCmsText(`${own}${childrenText}`)
}

export interface ParsedLexicalSections {
  headings: { tag: string; text: string }[]
  paragraphs: string[]
  lists: { listType: 'bullet' | 'number'; items: string[] }[]
}

export function extractLexicalStructure(
  doc?: { root?: LexicalAstNode } | null,
): ParsedLexicalSections {
  const headings: { tag: string; text: string }[] = []
  const paragraphs: string[] = []
  const lists: { listType: 'bullet' | 'number'; items: string[] }[] = []

  const children = doc?.root?.children
  if (!Array.isArray(children)) {
    return { headings, paragraphs, lists }
  }

  for (const node of children) {
    if (!node || typeof node !== 'object') continue
    if (node.type === 'heading') {
      const text = extractPlainTextFromLexicalNode(node)
      if (text) headings.push({ tag: node.tag || 'h3', text })
    } else if (node.type === 'paragraph') {
      const text = extractPlainTextFromLexicalNode(node)
      if (text) paragraphs.push(text)
    } else if (node.type === 'list' && Array.isArray(node.children)) {
      const items = node.children
        .map((li) => extractPlainTextFromLexicalNode(li))
        .filter((s) => s.length > 0)
      if (items.length > 0) {
        lists.push({
          listType: node.listType === 'number' ? 'number' : 'bullet',
          items,
        })
      }
    }
  }

  return { headings, paragraphs, lists }
}

export function parseStructuredBulletItem(raw: string): {
  title: string
  subtitle: string
  description: string
} {
  const clean = sanitizeCmsText(raw)
  if (!clean) return { title: '', subtitle: '', description: '' }

  // Pattern: "Title — Role: Description"
  const dashIdx = clean.indexOf(' — ')
  const colonIdx = clean.indexOf(':')
  if (dashIdx > 0 && colonIdx > dashIdx) {
    const title = clean.slice(0, dashIdx).trim()
    const subtitle = clean.slice(dashIdx + 3, colonIdx).trim()
    const description = clean.slice(colonIdx + 1).trim()
    return { title, subtitle, description }
  }

  if (colonIdx > 0) {
    return {
      title: clean.slice(0, colonIdx).trim(),
      subtitle: '',
      description: clean.slice(colonIdx + 1).trim(),
    }
  }

  return { title: clean, subtitle: '', description: '' }
}

export interface LivingTechParsedData {
  heading: string
  leadParagraph: string
  trifectaItems: { title: string; role: string; desc: string }[]
}

export function parseLivingTechFromSections(blocks?: unknown[] | null): LivingTechParsedData | null {
  if (!Array.isArray(blocks)) return null
  for (const raw of blocks) {
    const parsed = PageBuilderBlockSchema.safeParse(raw)
    if (!parsed.success || parsed.data.blockType !== 'rich-text') continue
    if (
      parsed.data.sectionId === 'living-technology-intro' ||
      parsed.data.sectionId === 'living-tech-pillars'
    ) {
      const lex = extractLexicalStructure(parsed.data.body)
      const listItems = lex.lists.flatMap((l) => l.items)
      const trifectaItems = listItems
        .map(parseStructuredBulletItem)
        .filter((x) => x.title.length > 0)
        .map((x) => ({
          title: x.title,
          role: x.subtitle,
          desc: x.description,
        }))
      return {
        heading: sanitizeCmsText(parsed.data.heading || ''),
        leadParagraph: lex.paragraphs[0] || '',
        trifectaItems,
      }
    }
  }
  return null
}

export interface SynergyParsedData {
  heading: string
  image: unknown
  ctaLabel: string
  ctaHref: string
  stages: { layer: string; aiContribution: string }[]
}

export function parseSynergyFromSections(blocks?: unknown[] | null): SynergyParsedData | null {
  if (!Array.isArray(blocks)) return null
  for (const raw of blocks) {
    const parsed = PageBuilderBlockSchema.safeParse(raw)
    if (!parsed.success || parsed.data.blockType !== 'image-and-text') continue
    if (parsed.data.heading.toLowerCase().includes('synergy')) {
      const lex = extractLexicalStructure(parsed.data.body)
      const stages = lex.lists
        .flatMap((l) => l.items)
        .map(parseStructuredBulletItem)
        .filter((x) => x.title.length > 0)
        .map((x) => ({
          layer: x.title,
          aiContribution: x.description || x.subtitle,
        }))
      return {
        heading: sanitizeCmsText(parsed.data.heading),
        image: parsed.data.image ?? null,
        ctaLabel: sanitizeCmsText(parsed.data.ctaLabel || 'Explore Living Technology'),
        ctaHref: parsed.data.ctaHref || '/living-tech',
        stages,
      }
    }
  }
  return null
}

export interface WhyChooseUsParsedData {
  heading: string
  items: { title: string; description: string }[]
}

export function parseWhyChooseUsFromSections(
  blocks?: unknown[] | null,
): WhyChooseUsParsedData | null {
  if (!Array.isArray(blocks)) return null
  for (const raw of blocks) {
    const parsed = PageBuilderBlockSchema.safeParse(raw)
    if (!parsed.success || parsed.data.blockType !== 'rich-text') continue
    if (parsed.data.sectionId === 'why-choose-us') {
      const lex = extractLexicalStructure(parsed.data.body)
      const items = lex.lists
        .flatMap((l) => l.items)
        .map(parseStructuredBulletItem)
        .filter((x) => x.title.length > 0)
        .map((x) => ({
          title: x.title,
          description: x.description || x.subtitle,
        }))
      return {
        heading: sanitizeCmsText(parsed.data.heading || 'Why Enterprises Choose CoVision Infotech'),
        items,
      }
    }
  }
  return null
}

export interface AboutValuesParsedData {
  heading: string
  visionTitle: string
  visionBody: string
  missionTitle: string
  missionBody: string
  valuesHeading: string
  values: { title: string; desc: string }[]
}

export function parseAboutVisionMissionValues(
  blocks?: unknown[] | null,
): AboutValuesParsedData | null {
  if (!Array.isArray(blocks)) return null
  for (const raw of blocks) {
    const parsed = PageBuilderBlockSchema.safeParse(raw)
    if (!parsed.success || parsed.data.blockType !== 'rich-text') continue
    if (parsed.data.sectionId === 'vision-mission-values') {
      const lex = extractLexicalStructure(parsed.data.body)
      const values = lex.lists
        .flatMap((l) => l.items)
        .map(parseStructuredBulletItem)
        .filter((x) => x.title.length > 0)
        .map((x) => ({
          title: x.title,
          desc: x.description,
        }))
      return {
        heading: sanitizeCmsText(parsed.data.heading || 'Our Vision, Mission & Six Core Values'),
        visionTitle: lex.headings[0]?.text || 'Our Vision — A Global Leader in Sustainable Solutions',
        visionBody: lex.paragraphs[0] || '',
        missionTitle: lex.headings[1]?.text || 'Our Mission — Empowering Clients Through Integrated Solutions',
        missionBody: lex.paragraphs[1] || '',
        valuesHeading: lex.headings[2]?.text || 'Our Core Values',
        values,
      }
    }
  }
  return null
}

export function parseServiceShowcaseEditorial(service: ServiceDto): {
  headline: string
  bodyCopy: string
} {
  const lex = extractLexicalStructure(service.detailedModalBody)
  const h3 = lex.headings.find((h) => h.tag === 'h3')
  const showcaseParagraph = lex.paragraphs[1] || lex.paragraphs[0] || ''
  return {
    headline: h3?.text || sanitizeCmsText(service.tagline || service.title),
    bodyCopy: showcaseParagraph || sanitizeCmsText(service.summary),
  }
}
