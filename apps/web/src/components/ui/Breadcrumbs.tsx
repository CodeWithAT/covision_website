import React from 'react'
import { ChevronRight, Home } from 'lucide-react'
import { serializeJsonLdSafe } from '@covision/shared'
import { SmartLink } from './SmartLink'

export interface BreadcrumbItem {
  label: string
  href?: string
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[]
  tone?: 'dark' | 'light'
  canonicalBaseUrl?: string | null
  includeJsonLd?: boolean
  className?: string
}

function toAbsoluteItemUrl(href: string, canonicalBaseUrl?: string | null): string {
  if (/^https?:\/\//i.test(href)) return href
  const cleanBase = (canonicalBaseUrl || '').trim().replace(/\/+$/, '')
  const cleanHref = href.startsWith('/') ? href : `/${href}`
  if (!cleanBase) return cleanHref
  return cleanHref === '/' ? `${cleanBase}/` : `${cleanBase}${cleanHref}`
}

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({
  items,
  tone = 'dark',
  canonicalBaseUrl,
  includeJsonLd = true,
  className = '',
}) => {
  if (!items || items.length === 0) return null

  const jsonLd = includeJsonLd
    ? {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.label,
          ...(item.href ? { item: toAbsoluteItemUrl(item.href, canonicalBaseUrl) } : {}),
        })),
      }
    : null

  const isDark = tone === 'dark'

  return (
    <>
      {jsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(jsonLd) }}
        />
      ) : null}

      <nav
        aria-label="Breadcrumb"
        className={`inline-flex max-w-full items-center ${
          isDark
            ? 'rounded-full bg-black/45 backdrop-blur-md border border-white/20 px-3.5 py-1.5 text-white/85 shadow-md'
            : 'rounded-full bg-white/95 dark:bg-[#1C2541]/95 border border-slate-200 dark:border-[#3A506B]/85 px-3.5 py-1.5 text-slate-600 dark:text-slate-300 shadow-xs'
        } ${className}`}
      >
        <ol className="flex flex-wrap items-center gap-1.5 text-xs font-medium leading-none">
          {items.map((item, idx) => {
            const isLast = idx === items.length - 1
            const isFirst = idx === 0

            return (
              <li
                key={`${item.label}-${idx}`}
                className="inline-flex items-center gap-1.5 min-w-0"
              >
                {idx > 0 ? (
                  <ChevronRight
                    className={`size-3 shrink-0 ${
                      isDark ? 'text-white/75' : 'text-slate-500 dark:text-slate-300'
                    }`}
                    aria-hidden="true"
                  />
                ) : null}

                {item.href && !isLast ? (
                  <SmartLink
                    href={item.href}
                    className={`inline-flex items-center gap-1.5 transition-colors rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cb] dark:focus-visible:ring-[#7CD5C7] ${
                      isDark
                        ? 'text-white/80 hover:text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-[#0052cb] dark:hover:text-[#7CD5C7]'
                    }`}
                  >
                    {isFirst && item.label.toLowerCase() === 'home' ? (
                      <Home className="size-3 shrink-0" aria-hidden="true" />
                    ) : null}
                    <span className="truncate max-w-[160px] sm:max-w-[220px]">{item.label}</span>
                  </SmartLink>
                ) : (
                  <span
                    aria-current={isLast ? 'page' : undefined}
                    className={`truncate max-w-[200px] sm:max-w-[300px] font-semibold ${
                      isDark ? 'text-white' : 'text-[#0A1628] dark:text-white'
                    }`}
                  >
                    {item.label}
                  </span>
                )}
              </li>
            )
          })}
        </ol>
      </nav>
    </>
  )
}
