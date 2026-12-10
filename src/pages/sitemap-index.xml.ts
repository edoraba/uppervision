/**
 * La sitemap, su richiesta: con la fase 2 del CMS le pagine dei lavori non
 * esistono nella build, e @astrojs/sitemap vede solo le pagine prerenderizzate.
 * Qui si elencano le pagine fisse del sito più i lavori pubblicati, letti come
 * li legge il sito (src/lib/contenuti). Pubblicare svuota anche questo
 * indirizzo dalla cache (src/lib/server/lavori/deposito.ts).
 *
 * Solo in produzione (PUBLIC_ENV=prod): altrove 404, come il robots.txt che
 * chiude tutto.
 */
import type { APIRoute } from 'astro';
import { cachePubblica, lavori, percorso, servizi, settori } from '../lib/contenuti';

export const prerender = false;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export const GET: APIRoute = async ({ site }) => {
  if (import.meta.env.PUBLIC_ENV !== 'prod') return new Response(null, { status: 404 });
  const base = site ?? new URL('http://localhost:4321');
  const pagine = [
    percorso.home,
    percorso.lavori,
    percorso.servizi,
    ...servizi().map((s) => percorso.servizio(s.slug)),
    percorso.settori,
    ...settori().map((s) => percorso.settore(s.slug)),
    percorso.studio,
    percorso.contatti,
    percorso.privacy,
    percorso.cookie,
    ...(await lavori()).map((l) => percorso.lavoro(l.slug)),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...new Set(pagine)].map((p) => `  <url><loc>${esc(new URL(p, base).href)}</loc></url>`).join('\n')}
</urlset>
`;
  const headers = new Headers({ 'content-type': 'application/xml; charset=utf-8' });
  cachePubblica(headers);
  return new Response(xml, { headers });
};
