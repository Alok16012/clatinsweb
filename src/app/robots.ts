import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

// Search engines and AI assistants (GPTBot, ClaudeBot, PerplexityBot, Google-Extended…)
// all fall under "*": the public site is open, the admin, APIs and customer documents are not.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/d/'] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
