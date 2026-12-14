import { useEffect } from 'react'
import { SITE_URL } from '../lib/supabase'

function setMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

/** Sets title, description, Open Graph and canonical tags (no extra dependency needed for a SPA). */
export function useMeta({ title, description, image }: { title?: string; description?: string; image?: string | null }) {
  useEffect(() => {
    if (title) {
      document.title = title
      setMeta('meta[property="og:title"]', 'property', 'og:title', title)
      setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title)
    }
    if (description) {
      setMeta('meta[name="description"]', 'name', 'description', description)
      setMeta('meta[property="og:description"]', 'property', 'og:description', description)
      setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description)
    }
    const img = image || (SITE_URL ? `${SITE_URL}/og-image.svg` : '/og-image.svg')
    setMeta('meta[property="og:image"]', 'property', 'og:image', img)
    if (SITE_URL) {
      setMeta('meta[property="og:url"]', 'property', 'og:url', SITE_URL + '/')
      let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
      if (!link) {
        link = document.createElement('link')
        link.rel = 'canonical'
        document.head.appendChild(link)
      }
      link.href = SITE_URL + '/'
    }
  }, [title, description, image])
}
