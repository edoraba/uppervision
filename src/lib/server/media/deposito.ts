import { createHash, randomBytes } from 'node:crypto';
import { desc, eq, sum } from 'drizzle-orm';
import { db, schema } from '../db/client';
import { registra } from '../registro';
import { archivio } from './archivio';
import { BYTE_MASSIMI, preparaFoto, riconosciTipo } from './immagini';

/**
 * L'unica strada per far entrare, cambiare o togliere una foto. Le pagine del
 * pannello chiamano queste funzioni e basta.
 */

export type Media = typeof schema.media.$inferSelect;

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
  const base = `media/${sha256.slice(0, 20)}`;
  const chiave = `${base}.${foto.originale.estensione}`;
  const varianti = foto.varianti.map((v) => ({
    chiave: `${base}-${String(v.larghezza)}.${v.formato}`,
    formato: v.formato,
    larghezza: v.larghezza,
    byte: v.contenuto.byteLength,
    contenuto: v.contenuto,
  }));

  const deposito = archivio();
  const scritte: string[] = [];
  try {
    await deposito.salva(chiave, foto.originale.contenuto, foto.originale.mime);
    scritte.push(chiave);
    for (const v of varianti) {
      await deposito.salva(v.chiave, v.contenuto, `image/${v.formato}`);
      scritte.push(v.chiave);
    }
    const byte = foto.originale.contenuto.byteLength + varianti.reduce((t, v) => t + v.byte, 0);
    const nome = file.name.slice(0, 200) || 'foto';
    const media = await db().transaction(async (tx) => {
      const [riga] = await tx
        .insert(schema.media)
        .values({
          id: randomBytes(12).toString('base64url'),
          chiave,
          nomeOriginale: nome,
          mime: foto.originale.mime,
          byte,
          larghezza: foto.larghezza,
          altezza: foto.altezza,
          varianti: varianti.map(({ contenuto: _, ...v }) => v),
          sha256,
        })
        .returning();
      if (!riga) throw new Error('Inserimento del media non riuscito.');
      await registra({ azione: 'media.caricato', entita: 'media', entitaId: riga.id, dettagli: { nome, byte }, ipHash }, tx);
      return riga;
    });
    return { media, riusata: false };
  } catch (errore) {
    // niente file orfani nell'archivio se il database non ha scritto
    for (const k of scritte) await deposito.cancella(k).catch(() => {});
    throw errore;
  }
}

export async function aggiornaFoto(
  id: string,
  dati: { testoAlternativo: string | null; didascalia: string | null; fuocoX: number; fuocoY: number },
  ipHash: string | null
): Promise<void> {
  await db().transaction(async (tx) => {
    await tx.update(schema.media).set(dati).where(eq(schema.media.id, id));
    await registra({ azione: 'media.modificato', entita: 'media', entitaId: id, dettagli: dati, ipHash }, tx);
  });
}

/**
 * Toglie la foto dal database e poi dall'archivio. Nella fase 2, quando i
 * contenuti useranno le foto, qui si controllerà che nessuno la usi più.
 */
export async function eliminaFoto(id: string, ipHash: string | null): Promise<void> {
  const [m] = await db().select().from(schema.media).where(eq(schema.media.id, id)).limit(1);
  if (!m) return;
  await db().transaction(async (tx) => {
    await tx.delete(schema.media).where(eq(schema.media.id, id));
    await registra({ azione: 'media.eliminato', entita: 'media', entitaId: id, dettagli: { nome: m.nomeOriginale }, ipHash }, tx);
  });
  const deposito = archivio();
  for (const k of [m.chiave, ...m.varianti.map((v) => v.chiave)]) await deposito.cancella(k).catch(() => {});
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

/** srcset di un formato, dalle varianti salvate. */
export function srcset(m: Pick<Media, 'varianti'>, formato: 'avif' | 'webp'): string {
  return m.varianti
    .filter((v) => v.formato === formato)
    .sort((a, b) => a.larghezza - b.larghezza)
    .map((v) => `/file/${v.chiave} ${String(v.larghezza)}w`)
    .join(', ');
}

/** La variante più piccola in WebP, per le miniature del pannello. */
export function miniatura(m: Pick<Media, 'varianti' | 'chiave'>): string {
  const piccola = m.varianti.filter((v) => v.formato === 'webp').sort((a, b) => a.larghezza - b.larghezza)[0];
  return `/file/${piccola?.chiave ?? m.chiave}`;
}
