/**
 * Nell'anteprima dal vivo della dashboard ogni testo dice da quale campo del
 * modulo viene: un clic nella pagina porta al campo, e il campo in cui si
 * scrive si accende nella pagina (src/scripts/pannello/vivo.ts). Se il campo
 * si ripete (consegne, domande) vale l'ordine in cui esce. Sul sito gli
 * attributi non ci sono.
 */
export type Segna = (campo: string) => { 'data-campo'?: string };

export const segna = (vivo: boolean | undefined): Segna => (campo) => (vivo ? { 'data-campo': campo } : {});
