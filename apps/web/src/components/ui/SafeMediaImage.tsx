import React, { startTransition, useEffect, useRef, useState } from 'react'
import { ImageOff } from 'lucide-react'
import {
  resolveMediaAlt,
  resolveMediaDimensions,
  resolveMediaSrcSet,
  resolveMediaUrl,
} from '../../lib/media-url'

interface SafeMediaImageProps {
  media: unknown
  publicMediaBaseUrl: string
  fallbackAlt?: string
  sizeName?: string
  sizes?: string
  className?: string
  containerClassName?: string
  priority?: boolean
}

export const SafeMediaImage: React.FC<SafeMediaImageProps> = ({
  media,
  publicMediaBaseUrl,
  fallbackAlt = 'CoVision engineering visual',
  sizeName,
  sizes,
  className = 'w-full h-full object-cover',
  containerClassName = '',
  priority = false,
}) => {
  const [failed, setFailed] = useState(false)
  const imgRef = useRef<HTMLImageElement>(null)
  const src = resolveMediaUrl(media, publicMediaBaseUrl, sizeName)
  const srcSet = resolveMediaSrcSet(media, publicMediaBaseUrl)
  const { width, height } = resolveMediaDimensions(media, sizeName)
  const alt = resolveMediaAlt(media, fallbackAlt)
  const resolvedSizes =
    sizes || (srcSet ? (priority ? '100vw' : '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 800px') : undefined)

  useEffect(() => {
    const el = imgRef.current
    if (!el) return
    if (el.complete && el.naturalWidth === 0) {
      const raf = window.requestAnimationFrame(() => startTransition(() => setFailed(true)))
      return () => window.cancelAnimationFrame(raf)
    }
    return undefined
  }, [src])

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F8FAFC] to-slate-100 text-neutral-500 ${containerClassName || className}`}
      >
        <ImageOff className="size-6 text-neutral-400 mb-1.5" aria-hidden="true" />
        <span className="font-mono text-[0.625rem] uppercase tracking-wider px-3 text-center">
          Visual Pending
        </span>
      </div>
    )
  }

  return (
    <img
      ref={imgRef}
      src={src}
      srcSet={srcSet}
      sizes={resolvedSizes}
      width={width}
      height={height}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      fetchPriority={priority ? 'high' : 'auto'}
      onError={() => startTransition(() => setFailed(true))}
      className={className}
    />
  )
}
