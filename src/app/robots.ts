import type {MetadataRoute} from 'next'
import {SITE_URL} from '@/lib/constants'

// File khusus Next.js -- otomatis di-serve di /robots.txt, dan otomatis ikut
// nilai SITE_URL dari .env (tidak perlu hardcode domain manual seperti file statis).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/studio', '/api'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
