/**
 * Caricare una foto senza lasciare la pagina, dal selettore delle schede e
 * dalla pagina Foto: una per richiesta, risponde con quello che serve per
 * mostrarla e sceglierla. Il middleware ha già controllato sessione e origine.
 */
import type { APIRoute } from 'astro';
import { caricaFoto, ErroreMedia, miniatura } from '../../../lib/server/media/deposito';
import { ipDi } from '../../../lib/server/richiesta';
import { perIlLog } from '../../../lib/server/errori';

export const prerender = false;

const risposta = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

export const POST: APIRoute = async (ctx) => {
  let modulo: FormData;
  try {
    modulo = await ctx.request.formData();
  } catch {
    return risposta({ errore: 'Richiesta non valida.' }, 400);
  }
  const file = modulo.get('foto');
  if (!(file instanceof File) || file.size === 0) return risposta({ errore: 'Nessuna foto.' }, 400);
  try {
    const { media: m, riusata } = await caricaFoto(file, ipDi(ctx));
    return risposta({
      riusata,
      byte: m.byte,
      foto: { id: m.id, mini: miniatura(m), alt: m.testoAlternativo ?? '', nome: m.nomeOriginale, w: m.larghezza, h: m.altezza },
    });
  } catch (e) {
    if (e instanceof ErroreMedia) return risposta({ errore: `${file.name}: ${e.message}` }, 422);
    console.error('Caricamento foto dal selettore:', perIlLog(e));
    return risposta({ errore: `${file.name}: non è stato possibile caricarla.` }, 500);
  }
};
