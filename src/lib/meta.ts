/**
 * Titolo e descrizione per i motori delle pagine che si scrivono dalla
 * dashboard. Stanno qui, e non nelle pagine, perché li leggono in due: la
 * pagina e i controlli (src/lib/server/controlli/), che devono misurare
 * quello che esce davvero anche quando il campo è vuoto.
 */
import type { Servizio, Settore } from '../dati/catalogo';

interface Scritti {
  seoTitolo?: string | null | undefined;
  seoDescrizione?: string | null | undefined;
}
export interface Meta {
  titolo: string;
  descrizione: string;
}

const nome = (s: Servizio) => `${s.titolo} ${s.accento}`;

export const metaLavoro = (l: Scritti & { titolo: string; luogo: string | null }, s: Servizio): Meta => ({
  titolo: l.seoTitolo || [l.titolo, l.luogo].filter(Boolean).join(', '),
  descrizione:
    l.seoDescrizione ||
    `${[l.titolo, l.luogo].filter(Boolean).join(', ')}: ${nome(s).toLowerCase()} di Uppervision. Il luogo, la quota scelta, la luce e che cosa abbiamo consegnato.`,
});

export const metaServizio = (p: Scritti, s: Servizio): Meta => ({
  titolo: p.seoTitolo || `${nome(s)} con drone a Torino`,
  descrizione: p.seoDescrizione || `${s.descrizione} Uppervision, Torino: architetti e piloti di droni.`,
});

export const metaSettore = (p: Scritti, s: Settore): Meta => ({
  titolo: p.seoTitolo || `${s.titolo}: riprese e rilievi con drone`,
  descrizione: p.seoDescrizione || `${s.breve}. Uppervision, Torino: riprese, fotografia e rilievi con drone per ${s.titolo.toLowerCase()}.`,
});
