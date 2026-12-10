/**
 * Livello unico dei contenuti (docs/ARCHITETTURA.md). Le pagine leggono SOLO
 * da qui. Oggi i dati stanno in file dentro src/dati; quando arriva il mini
 * CMS cambiano queste funzioni (e le pagine che leggono diventano "su
 * richiesta, in cache"), non le pagine.
 */
import { FAMIGLIE, LAVORI, SERVIZI, SETTORI, type Famiglia, type Lavoro, type Servizio, type Settore } from '../../dati/catalogo';
import { CLIENTI, STUDIO } from '../../dati/studio';
import { SFERE, fileSfera, type Sfera } from '../../dati/sfere';
import { METODO, PAGINE_SERVIZI, PAGINE_SETTORI, STRUMENTI, type Domanda, type PaginaServizio, type PaginaSettore } from '../../dati/pagine';

export type { Sfera, Domanda, Famiglia, Lavoro, PaginaServizio, PaginaSettore, Servizio, Settore };
export { FAMIGLIE, METODO, STRUMENTI, STUDIO };

export const percorso = {
  home: '/',
  lavori: '/lavori/',
  lavoro: (slug: string) => `/lavori/${slug}/`,
  servizi: '/servizi/',
  servizio: (slug: string) => `/servizi/${slug}/`,
  settori: '/settori/',
  settore: (slug: string) => `/settori/${slug}/`,
  studio: '/studio/',
  contatti: '/contatti/',
  privacy: '/privacy/',
  cookie: '/cookie/',
} as const;

export const lavori = (): Lavoro[] => LAVORI;
export const lavoro = (slug: string) => LAVORI.find((l) => l.slug === slug);
export const lavoriInCornice = () =>
  LAVORI.filter((l) => l.cornice).sort((a, b) => (a.cornice ?? 0) - (b.cornice ?? 0)).slice(0, 3);

export const servizi = (): Servizio[] => SERVIZI;
export const servizio = (slug: string) => SERVIZI.find((s) => s.slug === slug);
export const serviziPerFamiglia = (f: Famiglia) => SERVIZI.filter((s) => s.famiglia === f);

export const settori = (): Settore[] => SETTORI;
export const settore = (slug: string) => SETTORI.find((s) => s.slug === slug);

export const paginaServizio = (slug: string): PaginaServizio => PAGINE_SERVIZI[slug]!;
export const paginaSettore = (slug: string): PaginaSettore => PAGINE_SETTORI[slug]!;
export const lavoriDelServizio = (slug: string) => LAVORI.filter((l) => l.servizio === slug);
export const lavoriDelSettore = (slug: string) => LAVORI.filter((l) => l.settore === slug);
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
    { chiave: 'lavori', titolo: 'Lavori', href: percorso.lavori, frase: `${LAVORI.length} luoghi, dal cielo e da terra` },
    { chiave: 'servizi', titolo: 'Servizi', href: percorso.servizi, frase: 'Cinque modi di guardare un luogo' },
    { chiave: 'settori', titolo: 'Settori', href: percorso.settori, frase: 'Per chi lavoriamo' },
    { chiave: 'studio', titolo: 'Studio', href: percorso.studio, frase: `Architetti e piloti, dal ${STUDIO.fondazione}` },
    { chiave: 'contatti', titolo: 'Contatti', href: percorso.contatti, frase: 'Raccontateci il luogo' },
  ] as const;
}

const pad = (n: number) => String(n).padStart(2, '0');
export const due = pad;
