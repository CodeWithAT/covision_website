import React from 'react'
import type { LexicalAstNode } from '@covision/shared'
import { sanitizePublicClaimText } from '../lib/credibility-governance'
import { sanitizeLinkUrl } from '../lib/security'
import { SmartLink } from './ui/SmartLink'

function renderInlineNodes(
  nodes: LexicalAstNode[] = [],
  prefix = 'n',
  isLightOnDark = false,
  sanitizeClaims = true,
): React.ReactNode[] {
  return nodes.map((node, idx) => {
    const key = `${prefix}-${idx}`
    if (node.type === 'text') {
      let content: React.ReactNode = sanitizeClaims
        ? sanitizePublicClaimText(node.text ?? '')
        : (node.text ?? '')
      const fmt = typeof node.format === 'number' ? node.format : 0
      if (fmt & 16) {
        content = (
          <code
            key={`${key}-code`}
            className={`rounded px-1.5 py-0.5 text-sm font-mono ${
              isLightOnDark ? 'bg-white/10 text-zinc-200' : 'bg-neutral-100 dark:bg-[#3A506B]/50 text-ink dark:text-slate-200'
            }`}
          >
            {content}
          </code>
        )
      }
      if (fmt & 1) {
        content = (
          <strong
            key={`${key}-b`}
            className={`font-semibold ${isLightOnDark ? 'text-white' : 'text-ink'}`}
          >
            {content}
          </strong>
        )
      }
      if (fmt & 2) content = <em key={`${key}-i`}>{content}</em>
      return <React.Fragment key={key}>{content}</React.Fragment>
    }
    if (node.type === 'link') {
      const candidateUrl = node.url || node.fields?.url
      const safeHref = sanitizeLinkUrl(candidateUrl)
      if (!safeHref) {
        return (
          <React.Fragment key={key}>
            {renderInlineNodes(node.children, key, isLightOnDark, sanitizeClaims)}
          </React.Fragment>
        )
      }
      const isExternal = safeHref.startsWith('http://') || safeHref.startsWith('https://')
      const linkClass = isLightOnDark
        ? 'text-blue-300 dark:text-[#7CD5C7] underline hover:text-white transition-colors'
        : 'text-[#0052cb] dark:text-slate-200 underline hover:text-blue-800 dark:hover:text-[#7CD5C7] transition-colors'

      if (isExternal) {
        return (
          <a
            key={key}
            href={safeHref}
            target={node.fields?.newTab ? '_blank' : undefined}
            rel="noopener noreferrer nofollow"
            className={linkClass}
          >
            {renderInlineNodes(node.children, key, isLightOnDark, sanitizeClaims)}
          </a>
        )
      }
      return (
        <SmartLink key={key} href={safeHref} className={linkClass}>
          {renderInlineNodes(node.children, key, isLightOnDark, sanitizeClaims)}
        </SmartLink>
      )
    }
    if (node.type === 'linebreak') {
      return <br key={key} />
    }
    return (
      <React.Fragment key={key}>
        {renderInlineNodes(node.children, key, isLightOnDark, sanitizeClaims)}
      </React.Fragment>
    )
  })
}

export const LexicalRenderer: React.FC<{
  content?: { root?: LexicalAstNode } | null
  tone?: 'dark-on-light' | 'light-on-dark'
  className?: string
  sanitizeClaims?: boolean
}> = ({ content, tone = 'dark-on-light', className = '', sanitizeClaims = true }) => {
  const root = content?.root
  if (!root || !Array.isArray(root.children) || root.children.length === 0) {
    return null
  }

  const isLightOnDark = tone === 'light-on-dark'

  return (
    <div
      className={`space-y-4 font-inter-tight text-base leading-relaxed ${
        isLightOnDark ? 'text-neutral-300' : 'text-neutral-700 dark:text-slate-300'
      } ${className}`}
    >
      {root.children.map((block, index) => {
        const key = `block-${index}`
        if (block.type === 'heading') {
          const hColor = isLightOnDark ? 'text-white' : 'text-ink'
          if (block.tag === 'h2') {
            return (
              <h2 key={key} className={`font-bricolage text-2xl font-bold tracking-tight pt-2 ${hColor}`}>
                {renderInlineNodes(block.children, key, isLightOnDark, sanitizeClaims)}
              </h2>
            )
          }
          if (block.tag === 'h4') {
            return (
              <h4 key={key} className={`font-bricolage text-lg font-semibold pt-1 ${hColor}`}>
                {renderInlineNodes(block.children, key, isLightOnDark, sanitizeClaims)}
              </h4>
            )
          }
          return (
            <h3 key={key} className={`font-bricolage text-xl font-bold pt-1 ${hColor}`}>
              {renderInlineNodes(block.children, key, isLightOnDark, sanitizeClaims)}
            </h3>
          )
        }

        if (block.type === 'list') {
          const Tag = block.listType === 'number' ? 'ol' : 'ul'
          return (
            <Tag
              key={key}
              className={`pl-6 space-y-2 ${block.listType === 'number' ? 'list-decimal' : 'list-disc'}`}
            >
              {(block.children ?? []).map((item, itemIdx) => (
                <li key={`${key}-li-${itemIdx}`}>
                  {renderInlineNodes(item.children, `${key}-li-${itemIdx}`, isLightOnDark, sanitizeClaims)}
                </li>
              ))}
            </Tag>
          )
        }

        if (block.type === 'quote') {
          return (
            <blockquote
              key={key}
              className={`border-l-4 border-[#0052cb] dark:border-[#7CD5C7]/55 pl-4 italic ${
                isLightOnDark ? 'text-neutral-200' : 'text-neutral-600 dark:text-slate-300'
              }`}
            >
              {renderInlineNodes(block.children, key, isLightOnDark, sanitizeClaims)}
            </blockquote>
          )
        }

        return (
          <p key={key} className="leading-relaxed">
            {renderInlineNodes(block.children, key, isLightOnDark, sanitizeClaims)}
          </p>
        )
      })}
    </div>
  )
}
