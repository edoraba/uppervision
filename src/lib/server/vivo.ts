/**
 * L'anteprima dal vivo della dashboard: i dati del modulo non ancora salvati,
 * tenuti in memoria per pochi minuti sotto un gettone. Il riquadro
 * dell'anteprima chiede la pagina con `?vivo=<gettone>` e la pagina usa questi
 * dati al posto della bozza salvata. Niente database: è uno stato di un
 * momento, e il sito gira in un container solo.
 *
 * Ogni gettone vale solo per la sessione che l'ha creato e per il contenuto
 * per cui è nato. Ne restano tre per sessione e contenuto: chi scrive in fretta
 * ne crea uno nuovo mentre il riquadro sta ancora caricando quello di prima.
 */
import { randomBytes } from 'node:crypto';
import type { DatiFoto } from './media/deposito';

const DURATA = 30 * 60 * 1000;
const MASSIMO = 200;
const PER_CONTENUTO = 3;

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
  const miei = [...gettoni].filter(([, v]) => v.sessione === sessione && v.chiave === chiave).map(([g]) => g);
  for (const g of miei.slice(0, Math.max(0, miei.length - PER_CONTENUTO + 1))) gettoni.delete(g);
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

/** Una foto con il taglio e il testo alternativo non ancora salvati. */
export interface FotoViva extends DatiFoto {
  id: string;
}

/**
 * La scheda di una foto mostra la pagina in cui la foto è usata: l'indirizzo
 * dell'anteprima porta `?foto=<id>.<gettone>` e la pagina la disegna con
 * questi dati al posto di quelli salvati.
 */
export const conFoto = (href: string, id: string, gettone: string) => `${href}?foto=${id}.${gettone}`;
export function fotoViva(url: URL, sessione: string): FotoViva | undefined {
  const [id = '', gettone = ''] = (url.searchParams.get('foto') ?? '').split('.');
  const dati = id && gettone ? (prendi(sessione, `foto:${id}`, gettone) as DatiFoto | undefined) : undefined;
  return dati && { id, ...dati };
}
