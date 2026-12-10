import { defineMiddleware } from 'astro:middleware';
import { verificaOrigine } from './lib/server/auth/origine';
import { leggiSessione } from './lib/server/auth/sessioni';
import { avviaPianificatoreBackup } from './lib/server/backup/pianificatore';
import { chiusuraOrdinata } from './lib/server/db/client';
import { cmsConfigurato } from './lib/server/env';

/**
 * Middleware unico, in questo ordine:
 *
 * 1. **Vetrina** (PUBLIC_VETRINA=home, src/integrazioni/vetrina.ts): le route on
 *    demand del sito restano spente, così anche il preventivo non risponde
 *    mentre lo staging mostra solo la home. Restano accesi il controllo di
 *    salute, il pannello e le sue foto: il pannello è chiuso da password e ai
 *    motori, e lo staging serve proprio a provarlo.
 * 2. **Provenienza**: ogni richiesta che modifica qualcosa deve nascere dal sito
 *    stesso (Sec-Fetch-Site, poi Origin). Qui e non rotta per rotta, così un
 *    modulo nuovo è protetto perché esiste.
 * 3. **Il pannello**: nessuna pagina sotto /admin/ decide da sé se l'accesso
 *    c'è. Lo decide qui, prima che la pagina esista.
 * 4. **Intestazioni** del pannello: mai indicizzato, mai in cache.
 *
 * Le pagine prerenderizzate passano dritte: in build non c'è database.
 */
const VETRINA = import.meta.env.PUBLIC_VETRINA === 'home';
const MODIFICANO = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const APERTE = new Set(['/admin/accedi/']);

// all'avvio del server, una volta: il backup automatico (solo con
// BACKUP_AUTOMATICO=1) e la chiusura ordinata del database su SIGTERM
if (import.meta.env.PROD && process.env.DATABASE_URL) {
  avviaPianificatoreBackup();
  chiusuraOrdinata();
}

const testo = (corpo: string, status: number) =>
  new Response(corpo, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });

export const onRequest = defineMiddleware(async (ctx, next) => {
  if (ctx.isPrerendered) return next();

  const percorso = ctx.url.pathname;
  const pannello = percorso === '/admin/' || percorso.startsWith('/admin/');

  if (VETRINA && !pannello && percorso !== '/api/salute/' && !percorso.startsWith('/file/')) {
    return testo('Pagina non trovata', 404);
  }

  if (MODIFICANO.has(ctx.request.method)) {
    const origine = verificaOrigine(ctx.request);
    if (!origine.ok) return testo(`Richiesta rifiutata: ${origine.motivo}`, 403);
  }

  if (pannello) {
    if (!cmsConfigurato()) {
      return testo('Il pannello non è ancora acceso su questo server: mancano DATABASE_URL o SESSION_SECRET.', 503);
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

  const risposta = await next();
  if (pannello) {
    risposta.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    risposta.headers.set('Cache-Control', 'no-store');
    risposta.headers.set('Referrer-Policy', 'no-referrer');
  }
  return risposta;
});
