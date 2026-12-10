import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import sitemap from '@astrojs/sitemap';
import vetrina from './src/integrazioni/vetrina';

// SITE_URL e' l'indirizzo pubblico del sito; in locale vale il server di sviluppo.
// PUBLIC_ENV vale 'prod' solo nella build di produzione: e' quello che
// accende indicizzazione e sitemap. Lo staging resta chiuso ai motori.
const SITE = process.env.SITE_URL ?? 'http://localhost:4321';
const PROD = process.env.PUBLIC_ENV === 'prod';

/**
 * Statico dove il contenuto non cambia, dinamico dove cambia (stesso
 * principio di ecole-universitaire, vedi docs/ARCHITETTURA.md).
 *
 * output 'static' piu' adapter Node: la build prerenderizza tutto, e solo le
 * route che dichiarano `export const prerender = false` restano on demand.
 * Oggi on demand ci sono solo /api/salute e /api/preventivo; domani le pagine che leggono dal
 * mini CMS (lavori, testi e media modificabili) e il pannello /admin/.
 * Un solo processo serve entrambe le cose.
 */
export default defineConfig({
  site: SITE,
  output: 'static',
  adapter: node({ mode: 'standalone' }),
  // vetrina: con PUBLIC_VETRINA=home la build tiene solo la home (staging per il cliente)
  integrations: [...(PROD ? [sitemap()] : []), vetrina()],
  // Slash finale ovunque: un solo indirizzo per pagina, canonical coerenti,
  // e la mappa dei redirect dal vecchio Wix si scrive una volta sola.
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  image: { responsiveStyles: true },
  vite: {
    // assetsInlineLimit 0: Astro mette inline gli script piccoli, e la CSP
    // (script-src 'self') blocca ogni script inline. Lezione di piana.
    build: { cssMinify: 'lightningcss', assetsInlineLimit: 0 },
  },
});
