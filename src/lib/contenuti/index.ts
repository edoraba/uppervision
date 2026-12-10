/**
 * Livello unico dei contenuti (docs/ARCHITETTURA.md). Le pagine leggono SOLO
 * da qui.
 *
 * I lavori arrivano dal CMS (fase 2, docs/CMS.md): con `DATABASE_URL` si
 * leggono i pubblicati dal database, senza si usano i lavori di prova di
 * src/dati/catalogo.ts (in locale e nella build, che gira senza database).
 * Per questo le funzioni dei lavori sono asincrone, e le pagine che le usano
 * sono su richiesta, in cache (`cachePubblica`). Servizi, settori, metodo e
 * studio arrivano dal CMS con la fase 3: oggi restano nei file.
 */
import { FAMIGLIE, LAVORI, SERVIZI, SETTORI, type Famiglia, type Lavoro, type Servizio, type Settore } from '../../dati/catalogo';
import { CLIENTI, STUDIO } from '../../dati/studio';
import { SFERE, fileSfera, type Sfera } from '../../dati/sfere';
import { METODO, PAGINE_SERVIZI, PAGINE_SETTORI, STRUMENTI, type Domanda, type PaginaServizio, type PaginaSettore } from '../../dati/pagine';

export type { Sfera, Domanda, Famiglia, Lavoro, PaginaServizio, PaginaSettore, Servizio, Settore };
export { FAMIGLIE, METODO, STRUMENTI, STUDIO };

import { percorso } from '../percorsi';
export { percorso };

const dalDatabase = () => Boolean(process.env.DATABASE_URL);

/**
 * La foto del piede, su ogni pagina (anche le statiche): per questo non legge
 * dal database ma dai dati di prova. Diventa un'impostazione del pannello con
 * la fase 3.
 */
export const scattoDelPiede = (): Lavoro => LAVORI.find((l) => l.slug === 'laguna') ?? LAVORI[0]!;

/** I lavori pubblicati, nell'ordine dell'indice. */
export async function lavori(): Promise<Lavoro[]> {
  if (!dalDatabase()) return LAVORI;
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

export const servizi = (): Servizio[] => SERVIZI;
export const servizio = (slug: string) => SERVIZI.find((s) => s.slug === slug);
export const serviziPerFamiglia = (f: Famiglia) => SERVIZI.filter((s) => s.famiglia === f);

export const settori = (): Settore[] => SETTORI;
export const settore = (slug: string) => SETTORI.find((s) => s.slug === slug);

export const paginaServizio = (slug: string): PaginaServizio => PAGINE_SERVIZI[slug]!;
export const paginaSettore = (slug: string): PaginaSettore => PAGINE_SETTORI[slug]!;
export const lavoriDelServizio = async (slug: string) => (await lavori()).filter((l) => l.servizio === slug);
export const lavoriDelSettore = async (slug: string) => (await lavori()).filter((l) => l.settore === slug);
/** Panorami sferici della home (segnaposto da Wikimedia finché non arrivano quelli del cliente). */
export const sfere = (): Sfera[] => SFERE;
export { fileSfera };
/** Clienti citabili: SOLO con il loro permesso (docs/PAGINE.md). Da confermare. */
export const clienti = () => CLIENTI;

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
