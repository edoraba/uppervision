/**
 * Vetrina: lo staging mostra al cliente solo una parte del sito.
 *
 * Dal 10-12-2026 (fase 2 del CMS) la parte aperta è la home più i lavori:
 * l'indice e la pagina di ogni lavoro, che il cliente pubblica dal pannello.
 * Dal 21-12-2026 anche Studio. Servizi, settori, contatti e le pagine legali
 * restano chiuse.
 *
 * Si accende con PUBLIC_VETRINA=lavori nella build (deploy/staging.sh) e
 * lavora in due punti con le stesse regole, quelle di questo file:
 * - a fine build (src/integrazioni/vetrina.ts) le pagine statiche chiuse si
 *   cancellano da dist/client, e in 404 e 500 i link chiusi si spengono;
 * - a ogni richiesta (src/middleware.ts) le route on demand chiuse rispondono
 *   404, e nell'HTML di quelle aperte i link chiusi si spengono.
 * Un link spento ha lo stesso aspetto e nessun href. Resta il salto al
 * contenuto, per chi usa la tastiera.
 */

export const VETRINA = 'lavori';

/** Le pagine aperte: la home, Studio, l'indice dei lavori e ogni lavoro. */
export const aperta = (percorso: string): boolean =>
  percorso === '/' ||
  percorso === '/studio/' ||
  percorso === '/lavori/' ||
  /^\/lavori\/[a-z0-9]+(?:-[a-z0-9]+)*\/$/.test(percorso);

// un indirizzo di pagina interno: comincia e finisce con lo slash
const PAGINA = String.raw`/(?:[a-z0-9][a-z0-9/-]*/)?`;
const HREF = new RegExp(String.raw`href="(${PAGINA})(#[^"]*)?"`, 'g');
const IN_JSON = new RegExp(String.raw`&quot;(${PAGINA})&quot;`, 'g');
const ANCORA = /href="#[^"]*"/g;
// l'unica ancora ammessa: il salto al contenuto
const SALTO = 'href="#contenuto"';
const AZIONE = new RegExp(String.raw`(?:action|formaction)="(${PAGINA})"`, 'g');

/** L'HTML con i link verso pagine chiuse spenti. */
export function spegni(html: string): string {
  return html
    .replace(HREF, (tutto, p: string, ancora?: string) => (aperta(p) && !ancora ? tutto : 'data-vetrina'))
    .replace(ANCORA, (a) => (a === SALTO ? a : 'data-vetrina'))
    .replace(IN_JSON, (tutto, p: string) => (aperta(p) ? tutto : '&quot;&quot;'))
    .replace(AZIONE, (tutto, p: string) => (aperta(p) ? tutto : 'data-vetrina'))
    .replace('</head>', '<style>a[data-vetrina]{cursor:default}</style></head>');
}

/** Il primo collegamento a una pagina chiusa rimasto nell'HTML, o null. */
export function collegamentoChiuso(html: string): string | null {
  for (const re of [HREF, IN_JSON, AZIONE]) {
    for (const m of html.matchAll(new RegExp(re.source, 'g'))) {
      if (!aperta(m[1]!) || (re === HREF && m[2])) return m[0];
    }
  }
  const ancora = (html.match(ANCORA) ?? []).find((a) => a !== SALTO);
  return ancora ?? null;
}
