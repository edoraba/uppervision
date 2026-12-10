import sharp from 'sharp';

/**
 * Le foto caricate dal pannello: che file è, l'originale ridotto, le varianti.
 *
 * Il tipo si riconosce dai primi byte, mai dal nome o dal Content-Type, che li
 * scrive chi carica (regola di ecole-universitaire). Solo fotografie: niente
 * SVG (può contenere script), niente PDF.
 *
 * Contenuti leggeri per scelta (docs/CMS.md, "Media"): l'archivio è di Redergo,
 * quindi l'originale non si conserva com'è. Si riduce a 3200 px sul lato lungo,
 * si ricomprime e perde i metadati (coordinate GPS del drone comprese). Da lì
 * nascono le varianti AVIF e WebP, generate una volta al caricamento.
 */

export interface TipoFoto {
  mime: string;
  estensione: string;
}

function inizia(dati: Buffer, byte: readonly number[], scarto = 0): boolean {
  return dati.length >= scarto + byte.length && byte.every((v, i) => dati[scarto + i] === v);
}

export function riconosciTipo(dati: Buffer): TipoFoto | null {
  if (inizia(dati, [0xff, 0xd8, 0xff])) return { mime: 'image/jpeg', estensione: 'jpg' };
  if (inizia(dati, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { mime: 'image/png', estensione: 'png' };
  if (inizia(dati, [0x52, 0x49, 0x46, 0x46]) && inizia(dati, [0x57, 0x45, 0x42, 0x50], 8))
    return { mime: 'image/webp', estensione: 'webp' };
  if (inizia(dati, [0x66, 0x74, 0x79, 0x70], 4) && inizia(dati, [0x61, 0x76, 0x69, 0x66], 8))
    return { mime: 'image/avif', estensione: 'avif' };
  return null;
}

/** 20 MB in ingresso: un JPEG da drone a piena risoluzione ci sta. */
export const BYTE_MASSIMI = 20 * 1024 * 1024;
/** Lato lungo dell'originale che si conserva. */
export const LATO_MASSIMO = 3200;
/**
 * Le larghezze delle varianti. 2400 per le foto a tutto schermo (apertura,
 * piede) sugli schermi densi; ecole si fermava a 1600.
 */
export const LARGHEZZE = [480, 800, 1200, 1600, 2400] as const;
/**
 * Sforzo 2 e non 4 (quello di ecole): misurato il 10-12-2026 su una foto da
 * 5000 px, le cinque varianti AVIF costano 0,8 s invece di 4,2 s per il 5% di
 * peso in più. Conta perché Cloudflare chiude le richieste dopo 100 secondi, e
 * cinque foto per volta a sforzo 4 nel container ci arrivavano vicino.
 */
const SFORZO_AVIF = 2;

export interface FotoPronta {
  originale: { contenuto: Buffer; mime: string; estensione: string };
  larghezza: number;
  altezza: number;
  varianti: { formato: 'avif' | 'webp'; larghezza: number; contenuto: Buffer }[];
}

/**
 * Dall'upload alla foto da archiviare. `rotate()` applica l'orientamento EXIF
 * e poi i metadati si perdono (sharp non li copia se non lo si chiede).
 */
export async function preparaFoto(dati: Buffer): Promise<FotoPronta> {
  const info = await sharp(dati).metadata();
  if ((info.pages ?? 1) > 1) throw new Error('Le immagini animate non si caricano.');

  const conTrasparenza = Boolean(info.hasAlpha);
  const ridotta = sharp(dati)
    .rotate()
    .resize({ width: LATO_MASSIMO, height: LATO_MASSIMO, fit: 'inside', withoutEnlargement: true });
  // una foto senza trasparenza diventa un JPEG di qualità alta; con trasparenza
  // (un logo, uno scontornato) un WebP senza perdita
  const originale = conTrasparenza
    ? { contenuto: await ridotta.webp({ lossless: true }).toBuffer(), mime: 'image/webp', estensione: 'webp' }
    : { contenuto: await ridotta.jpeg({ quality: 86, mozjpeg: true }).toBuffer(), mime: 'image/jpeg', estensione: 'jpg' };

  const misure = await sharp(originale.contenuto).metadata();
  const larghezza = misure.width ?? 0;
  const altezza = misure.height ?? 0;
  if (!larghezza || !altezza) throw new Error('Non riesco a leggere le misure della foto.');

  const varianti: FotoPronta['varianti'] = [];
  // si parte dalla più grande: se l'originale è stretto si salta, mai ingrandire
  for (const w of LARGHEZZE) {
    if (w > larghezza) continue;
    const base = sharp(originale.contenuto).resize({ width: w });
    varianti.push({ formato: 'avif', larghezza: w, contenuto: await base.clone().avif({ quality: 55, effort: SFORZO_AVIF }).toBuffer() });
    varianti.push({ formato: 'webp', larghezza: w, contenuto: await base.clone().webp({ quality: 78 }).toBuffer() });
  }
  // una foto più stretta di 480 px ha almeno una variante, alla sua misura
  if (varianti.length === 0) {
    const base = sharp(originale.contenuto);
    varianti.push({ formato: 'avif', larghezza, contenuto: await base.clone().avif({ quality: 55, effort: SFORZO_AVIF }).toBuffer() });
    varianti.push({ formato: 'webp', larghezza, contenuto: await base.clone().webp({ quality: 78 }).toBuffer() });
  }
  return { originale, larghezza, altezza, varianti };
}
