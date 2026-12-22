import React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { SmartLink } from './SmartLink'

interface PaginationBarProps {
  basePath: string
  currentPage: number
  totalPages: number
  className?: string
}

export const PaginationBar: React.FC<PaginationBarProps> = ({
  basePath,
  currentPage,
  totalPages,
  className = '',
}) => {
  if (totalPages <= 1) return null

  const pageHref = (page: number) => (page <= 1 ? basePath : `${basePath}?page=${page}`)
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1)

  return (
    <nav
      aria-label="Pagination"
      className={`flex flex-wrap items-center justify-center gap-2 pt-6 ${className}`}
    >
      {currentPage > 1 ? (
        <SmartLink
          href={pageHref(currentPage - 1)}
          className="inline-flex items-center gap-1 rounded-full border border-neutral-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] px-4 py-2 text-xs font-semibold text-ink hover:border-[#0052cb] dark:hover:border-[#7CD5C7]"
        >
          <ChevronLeft className="size-3.5" aria-hidden="true" />
          <span>Previous</span>
        </SmartLink>
      ) : null}

      {pages.map((page) => {
        const isCurrent = page === currentPage
        return (
          <SmartLink
            key={page}
            href={pageHref(page)}
            aria-current={isCurrent ? 'page' : undefined}
            className={`inline-flex size-9 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
              isCurrent
                ? 'bg-[#0052cb] dark:bg-[#7CD5C7] text-white dark:text-[#0B132B]'
                : 'border border-neutral-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] text-ink hover:border-[#0052cb] dark:hover:border-[#7CD5C7]'
            }`}
          >
            {page}
          </SmartLink>
        )
      })}

      {currentPage < totalPages ? (
        <SmartLink
          href={pageHref(currentPage + 1)}
          className="inline-flex items-center gap-1 rounded-full border border-neutral-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] px-4 py-2 text-xs font-semibold text-ink hover:border-[#0052cb] dark:hover:border-[#7CD5C7]"
        >
          <span>Next</span>
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </SmartLink>
      ) : null}
    </nav>
  )
}
