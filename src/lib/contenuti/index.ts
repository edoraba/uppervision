/**
 * Livello unico dei contenuti (docs/ARCHITETTURA.md). Le pagine leggono SOLO
 * da qui.
 *
 * I lavori arrivano dal CMS (fase 2, docs/CMS.md): con `DATABASE_URL` si
 * leggono i pubblicati dal database, senza si usano i lavori di prova di
 * src/dati/catalogo.ts (in locale e nella build, che gira senza database).
 * Per questo le funzioni dei lavori sono asincrone, e le pagine che le usano
 * sono su richiesta, in cache (`cachePubblica`).
 *
 * I testi di servizi, settori, metodo e studio, e la squadra, arrivano dal
 * CMS con la fase 3, ma le funzioni restano sincrone: il middleware carica
 * prima della pagina quello che il pannello ha pubblicato (src/lib/contenuti/vivi.ts),
 * e dove non c'è valgono i testi di src/dati/. Nomi, accento e riga breve di
 * servizi e settori restano nel codice: stanno nel menu di ogni pagina,
 * anche delle statiche.
 */
import { FAMIGLIE, LAVORI, SERVIZI, SETTORI, type Famiglia, type Lavoro, type Servizio, type Settore } from '../../dati/catalogo';
import { CLIENTI, STUDIO } from '../../dati/studio';
import { SFERE, fileSfera, type Sfera } from '../../dati/sfere';
import {
  METODO, PAGINE_SERVIZI, PAGINE_SETTORI, STRUMENTI, type Domanda, type Metodo, type PaginaServizio, type PaginaSettore, type Strumento,
} from '../../dati/pagine';
import { vivi, type Persona } from './vivi';
import { ESEMPI } from '../../dati/esempi';
import { FOTO, altDi, misure, sorgenti, type ChiaveFoto } from '../../dati/foto';
import { inHtml, type MisuraFoto } from '../corpo/documento';
import { CAMPI_SCHEDA } from '../server/lavori/dati';

export type { Sfera, Domanda, Famiglia, Lavoro, Metodo, PaginaServizio, PaginaSettore, Persona, Servizio, Settore, Strumento };
export { FAMIGLIE, STUDIO };

import { percorso } from '../percorsi';
export { percorso };

const dalDatabase = () => Boolean(process.env.DATABASE_URL);

/**
 * La foto del piede, su ogni pagina (anche le statiche): per questo non legge
 * dal database ma dai dati di prova. Diventa un'impostazione del pannello con
 * la fase 3.
 */
export const scattoDelPiede = (): Lavoro => LAVORI.find((l) => l.slug === 'laguna') ?? LAVORI[0]!;

/**
 * Senza database i lavori di prova prendono il contenuto degli esempi
 * (src/dati/esempi.ts): nei documenti gli id dei media sono chiavi Wix.
 */
const fotoWix = (id: string, misura: MisuraFoto, quante: number) => {
  if (!(id in FOTO)) return null;
  const k = id as ChiaveFoto;
  return { ...sorgenti(k, misura === 'colonna' || quante > 1 ? 1600 : 2400), ...misure(k), alt: altDi(k), fuoco: undefined };
};
let diProva: Lavoro[] | null = null;
function lavoriDiProva(): Lavoro[] {
  diProva ??= LAVORI.map((l) => {
    const e = ESEMPI[l.slug];
    if (!e) return l;
    return {
      ...l,
      anno: e.anno,
      galleria: e.galleria,
      corpo: inHtml(e.corpo, fotoWix) || null,
      scheda: CAMPI_SCHEDA.flatMap((c) => (e.scheda[c.chiave] ? [{ titolo: c.titolo, valore: e.scheda[c.chiave]! }] : [])),
    };
  });
  return diProva;
}

/** I lavori pubblicati, nell'ordine dell'indice. */
export async function lavori(): Promise<Lavoro[]> {
  if (!dalDatabase()) return lavoriDiProva();
  // import dinamico: le pagine statiche non caricano il codice del database
  const { lavoriPubblicati } = await import('../server/lavori/lettura');
  return lavoriPubblicati();
}
export const lavoro = async (slug: string) => (await lavori()).find((l) => l.slug === slug);
/**
 * I tre lavori in apertura. Ognuno scelto dal pannello sta nella sua
 * posizione; le posizioni libere prendono i primi lavori dell'indice, così la
 * cornice ne mostra sempre tre (o tutti, se sono meno).
 */
export async function lavoriInCornice(): Promise<Lavoro[]> {
  const tutti = await lavori();
  const liberi = tutti.filter((l) => !l.cornice);
  const posti = [1, 2, 3].map((n) => tutti.find((l) => l.cornice === n) ?? liberi.shift());
  return posti.filter((l): l is Lavoro => Boolean(l));
}

/** Il servizio con descrizione e foto pubblicate dal pannello, se ci sono. */
function servizioVivo(s: Servizio): Servizio {
  const v = vivi()?.servizi.get(s.slug);
  return v ? { ...s, descrizione: v.descrizione, foto: v.foto ?? s.foto } : s;
}
function settoreVivo(s: Settore): Settore {
  const v = vivi()?.settori.get(s.slug);
  return v?.foto ? { ...s, foto: v.foto } : s;
}

export const servizi = (): Servizio[] => SERVIZI.map(servizioVivo);
export const servizio = (slug: string) => servizi().find((s) => s.slug === slug);
export const serviziPerFamiglia = (f: Famiglia) => servizi().filter((s) => s.famiglia === f);

export const settori = (): Settore[] => SETTORI.map(settoreVivo);
export const settore = (slug: string) => settori().find((s) => s.slug === slug);

export const paginaServizio = (slug: string): PaginaServizio => vivi()?.servizi.get(slug)?.pagina ?? PAGINE_SERVIZI[slug]!;
export const paginaSettore = (slug: string): PaginaSettore => vivi()?.settori.get(slug)?.pagina ?? PAGINE_SETTORI[slug]!;
/** Le quattro fasi del metodo e cosa si consegna: home e Studio. */
export const metodo = (): Metodo => vivi()?.metodo ?? METODO;
export const strumenti = (): readonly Strumento[] => vivi()?.strumenti ?? STRUMENTI;
/** Le persone della squadra visibili, in ordine. Senza database nessuna: la squadra la scrive il cliente. */
export const squadra = (): Persona[] => vivi()?.squadra ?? [];
export const lavoriDelServizio = async (slug: string) => (await lavori()).filter((l) => l.servizio === slug);
export const lavoriDelSettore = async (slug: string) => (await lavori()).filter((l) => l.settore === slug);
/** Panorami sferici della home (segnaposto da Wikimedia finché non arrivano quelli del cliente). */
export const sfere = (): Sfera[] => SFERE;
export { fileSfera };
/** Clienti citabili: SOLO con il loro permesso (docs/PAGINE.md). Da confermare. */
export const clienti = (): readonly string[] => vivi()?.clienti ?? CLIENTI;

/** Testo con l'accento in corsivo: "Fotogrammetria <em>e topografia</em>". */
export const titoloServizio = (s: Servizio) => `${s.titolo} <em>${s.accento}</em>`;
export const nomeServizio = (s: Servizio) => `${s.titolo} ${s.accento}`;

/** Navigazione principale, la stessa per testata, menu e piede. */
export function navigazione() {
  return [
    { chiave: 'lavori', titolo: 'Lavori', href: percorso.lavori, frase: 'Luoghi visti dal cielo e da terra' },
    { chiave: 'servizi', titolo: 'Servizi', href: percorso.servizi, frase: 'Cinque modi di guardare un luogo' },
    { chiave: 'settori', titolo: 'Settori', href: percorso.settori, frase: 'Per chi lavoriamo' },
    { chiave: 'studio', titolo: 'Studio', href: percorso.studio, frase: `Architetti e piloti, dal ${STUDIO.fondazione}` },
    { chiave: 'contatti', titolo: 'Contatti', href: percorso.contatti, frase: 'Raccontateci il luogo' },
  ] as const;
}

const pad = (n: number) => String(n).padStart(2, '0');
export const due = pad;

/**
 * Le intestazioni delle pagine che leggono dal CMS: la cache di Cloudflare le
 * tiene un giorno e le serve vecchie per una settimana mentre le rinnova;
 * pubblicare le svuota (src/lib/server/cache.ts). Il browser invece chiede
 * sempre (max-age=0), così vede la versione nuova appena Cloudflare ce l'ha.
 */
export function cachePubblica(headers: Headers): void {
  headers.set('Cache-Control', 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800');
}
