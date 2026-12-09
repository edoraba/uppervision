import { cp, readFile, writeFile } from 'node:fs/promises';
import { defineConfig } from 'astro/config';
import type { AstroIntegration } from 'astro';
import node from '@astrojs/node';
import sitemap from '@astrojs/sitemap';

// SITE_URL e' l'indirizzo pubblico del sito; in locale vale il server di sviluppo.
// PUBLIC_ENV vale 'prod' solo nella build di produzione: e' quello che
// accende indicizzazione e sitemap. Lo staging resta chiuso ai motori.
const SITE = process.env.SITE_URL ?? 'http://localhost:4321';
const PROD = process.env.PUBLIC_ENV === 'prod';

/**
 * Anteprima del concept, TEMPORANEA. Finche' le pagine vere non esistono, la
 * home della build e' la Cornice del lab (docs/CONCEPT.md): a fine build
 * prove/cornice.html prende il posto del segnaposto, con la pagina lavoro e i
 * loro file, senza la barra del lab. Sempre noindex, anche con PUBLIC_ENV=prod.
 * Il dev server resta sul segnaposto: il lab si guarda col suo server.
 * Si toglie quando arriva la home vera.
 */
const FILE_LAB = ['comune.css', 'cornice.css', 'cornice.js', 'lab.js', 'lavori.js', 'marchio.js', 'otturatore.js', 'lavoro.js', 'vendor'];

function anteprimaCornice(): AstroIntegration {
  let prove: URL;
  let client: URL;
  const pagina = (html: string, titolo: string) =>
    html
      .replace(/<title>[^<]*<\/title>/, `<title>${titolo}</title>\n<meta name="robots" content="noindex, nofollow" />`)
      .replace(/<nav class="lab"[\s\S]*?<\/nav>\s*/, '')
      .replaceAll('href="cornice.html', 'href="/');
  return {
    name: 'anteprima-cornice',
    hooks: {
      'astro:config:done': ({ config }) => {
        prove = new URL('prove/', config.root);
        client = config.build.client;
      },
      'astro:build:done': async () => {
        for (const f of FILE_LAB) await cp(new URL(f, prove), new URL(f, client), { recursive: true });
        const casa = await readFile(new URL('cornice.html', prove), 'utf8');
        await writeFile(new URL('index.html', client), pagina(casa, 'Uppervision | Anteprima'));
        const lavoro = await readFile(new URL('lavoro.html', prove), 'utf8');
        await writeFile(new URL('lavoro.html', client), pagina(lavoro, 'Lavoro | Uppervision'));
      },
    },
  };
}

/**
 * Statico dove il contenuto non cambia, dinamico dove cambia (stesso
 * principio di ecole-universitaire, vedi docs/ARCHITETTURA.md).
 *
 * output 'static' piu' adapter Node: la build prerenderizza tutto, e solo le
 * route che dichiarano `export const prerender = false` restano on demand.
 * Oggi on demand c'e' solo /api/salute; domani le pagine che leggono dal
 * mini CMS (lavori, testi e media modificabili) e il pannello /admin/.
 * Un solo processo serve entrambe le cose.
 */
export default defineConfig({
  site: SITE,
  output: 'static',
  adapter: node({ mode: 'standalone' }),
  integrations: [...(PROD ? [sitemap()] : []), anteprimaCornice()],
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
