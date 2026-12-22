import type { APIRoute } from 'astro';
import { archivio, chiaveValida } from './archivio';

/**
 * Serve i file caricati dal pannello (da ecole-universitaire). Il bucket è
 * privato e senza dominio suo: le foto passano da qui, e Cloudflare davanti le
 * tiene in cache come file statici. `immutable` vale perché la chiave contiene
 * l'impronta del contenuto: un file diverso è un indirizzo diverso.
 *
 * PERCHÉ UNA ROTTA PER FORMATO (src/pages/file/[...chiave].avif.ts e sorelle):
 * con `trailingSlash: 'always'` Astro risponde 404 a ogni indirizzo senza barra
 * finale, tranne alle rotte il cui nome ha un'estensione. Una rotta unica
 * `[...chiave].ts` non serviva nessuna foto (visto provando il pannello il
 * 10-12-2026).
 *
 * Una foto alleggerita (./deposito.ts) ha meno file di prima: a un indirizzo
 * che non c'è più risponde la foto grande, così una pagina rimasta in cache non
 * mostra buchi.
 *
 * Solo `media/`: i backup stanno nello stesso archivio sotto `backup/` e da
 * qui non devono uscire mai.
 */
export function serviFormato(estensione: 'avif' | 'webp' | 'jpg'): APIRoute {
  return async ({ params }) => {
    const chiave = `${params.chiave ?? ''}.${estensione}`;
    if (!chiave.startsWith('media/') || !chiaveValida(chiave)) return new Response('Non trovato', { status: 404 });

    const base = /^media\/[0-9a-f]{20}(?=(-\d+)?\.\w+$)/.exec(chiave)?.[0];
    const file = (await archivio().leggi(chiave)) ?? (base && chiave !== `${base}.webp` ? await archivio().leggi(`${base}.webp`) : null);
    if (!file) return new Response('Non trovato', { status: 404 });

    return new Response(new Uint8Array(file.contenuto), {
      headers: {
        'content-type': file.mime,
        'content-length': String(file.contenuto.byteLength),
        'cache-control': 'public, max-age=31536000, immutable',
        // il browser non indovina il tipo: un file letto come HTML sarebbe uno XSS
        'x-content-type-options': 'nosniff',
        'content-disposition': 'inline',
      },
    });
  };
}
