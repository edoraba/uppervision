/**
 * Che cosa mostra l'anteprima di una voce: i dati del modulo non ancora
 * salvato (con il gettone di `?vivo=`, src/lib/server/vivo.ts) o la bozza.
 * Una risposta al posto dei dati vuol dire che la pagina non si può mostrare.
 */
import { prendi } from '../vivo';
import { regoleDi, type Voce } from './dati';
import { leggiVoce } from './deposito';

const no = (testo: string, status: number) => new Response(testo, { status, headers: { 'content-type': 'text/plain; charset=utf-8' } });

export async function bozzaDaMostrare<T>(v: Voce, gettone: string | null, sessione: string): Promise<{ dati: T; stato: string; vivo: boolean } | Response> {
  const salvato = await leggiVoce(v);
  const vivi = gettone ? prendi(sessione, v.chiave, gettone) : undefined;
  if (gettone && !vivi) return no('Anteprima scaduta: modifica un campo per aggiornarla.', 410);
  const d = regoleDi(v).schema.safeParse(vivi ?? salvato.bozza);
  if (!d.success) return no('La bozza non si apre: salvala di nuovo dalla dashboard.', 409);
  const uguale = salvato.daPartenza || (salvato.pubblicato && JSON.stringify(salvato.pubblicato) === JSON.stringify(salvato.bozza));
  return { dati: d.data as T, stato: uguale ? 'della versione pubblicata.' : 'della bozza: il sito mostra ancora la versione di prima.', vivo: Boolean(vivi) };
}
