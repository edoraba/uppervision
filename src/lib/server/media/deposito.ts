import { createHash, randomBytes } from 'node:crypto';
import { desc, eq, sum } from 'drizzle-orm';
import { db, schema } from '../db/client';
import { registra } from '../registro';
import { archivio } from './archivio';
import { BYTE_MASSIMI, preparaFoto, riconosciTipo, type FotoPronta } from './immagini';

/**
 * L'unica strada per far entrare, cambiare o togliere una foto. Le pagine del
 * pannello chiamano queste funzioni e basta.
 */

export type Media = typeof schema.media.$inferSelect;

/** Quello che si cambia di una foto già caricata. */
export type DatiFoto = Pick<Media, 'testoAlternativo' | 'fuocoX' | 'fuocoY'>;

export class ErroreMedia extends Error {}

/** Oltre questa soglia il pannello avvisa: sotto i 10 GB gratuiti di R2. */
export const SOGLIA_AVVISO_BYTE = 8 * 1024 ** 3;

export async function caricaFoto(
  file: File,
  ipHash: string | null
): Promise<{ media: Media; riusata: boolean }> {
  if (file.size === 0) throw new ErroreMedia('Il file è vuoto.');
  if (file.size > BYTE_MASSIMI) throw new ErroreMedia('Il file supera i 20 MB.');
  const dati = Buffer.from(await file.arrayBuffer());
  if (!riconosciTipo(dati)) throw new ErroreMedia('Si caricano solo foto JPEG, PNG, WebP o AVIF.');

  const sha256 = createHash('sha256').update(dati).digest('hex');
  const [esistente] = await db().select().from(schema.media).where(eq(schema.media.sha256, sha256)).limit(1);
  if (esistente) return { media: esistente, riusata: true };

  let foto;
  try {
    foto = await preparaFoto(dati);
  } catch (errore) {
    throw new ErroreMedia(errore instanceof Error && errore.message.endsWith('.') ? errore.message : 'La foto non si apre: è danneggiata o in un formato che non conosco.');
  }

  // le chiavi contengono l'impronta del file: un contenuto diverso è un
  // indirizzo diverso, quindi /file/ può dichiarare la cache immutabile
  const pronta = conChiavi(`media/${sha256.slice(0, 20)}`, foto);
  try {
    await scrivi(pronta);
    const nome = file.name.slice(0, 200) || 'foto';
    const media = await db().transaction(async (tx) => {
      const [riga] = await tx
        .insert(schema.media)
        .values({ id: randomBytes(12).toString('base64url'), nomeOriginale: nome, sha256, ...pronta.riga })
        .returning();
      if (!riga) throw new Error('Inserimento del media non riuscito.');
      await registra({ azione: 'media.caricato', entita: 'media', entitaId: riga.id, dettagli: { nome, byte: riga.byte }, ipHash }, tx);
      return riga;
    });
    return { media, riusata: false };
  } catch (errore) {
    // niente file orfani nell'archivio se il database non ha scritto
    for (const x of pronta.file) await archivio().cancella(x.chiave).catch(() => {});
    throw errore;
  }
}

/** I file di una foto con il loro posto nell'archivio, e la riga del database che li descrive. */
function conChiavi(base: string, foto: FotoPronta) {
  const chiave = `${base}.webp`;
  const file = foto.varianti.map((v) => ({
    chiave: v.larghezza === foto.larghezza ? chiave : `${base}-${String(v.larghezza)}.webp`,
    larghezza: v.larghezza,
    contenuto: v.contenuto,
  }));
  return {
    file,
    riga: {
      chiave,
      mime: 'image/webp',
      byte: file.reduce((t, v) => t + v.contenuto.byteLength, 0),
      larghezza: foto.larghezza,
      altezza: foto.altezza,
      varianti: file.map((v) => ({ chiave: v.chiave, formato: 'webp' as const, larghezza: v.larghezza, byte: v.contenuto.byteLength })),
    },
  };
}

/** Scrive tutti i file insieme e aspetta che abbiano finito, anche se uno fallisce: chi ripulisce non lascia indietro niente. */
async function scrivi({ file }: ReturnType<typeof conChiavi>): Promise<void> {
  const esiti = await Promise.allSettled(file.map((v) => archivio().salva(v.chiave, v.contenuto, 'image/webp')));
  const no = esiti.find((e) => e.status === 'rejected');
  if (no) throw no.reason;
}

/** Caricata con le regole di prima (docs/CMS.md, "Media"): il file grande non è tra quelli che il sito mostra. */
export const daAlleggerire = (m: Media): boolean => !m.varianti.some((v) => v.chiave === m.chiave);

/**
 * Rifà i file di una foto con le regole di oggi e toglie quelli in più. Prima
 * si scrive, poi si aggiorna il database, poi si cancella: se si ferma a metà
 * la foto c'è sempre. Gli indirizzi tolti rispondono con la foto nuova
 * (./servi.ts), per le pagine ancora in cache. Restituisce i byte guadagnati.
 */
export async function alleggerisciFoto(id: string, ipHash: string | null): Promise<number> {
  const m = await trovaFoto(id);
  if (!m || !daAlleggerire(m)) return 0;
  const base = m.chiave.replace(/\.\w+$/, '');
  // dopo il ripristino di un backup la riga può dire ancora i file di prima
  const originale = (await archivio().leggi(m.chiave)) ?? (await archivio().leggi(`${base}.webp`));
  if (!originale) throw new ErroreMedia(`${m.nomeOriginale}: il file non è nell’archivio.`);
  const pronta = conChiavi(base, await preparaFoto(originale.contenuto));
  await scrivi(pronta);
  await db().transaction(async (tx) => {
    await tx.update(schema.media).set(pronta.riga).where(eq(schema.media.id, id));
    await registra({ azione: 'media.alleggerito', entita: 'media', entitaId: id, dettagli: { nome: m.nomeOriginale, prima: m.byte, byte: pronta.riga.byte }, ipHash }, tx);
  });
  const tenuti = new Set(pronta.file.map((v) => v.chiave));
  for (const k of [m.chiave, ...m.varianti.map((v) => v.chiave)]) if (!tenuti.has(k)) await archivio().cancella(k).catch(() => {});
  return m.byte - pronta.riga.byte;
}

export async function aggiornaFoto(
  id: string,
  dati: Partial<DatiFoto>,
  ipHash: string | null
): Promise<void> {
  await db().transaction(async (tx) => {
    await tx.update(schema.media).set(dati).where(eq(schema.media.id, id));
    await registra({ azione: 'media.modificato', entita: 'media', entitaId: id, dettagli: dati, ipHash }, tx);
  });
}

/**
 * Toglie la foto dal database e poi dall'archivio. Se un contenuto la usa
 * ancora il database si rifiuta (la chiave esterna di `usi_media`) e non si
 * cancella niente.
 */
export async function eliminaFoto(id: string, ipHash: string | null): Promise<void> {
  const [m] = await db().select().from(schema.media).where(eq(schema.media.id, id)).limit(1);
  if (!m) return;
  await db().transaction(async (tx) => {
    await tx.delete(schema.media).where(eq(schema.media.id, id));
    await registra({ azione: 'media.eliminato', entita: 'media', entitaId: id, dettagli: { nome: m.nomeOriginale }, ipHash }, tx);
  });
  const deposito = archivio();
  for (const k of new Set([m.chiave, ...m.varianti.map((v) => v.chiave)])) await deposito.cancella(k).catch(() => {});
}

export async function elencoFoto(): Promise<Media[]> {
  return db().select().from(schema.media).orderBy(desc(schema.media.creatoIl));
}

export async function trovaFoto(id: string): Promise<Media | null> {
  const [m] = await db().select().from(schema.media).where(eq(schema.media.id, id)).limit(1);
  return m ?? null;
}

export async function spazioUsato(): Promise<number> {
  const [r] = await db().select({ totale: sum(schema.media.byte) }).from(schema.media);
  return Number(r?.totale ?? 0);
}

/** srcset dalle varianti salvate. */
export function srcset(m: Pick<Media, 'varianti'>): string {
  return m.varianti
    .filter((v) => v.formato === 'webp')
    .sort((a, b) => a.larghezza - b.larghezza)
    .map((v) => `/file/${v.chiave} ${String(v.larghezza)}w`)
    .join(', ');
}

/** La variante più piccola in WebP, per le miniature del pannello. */
export function miniatura(m: Pick<Media, 'varianti' | 'chiave'>): string {
  const piccola = m.varianti.filter((v) => v.formato === 'webp').sort((a, b) => a.larghezza - b.larghezza)[0];
  return `/file/${piccola?.chiave ?? m.chiave}`;
}
