import { describe, expect, it } from 'vitest'
import type { LexicalAstNode, ServiceDto } from '@covision/shared'
import {
  parseAboutVisionMissionValues,
  parseLivingTechFromSections,
  parseServiceShowcaseEditorial,
  parseStructuredBulletItem,
  parseSynergyFromSections,
  parseWhyChooseUsFromSections,
  sanitizeCmsText,
} from '../src/lib/cms-section-adapters'

function makeRichText(children: LexicalAstNode[]): { root: LexicalAstNode } {
  return { root: { type: 'root', children } }
}

function makeListItem(text: string): LexicalAstNode {
  return { type: 'listitem', children: [{ type: 'text', text }] }
}

describe('CMS Section Adapters & Anti-Undefined Sanitization', () => {
  it('strips undefined, NaN, and [object Object] tokens safely', () => {
    expect(sanitizeCmsText('undefined (undefined): undefined')).toBe('():')
    expect(sanitizeCmsText('Valid Text undefined NaN [object Object]')).toBe('Valid Text')
    expect(sanitizeCmsText(null)).toBe('')
  })

  it('parses Title — Role: Desc and Title: Desc list entries cleanly', () => {
    expect(
      parseStructuredBulletItem(
        'Engineering — Scales Core Operations: High-availability web apps.',
      ),
    ).toEqual({
      title: 'Engineering',
      subtitle: 'Scales Core Operations',
      description: 'High-availability web apps.',
    })

    expect(parseStructuredBulletItem('Strategic Planning: Predictive modeling.')).toEqual({
      title: 'Strategic Planning',
      subtitle: '',
      description: 'Predictive modeling.',
    })
  })

  it('parses Living Technology, Synergy SDLC, and Why Choose Us CMS blocks into typed items', () => {
    const blocks = [
      {
        blockType: 'rich-text',
        sectionId: 'living-technology-intro',
        heading: 'Living Technology: Technology That Connects Business and Creativity',
        body: makeRichText([
          {
            type: 'paragraph',
            children: [{ type: 'text', text: 'Deterministic Logic + Autonomous Cognition + Media.' }],
          },
          {
            type: 'list',
            listType: 'bullet',
            children: [
              makeListItem('Engineering — Scales Core Operations: Resilient microservices.'),
              makeListItem('Artificial Intelligence — Automates Decision-Making: Predictive ML.'),
              makeListItem('Immersive Design — Captivates Customers: 60fps interaction.'),
            ],
          },
        ]),
      },
      {
        blockType: 'image-and-text',
        heading: 'The Synergy: Agile × Scrum × DevOps × AI',
        mediaPosition: 'right',
        ctaLabel: 'Explore Living Technology',
        ctaHref: '/living-tech',
        body: makeRichText([
          {
            type: 'list',
            listType: 'number',
            children: [
              makeListItem('Strategic Planning: Predictive capacity modeling.'),
              makeListItem('Proactive Telemetry: 24/7 anomaly detection.'),
            ],
          },
        ]),
      },
      {
        blockType: 'rich-text',
        sectionId: 'why-choose-us',
        heading: 'Why Enterprises Choose CoVision Infotech',
        body: makeRichText([
          {
            type: 'list',
            listType: 'bullet',
            children: [
              makeListItem('AI-Driven Automation: Custom ML workflows.'),
              makeListItem('Zero-Trust Security: End-to-end encryption.'),
            ],
          },
        ]),
      },
    ]

    const living = parseLivingTechFromSections(blocks)
    expect(living?.trifectaItems).toHaveLength(3)
    expect(living?.trifectaItems[0]).toEqual({
      title: 'Engineering',
      role: 'Scales Core Operations',
      desc: 'Resilient microservices.',
    })

    const synergy = parseSynergyFromSections(blocks)
    expect(synergy?.stages).toHaveLength(2)
    expect(synergy?.stages[0].layer).toBe('Strategic Planning')

    const why = parseWhyChooseUsFromSections(blocks)
    expect(why?.items).toHaveLength(2)
    expect(why?.items[1]).toEqual({
      title: 'Zero-Trust Security',
      description: 'End-to-end encryption.',
    })
  })

  it('parses About Vision, Mission & Values + Service showcase editorial headings', () => {
    const aboutBlocks = [
      {
        blockType: 'rich-text',
        sectionId: 'vision-mission-values',
        heading: 'Our Vision, Mission & Six Core Values',
        body: makeRichText([
          { type: 'heading', tag: 'h3', children: [{ type: 'text', text: 'Our Vision' }] },
          { type: 'paragraph', children: [{ type: 'text', text: 'Sustainable leadership.' }] },
          { type: 'heading', tag: 'h3', children: [{ type: 'text', text: 'Our Mission' }] },
          { type: 'paragraph', children: [{ type: 'text', text: 'Integrated execution.' }] },
          { type: 'heading', tag: 'h3', children: [{ type: 'text', text: 'Our Core Values' }] },
          {
            type: 'list',
            listType: 'bullet',
            children: [makeListItem('Quality Excellence: High craft delivery.')],
          },
        ]),
      },
    ]

    const parsedAbout = parseAboutVisionMissionValues(aboutBlocks)
    expect(parsedAbout?.visionBody).toBe('Sustainable leadership.')
    expect(parsedAbout?.missionBody).toBe('Integrated execution.')
    expect(parsedAbout?.values[0]).toEqual({
      title: 'Quality Excellence',
      desc: 'High craft delivery.',
    })

    const mockService: ServiceDto = {
      id: 1,
      title: 'Software Engineering',
      slug: 'software-engineering',
      summary: 'Summary copy.',
      tagline: 'Tailored enterprise software.',
      detailedModalBody: makeRichText([
        { type: 'heading', tag: 'h2', children: [{ type: 'text', text: 'Dossier' }] },
        { type: 'paragraph', children: [{ type: 'text', text: 'Tagline intro' }] },
        { type: 'heading', tag: 'h3', children: [{ type: 'text', text: 'Elevate your business.' }] },
        { type: 'paragraph', children: [{ type: 'text', text: 'Detailed body paragraph.' }] },
      ]),
    }

    expect(parseServiceShowcaseEditorial(mockService)).toEqual({
      headline: 'Elevate your business.',
      bodyCopy: 'Detailed body paragraph.',
    })
  })
})
