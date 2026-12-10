import { defineMiddleware } from 'astro:middleware';

/**
 * Vetrina (PUBLIC_VETRINA=home, vedi src/integrazioni/vetrina.ts): le route on
 * demand restano spente, tranne il controllo di salute del deploy. Così anche
 * il modulo del preventivo non risponde mentre lo staging mostra solo la home.
 */
const VETRINA = import.meta.env.PUBLIC_VETRINA === 'home';

export const onRequest = defineMiddleware((ctx, next) => {
  if (VETRINA && !ctx.isPrerendered && ctx.url.pathname !== '/api/salute/') {
    return new Response('Pagina non trovata', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
  return next();
});
