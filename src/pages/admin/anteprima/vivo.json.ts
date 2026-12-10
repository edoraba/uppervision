/**
 * Anteprima dal vivo: riceve il modulo così com'è (senza salvarlo), lo
 * controlla con lo stesso schema del salvataggio e lo tiene in memoria sotto un
 * gettone (src/lib/server/vivo.ts). Risponde con l'indirizzo dell'anteprima
 * da aprire nel riquadro, o con l'errore da mostrare sopra.
 *
 * Il campo `_vivo` dice di chi è il modulo: `lavoro:<id>`, `servizio:<slug>`,
 * `settore:<slug>`.
 */
import type { APIRoute } from 'astro';
import { schemaDati } from '../../../lib/server/lavori/dati';
import { ErroreLavori, trovaLavoro } from '../../../lib/server/lavori/deposito';
import { leggiModuloLavoro } from '../../../lib/server/lavori/modulo';
import { regoleDi, voce } from '../../../lib/server/contenuti/dati';
import { leggiModuloVoce } from '../../../lib/server/contenuti/modulo';
import { metti } from '../../../lib/server/vivo';

export const prerender = false;

const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export const POST: APIRoute = async ({ request, locals }) => {
  const sessione = locals.sessione;
  if (!sessione) return json({ errore: 'Sessione scaduta: entra di nuovo.' }, 401);
  const modulo = await request.formData();
  const chi = String(modulo.get('_vivo') ?? '');
  const [tipo, id = ''] = chi.split(':');

  try {
    if (tipo === 'lavoro') {
      if (!(await trovaLavoro(id))) return json({ errore: 'Questo lavoro non esiste più.' }, 404);
      const letto = leggiModuloLavoro(modulo);
      const d = schemaDati.safeParse(letto.dati);
      if (!d.success) return json({ errore: d.error.issues[0]?.message ?? 'Dati non validi.' });
      if (!d.data.copertina) return json({ errore: 'Per l’anteprima serve almeno la copertina.' });
      const g = metti(sessione.id, chi, d.data);
      return json({ href: `/admin/anteprima/lavori/${id}/?vivo=${g}` });
    }
    const v = (tipo === 'servizio' || tipo === 'settore') && voce(chi);
    if (v) {
      const d = regoleDi(v).schema.safeParse(leggiModuloVoce(v, modulo));
      if (!d.success) return json({ errore: d.error.issues[0]?.message ?? 'Dati non validi.' });
      const g = metti(sessione.id, chi, d.data);
      return json({ href: `/admin/anteprima/${tipo === 'servizio' ? 'servizi' : 'settori'}/${id}/?vivo=${g}` });
    }
  } catch (e) {
    if (e instanceof ErroreLavori) return json({ errore: e.message });
    throw e;
  }
  return json({ errore: 'Anteprima non disponibile per questo contenuto.' }, 400);
};
