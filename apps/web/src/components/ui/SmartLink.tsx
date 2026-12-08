import React from 'react'
import { Link } from '@tanstack/react-router'
import { sanitizeLinkUrl } from '../../lib/security'

interface SmartLinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  href?: string | null
  children: React.ReactNode
}

/**
 * Renders sanitized links consistently across the app:
 * - External URLs use safe `target="_blank" rel="noopener noreferrer"`
 * - Internal URLs use TanStack Router `<Link>` for SSR href generation + SPA navigation
 */
export const SmartLink: React.FC<SmartLinkProps> = ({
  href,
  children,
  className,
  target,
  rel,
  ...rest
}) => {
  const safeHref = sanitizeLinkUrl(href)
  if (!safeHref) {
    return <span className={className}>{children}</span>
  }

  const isExternal = safeHref.startsWith('http://') || safeHref.startsWith('https://')
  if (isExternal) {
    return (
      <a
        href={safeHref}
        target={target || '_blank'}
        rel={rel || 'noopener noreferrer'}
        className={className}
        {...rest}
      >
        {children}
      </a>
    )
  }

  return (
    <Link to={safeHref as never} className={className} {...(rest as Record<string, unknown>)}>
      {children}
    </Link>
  )
}
