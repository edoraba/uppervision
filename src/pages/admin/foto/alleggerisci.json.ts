/**
 * Rifà con le misure di oggi una foto caricata prima del 22-12-2026, che
 * nell'archivio ha ancora le copie in più. Una per richiesta: la pagina Foto
 * chiama finché ne restano (src/scripts/pannello/alleggerisci.ts).
 */
import type { APIRoute } from 'astro';
import { alleggerisciFoto, ErroreMedia } from '../../../lib/server/media/deposito';
import { fotoCambiate } from '../../../lib/server/media/sito';
import { ipDi } from '../../../lib/server/richiesta';
import { perIlLog } from '../../../lib/server/errori';

export const prerender = false;

const risposta = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export const POST: APIRoute = async (ctx) => {
  if (!ctx.locals.sessione) return risposta({ errore: 'Sessione scaduta: entra di nuovo.' }, 401);
  const modulo = await ctx.request.formData();
  try {
    // l'ultima chiamata, senza id: adesso il sito rilegge le foto
    const id = String(modulo.get('id') ?? '');
    if (!id) {
      await fotoCambiate();
      return risposta({ ok: true });
    }
    return risposta({ tolti: await alleggerisciFoto(id, ipDi(ctx)) });
  } catch (e) {
    if (!(e instanceof ErroreMedia)) console.error('Alleggerire una foto:', perIlLog(e));
    return risposta({ errore: e instanceof ErroreMedia ? e.message : 'Una foto non si è alleggerita: è rimasta com’era.' }, 422);
  }
};
