import sharp from 'sharp';

/**
 * Le foto caricate dal pannello: che file è, l'originale ridotto, le varianti.
 *
 * Il tipo si riconosce dai primi byte, mai dal nome o dal Content-Type, che li
 * scrive chi carica (regola di ecole-universitaire). Solo fotografie: niente
 * SVG (può contenere script), niente PDF.
 *
 * Contenuti leggeri per scelta (docs/CMS.md, "Media"): l'archivio è di Redergo,
 * quindi l'originale non si conserva. Ne resta un WebP di 2400 px sul lato
 * lungo, senza metadati (coordinate GPS del drone comprese), che è anche la
 * misura più grande che il sito mostra; accanto, le copie più strette.
 *
 * Fino al 22-12-2026 si tenevano anche un JPEG da 3200 px e le stesse misure in
 * AVIF, che il sito non usava: 2,3 MB per foto invece di 0,9 (misurato su
 * quelle dello staging).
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
/** Lato lungo della foto che si conserva: basta per una foto a tutto schermo su uno schermo denso. */
export const LATO_MASSIMO = 2400;
/** Le larghezze delle copie più strette. */
export const LARGHEZZE = [480, 800, 1200, 1600] as const;
/**
 * Un prato o un bosco dall'alto pesano il triplo di un cielo, e sono anche le
 * foto in cui la compressione si vede meno: se la foto grande supera il tetto
 * si scende di un gradino, al massimo due.
 */
const TETTO_BYTE = 600 * 1024;
const QUALITA = [80, 72, 64] as const;
/** Le copie più strette stanno un po' sotto: si guardano su schermi piccoli e densi. */
const SCARTO_COPIE = 4;

export interface FotoPronta {
  larghezza: number;
  altezza: number;
  /** la più larga è la foto che si conserva, le altre si rifanno da lì */
  varianti: { larghezza: number; contenuto: Buffer }[];
}

/**
 * Dall'upload alla foto da archiviare. `rotate()` applica l'orientamento EXIF
 * e poi i metadati si perdono (sharp non li copia se non lo si chiede). Le
 * copie nascono dai dati di partenza, non dal WebP: si comprime una volta sola.
 */
export async function preparaFoto(dati: Buffer): Promise<FotoPronta> {
  const info = await sharp(dati).metadata();
  if ((info.pages ?? 1) > 1) throw new Error('Le immagini animate non si caricano.');

  const grandeA = (quality: number) =>
    sharp(dati)
      .rotate()
      .resize({ width: LATO_MASSIMO, height: LATO_MASSIMO, fit: 'inside', withoutEnlargement: true })
      .webp({ quality, effort: 5 })
      .toBuffer({ resolveWithObject: true });
  let qualita: number = QUALITA[0];
  let pronta = await grandeA(qualita);
  for (const q of QUALITA.slice(1)) {
    if (pronta.data.byteLength <= TETTO_BYTE) break;
    qualita = q;
    pronta = await grandeA(q);
  }
  const { data: grande, info: misure } = pronta;

  const varianti: FotoPronta['varianti'] = [];
  // mai ingrandire: di una foto stretta si fanno solo le copie più strette di lei
  for (const w of LARGHEZZE) {
    if (w >= misure.width) continue;
    varianti.push({ larghezza: w, contenuto: await sharp(dati).rotate().resize({ width: w }).webp({ quality: qualita - SCARTO_COPIE, effort: 5 }).toBuffer() });
  }
  varianti.push({ larghezza: misure.width, contenuto: grande });
  return { larghezza: misure.width, altezza: misure.height, varianti };
}
