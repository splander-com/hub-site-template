// robots.txt, generated from site.config.json. It names the sitemap, and shuts the
// whole site while "noindex" is true (until the owner presses Go live).
import type { APIRoute } from 'astro';
import { site } from '../lib/site';
import { absolute } from '../lib/url';

export const GET: APIRoute = () => {
  const lines = ['User-agent: *', site.noindex ? 'Disallow: /' : 'Allow: /', '', `Sitemap: ${absolute('/sitemap-index.xml')}`, ''];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
