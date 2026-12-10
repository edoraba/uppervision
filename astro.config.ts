import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import vetrina from './src/integrazioni/vetrina';

// SITE_URL e' l'indirizzo pubblico del sito; in locale vale il server di sviluppo.
// PUBLIC_ENV vale 'prod' solo nella build di produzione: e' quello che
// accende indicizzazione e sitemap (src/pages/sitemap-index.xml.ts, su richiesta
// perché elenca i lavori del CMS). Lo staging resta chiuso ai motori.
const SITE = process.env.SITE_URL ?? 'http://localhost:4321';

/**
 * Statico dove il contenuto non cambia, dinamico dove cambia (stesso
 * principio di ecole-universitaire, vedi docs/ARCHITETTURA.md).
 *
 * output 'static' piu' adapter Node: la build prerenderizza tutto, e solo le
 * route che dichiarano `export const prerender = false` restano on demand.
 * On demand: /api/salute, /api/preventivo, il pannello /admin/ e /file/ (le
 * foto caricate). Dalla fase 2 del CMS anche le pagine che mostrano i lavori:
 * home, lavori, servizi, settori e la sitemap.
 * Un solo processo serve entrambe le cose.
 */
export default defineConfig({
  site: SITE,
  output: 'static',
  // 120 MB a richiesta: cinque foto da 20 MB per volta nel pannello, con margine.
  // Il valore di fabbrica dell'adapter è 1 GB.
  adapter: node({ mode: 'standalone', bodySizeLimit: 120 * 1024 * 1024 }),
  // Il controllo d'origine di Astro confronta l'Origin con l'URL della richiesta,
  // che dietro Traefik è http mentre il browser dice https: rifiuterebbe ogni
  // modulo. Lo fa src/middleware.ts, con Sec-Fetch-Site (come ecole-universitaire).
  security: { checkOrigin: false },
  // vetrina: con PUBLIC_VETRINA=lavori lo staging mostra solo home e lavori (src/lib/vetrina.ts)
  integrations: [vetrina()],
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
