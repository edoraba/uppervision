import type { APIRoute } from 'astro';

// In produzione si apre tutto e si indica la sitemap; in ogni altro ambiente
// si chiude tutto.
export const GET: APIRoute = ({ site }) => {
  const prod = import.meta.env.PUBLIC_ENV === 'prod';
  const corpo = prod
    ? `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${new URL('sitemap-index.xml', site).href}\n`
    : `User-agent: *\nDisallow: /\n`;
  return new Response(corpo, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
};
