/**
 * I controlli della dashboard (22-12-2026), portati dal modulo Content di
 * redergo-hub: stessi gruppi e stesso modo di leggerli, con le regole di
 * questo sito. Qui stanno solo i tipi e i nomi, che usano sia il server
 * (src/lib/server/controlli/) sia il pannello nel browser
 * (src/scripts/pannello/controlli.ts).
 *
 * Un controllo consiglia, non decide: solo quelli con `blocca` impediscono di
 * pubblicare, e sono gli stessi che il deposito controlla al salvataggio.
 */
export type Gruppo = 'pubblicare' | 'link' | 'immagini' | 'ricerca' | 'ai' | 'stile' | 'social' | 'casa';
export type Livello = 'errore' | 'avviso' | 'ok';

/** Dove si sistema: un campo del modulo, una sezione dell'editor o un'altra pagina della dashboard. */
export interface Dove {
  /** il `name` del campo nel modulo */
  campo?: string;
  /** quale, se il campo si ripete (righe di Righe.astro), da 0 */
  indice?: number;
  /** la posizione del blocco nel documento dell'editor, da 0 */
  blocco?: number;
  href?: string;
}

export interface Controllo {
  id: string;
  gruppo: Gruppo;
  livello: Livello;
  messaggio: string;
  dettaglio?: string | undefined;
  dove: Dove;
  /** finché c'è, non si pubblica */
  blocca?: boolean;
}

export interface EsitoControlli {
  risultati: Controllo[];
  errori: number;
  avvisi: number;
  /** ci sono link che il server sta ancora provando */
  inAttesa: boolean;
}

export const NOMI_GRUPPI: Record<Gruppo, string> = {
  pubblicare: 'Per pubblicare',
  link: 'Link',
  immagini: 'Immagini',
  ricerca: 'Motori di ricerca',
  ai: 'Risposte delle AI',
  stile: 'Stile di scrittura',
  social: 'Social',
  casa: 'Regole della casa',
};
export const GRUPPI = Object.keys(NOMI_GRUPPI) as Gruppo[];
