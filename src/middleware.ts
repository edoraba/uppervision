import { defineMiddleware } from 'astro:middleware';
import { verificaOrigine } from './lib/server/auth/origine';
import { leggiSessione } from './lib/server/auth/sessioni';
import { avviaPianificatoreBackup } from './lib/server/backup/pianificatore';
import { avviaRitentativi } from './lib/server/cache';
import { chiusuraOrdinata } from './lib/server/db/client';
import { cmsConfigurato } from './lib/server/env';
import { avviaSemina } from './lib/server/lavori/semina';
import { VETRINA, aperta, spegni } from './lib/vetrina';

/**
 * Middleware unico, in questo ordine:
 *
 * 1. **Vetrina** (PUBLIC_VETRINA=lavori, src/lib/vetrina.ts): lo staging
 *    mostra solo home e lavori. Le altre route on demand rispondono 404 (anche
 *    il preventivo), e nell'HTML di quelle aperte i link verso pagine chiuse
 *    si spengono. Restano accesi il controllo di salute, il pannello e le sue
 *    foto: il pannello è chiuso da password e ai motori, e lo staging serve
 *    proprio a provarlo.
 * 2. **Provenienza**: ogni richiesta che modifica qualcosa deve nascere dal sito
 *    stesso (Sec-Fetch-Site, poi Origin). Qui e non rotta per rotta, così un
 *    modulo nuovo è protetto perché esiste.
 * 3. **Il pannello**: nessuna pagina sotto /admin/ decide da sé se l'accesso
 *    c'è. Lo decide qui, prima che la pagina esista.
 * 4. **Contenuti**: i testi pubblicati dal pannello (fase 3) si caricano
 *    in memoria prima della pagina, così le pagine li leggono in modo
 *    sincrono (src/lib/contenuti/vivi.ts). Una lettura sola finché il
 *    pannello non scrive.
 * 5. **Intestazioni** del pannello: mai indicizzato, mai in cache.
 *
 * Le pagine prerenderizzate passano dritte: in build non c'è database.
 */
const IN_VETRINA = import.meta.env.PUBLIC_VETRINA === VETRINA;
const MODIFICANO = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const APERTE = new Set(['/admin/accedi/']);

// all'avvio del server, una volta: il backup automatico (solo con
// BACKUP_AUTOMATICO=1), i ritentativi degli svuotamenti di cache non riusciti,
// i lavori di partenza (solo con SEMINA_LAVORI, src/lib/server/lavori/semina.ts)
// e la chiusura ordinata del database su SIGTERM
if (import.meta.env.PROD && process.env.DATABASE_URL) {
  avviaPianificatoreBackup();
  avviaRitentativi();
  avviaSemina();
  chiusuraOrdinata();
}

const testo = (corpo: string, status: number) =>
  new Response(corpo, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });

export const onRequest = defineMiddleware(async (ctx, next) => {
  if (ctx.isPrerendered) return next();

  const percorso = ctx.url.pathname;
  const pannello = percorso === '/admin/' || percorso.startsWith('/admin/');

  const filtrata = IN_VETRINA && !pannello && percorso !== '/api/salute/' && !percorso.startsWith('/file/');
  if (filtrata && !aperta(percorso)) {
    return testo('Pagina non trovata', 404);
  }

  if (MODIFICANO.has(ctx.request.method)) {
    const origine = verificaOrigine(ctx.request);
    if (!origine.ok) return testo(`Richiesta rifiutata: ${origine.motivo}`, 403);
  }

  if (pannello) {
    if (!cmsConfigurato()) {
      console.error('[dashboard] spenta: mancano DATABASE_URL o SESSION_SECRET (almeno 32 caratteri)');
      return testo('La dashboard non è disponibile in questo momento.', 503);
    }
    if (!APERTE.has(percorso)) {
      const sessione = await leggiSessione(ctx.cookies);
      if (!sessione) {
        // solo il percorso, mai un URL intero: niente redirect verso altri siti
        const dopo = encodeURIComponent(percorso + ctx.url.search);
        return ctx.redirect(`/admin/accedi/?dopo=${dopo}`, 302);
      }
      ctx.locals.sessione = sessione;
    }
  }

  if (process.env.DATABASE_URL && !percorso.startsWith('/file/') && percorso !== '/api/salute/') {
    const { caricaContenuti } = await import('./lib/server/contenuti/lettura');
    await caricaContenuti();
  }

  const risposta = await next();
  if (filtrata && risposta.headers.get('content-type')?.startsWith('text/html')) {
    // le pagine aperte della vetrina: i link verso quelle chiuse si spengono
    const html = spegni(await risposta.text());
    const intestazioni = new Headers(risposta.headers);
    intestazioni.delete('content-length');
    return new Response(html, { status: risposta.status, statusText: risposta.statusText, headers: intestazioni });
  }
  if (pannello) {
    risposta.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    risposta.headers.set('Cache-Control', 'no-store');
    risposta.headers.set('Referrer-Policy', 'no-referrer');
  }
  return risposta;
});
