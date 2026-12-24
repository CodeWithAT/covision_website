import { useEffect, useRef } from 'react'
import { createFileRoute, notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { setResponseStatus } from '@tanstack/react-start/server'
import { Calendar, Clock, User } from 'lucide-react'
import { serializeJsonLdSafe } from '@covision/shared'
import { LexicalRenderer } from '../components/LexicalRenderer'
import { PageHeroBanner } from '../components/layout/PageHeroBanner'
import { CmsEmptyState } from '../components/ui/CmsStates'
import { SafeMediaImage } from '../components/ui/SafeMediaImage'
import { SmartLink } from '../components/ui/SmartLink'
import { trackAnalyticsEvent } from '../lib/analytics'
import { resolveMediaUrl, resolvePublicMediaBaseUrl } from '../lib/media-url'
import {
  buildCanonicalUrl,
  buildHeadMeta,
  buildOrganizationSchema,
  buildWebPageSchema,
  resolveCanonicalBaseUrl,
} from '../lib/seo'
import { fetchPublishedBlogPostBySlug, fetchSiteChromeGlobals } from '../server/cms/content-api'

const getBlogPostBySlugFn = createServerFn({ method: 'GET' })
  .validator((input: { slug: string }) => input)
  .handler(async ({ data }) => {
    const [chrome, res] = await Promise.all([
      fetchSiteChromeGlobals(),
      fetchPublishedBlogPostBySlug(data.slug),
    ])
    if (!res.post && !res.cmsUnavailable) {
      setResponseStatus(404, 'Not Found')
    }
    return {
      chrome,
      post: res.post,
      cmsUnavailable: chrome.cmsUnavailable || res.cmsUnavailable,
    }
  })

export const Route = createFileRoute('/blog/$slug')({
  loader: async ({ params }) => {
    const data = await getBlogPostBySlugFn({ data: { slug: params.slug } })
    if (!data.post && !data.cmsUnavailable) {
      throw notFound()
    }
    return data
  },
  head: ({ loaderData, params }) => {
    const post = loaderData?.post
    const chrome = loaderData?.chrome
    const seo = buildHeadMeta({
      title: post?.seo?.metaTitle || post?.title || 'Blog Article',
      description: post?.seo?.metaDescription || post?.excerpt,
      pathname: `/blog/${post?.slug || params.slug}`,
      seo: post?.seo,
      globalSeo: chrome?.globalSeo ?? null,
      publicMediaBaseUrl: resolvePublicMediaBaseUrl(chrome?.publicMediaBaseUrl),
      ogType: 'article',
      forceNoIndex: !post,
    })
    return { meta: seo.meta, links: seo.links }
  },
  component: BlogPostDetailPage,
})

function BlogPostDetailPage() {
  const { chrome, post } = Route.useLoaderData()
  const readSentRef = useRef<string | null>(null)
  useEffect(() => {
    const postSlug = post?.slug
    if (!postSlug || readSentRef.current === postSlug) return
    const timer = window.setTimeout(() => {
      if (readSentRef.current === postSlug) return
      readSentRef.current = postSlug
      trackAnalyticsEvent(
        'article_read',
        { page_path: `/blog/${postSlug}`, category: 'blog' },
        { dedupeKey: `article_read:${postSlug}` },
      )
    }, 6000)
    return () => window.clearTimeout(timer)
  }, [post?.slug])

  if (!post) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <CmsEmptyState
          title="Article Unavailable"
          description="This briefing is temporarily unavailable. Please check back shortly or explore other insights."
        />
      </div>
    )
  }

  const publicMediaBaseUrl = chrome.publicMediaBaseUrl
  const canonicalBase = resolveCanonicalBaseUrl(chrome.globalSeo)
  const postUrl = buildCanonicalUrl(`/blog/${post.slug}`, canonicalBase) || `${canonicalBase}/blog/${post.slug}`
  const coverUrl = resolveMediaUrl(post.coverImage, publicMediaBaseUrl)
  const logoUrl = resolveMediaUrl(chrome.websiteSettings?.brandLogo, publicMediaBaseUrl)
  const authorObj = post.author && typeof post.author === 'object' ? post.author : null
  const categories = (post.categories || []).filter(
    (c): c is Exclude<typeof c, string | number> => Boolean(c) && typeof c === 'object',
  )

  const blogPostingJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildWebPageSchema({
        includeContext: false,
        name: post.title,
        description: post.excerpt,
        pathname: `/blog/${post.slug}`,
        canonicalBaseUrl: canonicalBase,
        dateModified: post.updatedAt || post.publishedAt,
      }),
      {
        '@type': 'BlogPosting',
        '@id': `${postUrl}#article`,
        mainEntityOfPage: { '@type': 'WebPage', '@id': `${postUrl}#webpage` },
        headline: post.title,
        description: post.excerpt,
        inLanguage: 'en',
        ...(coverUrl ? { image: coverUrl } : {}),
        ...(post.publishedAt ? { datePublished: post.publishedAt } : {}),
        ...(post.updatedAt ? { dateModified: post.updatedAt } : {}),
        ...(categories.length > 0 ? { articleSection: categories.map((c) => c.name) } : {}),
        author: authorObj
          ? {
              '@type': 'Person',
              name: authorObj.fullName,
              url: buildCanonicalUrl(`/authors/${authorObj.slug}`, canonicalBase),
              ...(authorObj.roleTitle ? { jobTitle: authorObj.roleTitle } : {}),
            }
          : { '@type': 'Organization', name: chrome.websiteSettings?.siteName || 'CoVision Infotech' },
        publisher: buildOrganizationSchema({
          siteName: chrome.websiteSettings?.siteName,
          companyInfo: chrome.companyInfo,
          canonicalBaseUrl: canonicalBase,
          logoUrl,
        }),
      },
    ],
  }

  return (
    <article className="w-full overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(blogPostingJsonLd) }}
      />

      <PageHeroBanner
        eyebrow={categories[0]?.name || 'Engineering Note'}
        headline={post.title}
        subheadline={post.excerpt}
        heroMedia={post.coverImage}
        publicMediaBaseUrl={publicMediaBaseUrl}
        canonicalBaseUrl={chrome.globalSeo?.canonicalBaseUrl}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Resources', href: '/insights' },
          { label: 'Articles', href: '/blog' },
          { label: post.title },
        ]}
        backLabel="All Articles"
        backHref="/blog"
        tone="dark"
        layoutVariant="hero-overlay-left"
      />

      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-neutral-600 dark:text-slate-300 border-b border-neutral-200 dark:border-[#3A506B]/85 pb-5">
          {authorObj ? (
            <SmartLink
              href={`/authors/${authorObj.slug}`}
              className="inline-flex items-center gap-1.5 font-semibold text-ink hover:text-[#0052cb] dark:hover:text-[#7CD5C7]"
            >
              <User className="size-3.5 text-[#0052cb] dark:text-slate-200" aria-hidden="true" />
              <span>{authorObj.fullName}</span>
            </SmartLink>
          ) : null}

          {post.publishedAt ? (
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="size-3.5 text-[#0052cb] dark:text-slate-200" aria-hidden="true" />
              <span>
                {new Date(post.publishedAt).toLocaleDateString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
            </span>
          ) : null}

          {post.readingMinutes ? (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5 text-[#0052cb] dark:text-slate-200" aria-hidden="true" />
              <span>{post.readingMinutes} min read</span>
            </span>
          ) : null}

          {categories.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 ml-auto">
              {categories.map((cat) => (
                <SmartLink
                  key={cat.slug}
                  href={`/categories/${cat.slug}`}
                  className="rounded-full bg-white dark:bg-[#1C2541] border border-neutral-200 dark:border-[#3A506B]/85 px-3 py-0.5 text-[0.6875rem] font-medium text-neutral-700 dark:text-slate-300 hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70"
                >
                  {cat.name}
                </SmartLink>
              ))}
            </div>
          ) : null}
        </div>

        {coverUrl ? (
          <div className="overflow-hidden rounded-3xl border border-neutral-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] shadow-xs">
            <SafeMediaImage
              media={post.coverImage}
              publicMediaBaseUrl={publicMediaBaseUrl}
              fallbackAlt={post.title}
              className="w-full max-h-[440px] object-cover"
            />
          </div>
        ) : null}

        {post.excerpt ? (
          <blockquote className="rounded-2xl bg-[#F8FAFC] dark:bg-[#1C2541] border-l-4 border-[#0052cb] dark:border-[#7CD5C7]/55 p-5 sm:p-6 font-editorial italic text-lg text-[#0A1628] dark:text-slate-100 leading-relaxed">
            &ldquo;{post.excerpt}&rdquo;
          </blockquote>
        ) : null}

        <div className="rounded-3xl bg-white dark:bg-[#1C2541] stripe-card p-6 sm:p-10">
          <LexicalRenderer content={post.content} />
        </div>
      </div>
    </article>
  )
}
