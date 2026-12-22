/**
 * Il modulo della scheda di una foto, letto uguale per salvare, per i
 * controlli e per l'anteprima dal vivo.
 */
import { testo } from '../richiesta';
import type { DatiFoto } from './deposito';

export const ALT_MASSIMO = 300;

export function leggiModuloFoto(modulo: FormData): DatiFoto {
  const fuoco = (nome: string) => {
    const n = Number(testo(modulo, nome) || 50);
    return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : 50;
  };
  return { testoAlternativo: leggiAlt(modulo, 'alt'), fuocoX: fuoco('fuocoX'), fuocoY: fuoco('fuocoY') };
}

/** Un testo alternativo sta su una riga sola: è un attributo della pagina. */
export function leggiAlt(modulo: FormData, nome: string): string | null {
  return testo(modulo, nome, ALT_MASSIMO).replace(/\s+/g, ' ').trim() || null;
}
