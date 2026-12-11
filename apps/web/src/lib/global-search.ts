export type SearchCategory =
  | 'Products'
  | 'Services'
  | 'Industries'
  | 'Work'
  | 'Insights'
  | 'FAQs'

export interface SearchIndexItem {
  id: string
  title: string
  description: string
  href: string
  category: SearchCategory
  badge?: string
  keywords: string[]
}

export type SearchCategoryFilter = 'All' | SearchCategory

export const SEARCH_CATEGORIES: SearchCategoryFilter[] = [
  'All',
  'Products',
  'Services',
  'Industries',
  'Work',
  'Insights',
  'FAQs',
]

export interface FilteredSearchResult {
  items: SearchIndexItem[]
  totalMatches: number
}

/** Normalize titles and queries across trademarks, hyphens, and extra spaces. */
export function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[™®©]/g, '')
    .replace(/[-_/.,:;!?()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function compactSearchText(value: string): string {
  return normalizeSearchText(value).replace(/\s+/g, '')
}

function scoreSearchItem(
  item: SearchIndexItem,
  index: number,
  normalizedQuery: string,
  compactQuery: string,
  tokens: string[],
): number {
  const titleNorm = normalizeSearchText(item.title)
  const descNorm = normalizeSearchText(item.description)
  const kwNorm = normalizeSearchText(item.keywords.join(' '))
  const catNorm = normalizeSearchText(`${item.category} ${item.badge || ''}`)
  const haystack = `${titleNorm} ${descNorm} ${kwNorm} ${catNorm}`
  const compactTitleAndKw = `${compactSearchText(item.title)} ${compactSearchText(item.keywords.join(' '))}`

  const matchesAllTokens = tokens.every(
    (tok) => haystack.includes(tok) || compactTitleAndKw.includes(tok),
  )
  const matchesCompactWhole =
    compactQuery.length >= 3 && compactTitleAndKw.includes(compactQuery)

  if (!matchesAllTokens && !matchesCompactWhole) {
    return 0
  }

  let score = 1

  if (titleNorm === normalizedQuery || compactSearchText(item.title) === compactQuery) {
    score += 36
  } else if (titleNorm.startsWith(normalizedQuery)) {
    score += 22
  } else if (titleNorm.includes(normalizedQuery) || compactTitleAndKw.includes(compactQuery)) {
    score += 14
  }

  for (const tok of tokens) {
    if (titleNorm.includes(tok)) score += 8
    if (titleNorm.startsWith(tok)) score += 5
    if (catNorm.includes(tok)) score += 4
    if (kwNorm.includes(tok) || compactTitleAndKw.includes(tok)) score += 3
    if (descNorm.includes(tok)) score += 1.5
  }

  // Keep primary solution & product pages ranked ahead of FAQ/legal footnotes.
  if (item.id.startsWith('prod-') || item.id.startsWith('srv-')) {
    score += 5
  }
  if (item.category !== 'FAQs') {
    score += 3
  }

  return score - index * 0.001
}

export function filterAndRankSearchItems(
  items: SearchIndexItem[],
  options: {
    category: SearchCategoryFilter
    query: string
    defaultLimit?: number
    searchLimit?: number
  },
): FilteredSearchResult {
  const { category, query, defaultLimit = 10, searchLimit = 14 } = options
  const byCat = category === 'All' ? items : items.filter((item) => item.category === category)

  const normalizedQuery = normalizeSearchText(query)
  if (!normalizedQuery) {
    return {
      items: byCat.slice(0, defaultLimit),
      totalMatches: byCat.length,
    }
  }

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean)
  const compactQuery = normalizedQuery.replace(/\s+/g, '')

  const scored = byCat
    .map((item, idx) => ({
      item,
      score: scoreSearchItem(item, idx, normalizedQuery, compactQuery, tokens),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)

  return {
    items: scored.slice(0, searchLimit).map((entry) => entry.item),
    totalMatches: scored.length,
  }
}
