/**
 * I controlli di un contenuto (src/lib/server/controlli/): riceve il modulo
 * così com'è, senza salvarlo, come l'anteprima dal vivo, e risponde con gli
 * errori e gli avvisi da mostrare nella scheda "Controlli". Il campo `_vivo`
 * dice di chi è il modulo.
 */
import type { APIRoute } from 'astro';
import { esaminaModulo } from '../../lib/server/controlli/raccolta';

export const prerender = false;

const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export const POST: APIRoute = async ({ request, locals }) => {
  // l'accesso lo decide il middleware; qui serve per rispondere in JSON
  if (!locals.sessione) return json({ errore: 'Sessione scaduta: entra di nuovo.' }, 401);
  const modulo = await request.formData();
  const esito = await esaminaModulo(String(modulo.get('_vivo') ?? ''), modulo);
  return esito ? json(esito) : json({ errore: 'Controlli non disponibili per questo contenuto.' }, 400);
};
