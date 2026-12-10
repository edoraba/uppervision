/**
 * L'anteprima dal vivo della dashboard: i dati del modulo non ancora salvati,
 * tenuti in memoria per pochi minuti sotto un gettone. Il riquadro
 * dell'anteprima chiede la pagina con `?vivo=<gettone>` e la pagina usa questi
 * dati al posto della bozza salvata. Niente database: è uno stato di un
 * momento, e il sito gira in un container solo.
 *
 * Ogni gettone vale solo per la sessione che l'ha creato e per il contenuto
 * per cui è nato; ne resta uno per sessione e contenuto (l'ultimo).
 */
import { randomBytes } from 'node:crypto';

const DURATA = 30 * 60 * 1000;
const MASSIMO = 200;

interface Voce {
  sessione: string;
  chiave: string;
  dati: unknown;
  scade: number;
}

const gettoni = new Map<string, Voce>();

function pulisci(ora: number) {
  for (const [g, v] of gettoni) if (v.scade < ora) gettoni.delete(g);
  // in fondo i più vecchi: una Map tiene l'ordine di inserimento
  while (gettoni.size > MASSIMO) gettoni.delete(gettoni.keys().next().value!);
}

export function metti(sessione: string, chiave: string, dati: unknown): string {
  const ora = Date.now();
  for (const [g, v] of gettoni) if (v.sessione === sessione && v.chiave === chiave) gettoni.delete(g);
  const g = randomBytes(16).toString('base64url');
  gettoni.set(g, { sessione, chiave, dati, scade: ora + DURATA });
  pulisci(ora);
  return g;
}

export function prendi(sessione: string, chiave: string, gettone: string): unknown {
  const v = gettoni.get(gettone);
  if (!v || v.sessione !== sessione || v.chiave !== chiave || v.scade < Date.now()) return undefined;
  return v.dati;
}
