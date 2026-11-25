import { useEffect } from 'react'
import { DEFAULT_OG_IMAGE, DEFAULT_OG_IMAGE_ALT, SITE_NAME, SITE_URL } from '@/content/site'
import type { BreadcrumbItem } from '@/components/landing/site/breadcrumbs'
import { breadcrumbJsonLd } from '@/lib/seo-jsonld'

interface SeoProps {
  title?: string
  description?: string
  noindex?: boolean
  canonical?: string
  path?: string
  image?: string
  imageAlt?: string
  type?: 'website' | 'article'
  publishedTime?: string
  modifiedTime?: string
  jsonLd?: Record<string, unknown> | Record<string, unknown>[]
  breadcrumbs?: BreadcrumbItem[]
}

const DEFAULT_DESCRIPTION =
  'ClassClick es una plataforma de gestión para instituciones deportivas, educativas, gimnasios y natatorios.'

function setMeta(name: string, content: string) {
  let el = document.querySelector(`meta[name="${name}"], meta[property="${name}"]`)
  if (!el) { el = document.createElement('meta'); document.head.appendChild(el) }
  if (name.startsWith('og:') || name.startsWith('twitter:')) el.setAttribute('property', name)
  else el.setAttribute('name', name)
  el.setAttribute('content', content)
}

function setLink(rel: string, href: string, extra?: Record<string, string>) {
  let el = document.querySelector(`link[rel="${rel}"]`)
  if (!el) { el = document.createElement('link'); el.setAttribute('rel', rel); document.head.appendChild(el) }
  el.setAttribute('href', href)
  if (extra) Object.entries(extra).forEach(([key, value]) => el!.setAttribute(key, value))
}

function fullTitle(title?: string) {
  if (!title) return `${SITE_NAME} | Gestión para instituciones`
  return title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`
}

function canonicalUrl(canonical?: string, path?: string) {
  if (canonical) return canonical
  if (path) return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
  return `${SITE_URL}/`
}

export function Seo({
  title,
  description,
  noindex,
  canonical,
  path,
  image,
  imageAlt,
  type = 'website',
  publishedTime,
  modifiedTime,
  jsonLd,
  breadcrumbs,
}: SeoProps) {
  const jsonLdKey = jsonLd ? JSON.stringify(jsonLd) : ''
  const breadcrumbKey = breadcrumbs ? JSON.stringify(breadcrumbs) : ''

  useEffect(() => {
    const full = fullTitle(title)
    const desc = description ?? DEFAULT_DESCRIPTION
    const canon = canonicalUrl(canonical, path)
    const ogImage = image ?? DEFAULT_OG_IMAGE
    const ogImageAlt = imageAlt ?? DEFAULT_OG_IMAGE_ALT

    document.title = full
    document.documentElement.lang = 'es-AR'

    setMeta('description', desc)
    setMeta('author', SITE_NAME)
    setMeta('og:type', type)
    setMeta('og:site_name', SITE_NAME)
    setMeta('og:locale', 'es_AR')
    setMeta('og:title', full)
    setMeta('og:description', desc)
    setMeta('og:url', canon)
    setMeta('og:image', ogImage)
    setMeta('og:image:alt', ogImageAlt)
    setMeta('og:image:width', '1200')
    setMeta('og:image:height', '630')
    setMeta('twitter:card', 'summary_large_image')
    setMeta('twitter:title', full)
    setMeta('twitter:description', desc)
    setMeta('twitter:image', ogImage)
    setMeta('twitter:image:alt', ogImageAlt)

    if (type === 'article') {
      if (publishedTime) setMeta('article:published_time', publishedTime)
      if (modifiedTime) setMeta('article:modified_time', modifiedTime)
    }

    setLink('canonical', canon)
    setLink('alternate', canon, { hreflang: 'es-AR' })

    if (noindex) {
      setMeta('robots', 'noindex, nofollow')
      setMeta('googlebot', 'noindex, nofollow')
    } else {
      setMeta('robots', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1')
      setMeta('googlebot', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1')
    }

    const scripts: HTMLScriptElement[] = []
    function addJsonLd(data: Record<string, unknown>) {
      const script = document.createElement('script')
      script.type = 'application/ld+json'
      script.setAttribute('data-seo-jsonld', 'true')
      script.text = JSON.stringify(data)
      document.head.appendChild(script)
      scripts.push(script)
    }

    const graph: Record<string, unknown>[] = []
    if (breadcrumbs && breadcrumbs.length > 0) graph.push(breadcrumbJsonLd(breadcrumbs))
    if (jsonLd) graph.push(...(Array.isArray(jsonLd) ? jsonLd : [jsonLd]))
    graph.forEach(addJsonLd)

    return () => {
      scripts.forEach((script) => script.remove())
    }
  }, [title, description, noindex, canonical, path, image, imageAlt, type, publishedTime, modifiedTime, jsonLdKey, breadcrumbKey, jsonLd, breadcrumbs])

  return null
}
