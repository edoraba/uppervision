/**
 * I contenuti a struttura fissa come li ha pubblicati il pannello (fase 3,
 * docs/CMS.md): servizi, settori, metodo, strumenti, clienti e squadra.
 *
 * Le pagine li leggono in modo sincrono, dalle stesse funzioni di sempre
 * (src/lib/contenuti): qui c'è solo lo stato in memoria. Lo riempie il
 * middleware prima di ogni pagina su richiesta, con il database
 * (src/lib/server/contenuti/lettura.ts). Senza database, e quindi nella
 * build e nelle pagine statiche, resta vuoto e valgono i testi di src/dati/.
 *
 * Questo file non importa niente del server: lo caricano anche le pagine
 * statiche.
 */
import type { Immagine } from '../../dati/foto';
import type { Metodo, PaginaServizio, PaginaSettore, Strumento } from '../../dati/pagine';

export interface ServizioVivo {
  descrizione: string;
  foto: Immagine | null;
  pagina: PaginaServizio;
}

export interface SettoreVivo {
  foto: Immagine | null;
  pagina: PaginaSettore;
}

export interface Persona {
  id: string;
  nome: string;
  ruolo: string;
  riga: string | null;
  foto: Immagine | null;
  attestato: string | null;
  albo: string | null;
}

export interface Vivi {
  servizi: Map<string, ServizioVivo>;
  settori: Map<string, SettoreVivo>;
  metodo: Metodo | null;
  strumenti: readonly Strumento[] | null;
  clienti: readonly string[] | null;
  squadra: Persona[];
}

let stato: Vivi | null = null;

export const vivi = (): Vivi | null => stato;

export function impostaVivi(v: Vivi | null): void {
  stato = v;
}
