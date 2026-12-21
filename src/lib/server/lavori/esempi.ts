/**
 * Carica nei lavori di prova già importati i testi ricchi di esempio
 * (src/dati/esempi.ts): blocchi animati, galleria, anno e scheda. Serve a
 * vedere il sito pieno, sullo staging, prima che arrivino i lavori veri
 * (21-12-2026). Testi e numeri sono inventati: i lavori restano segnati "di
 * prova".
 *
 * Tocca solo i lavori di prova il cui testo è ancora quello dell'importazione
 * e la cui galleria è vuota: quello che il cliente ha già scritto non si
 * sovrascrive mai. Le foto arrivano dal CDN di Wix e passano dalla pipeline
 * dei caricamenti; quelle già in archivio (stesso file) si riusano. Gira in
 * sottofondo come l'importazione, per lo stesso limite di Cloudflare.
 */
import { and, eq, inArray } from 'drizzle-orm';
import { ESEMPI, fotoDellEsempio, type Esempio } from '../../../dati/esempi';
import { FOTO, wix, type ChiaveFoto } from '../../../dati/foto';
import type { Documento } from '../../corpo/documento';
import { db, schema } from '../db/client';
import { registra } from '../registro';
import { caricaFoto } from '../media/deposito';
import { svuota } from '../cache';
import { percorso } from '../../percorsi';
import type { DatiLavoro } from './dati';
import { aggiornaUsi } from './deposito';
import { dimenticaLettura } from './lettura';

interface Stato {
  inCorso: boolean;
  fatte: number;
  totale: number;
  errore: string | null;
  finitaIl: Date | null;
}
const stato: Stato = { inCorso: false, fatte: 0, totale: 0, errore: null, finitaIl: null };

export const statoEsempi = (): Readonly<Stato> => stato;

/** Il testo che l'importazione mette nei lavori di prova. */
const ancoraDiProva = (d: DatiLavoro | null) =>
  !d || (d.galleria.length === 0 && (!d.corpo || JSON.stringify(d.corpo).includes('Testo di prova: qui il cliente racconta')));

/** I lavori di prova che possono ricevere il loro esempio. */
export async function lavoriPerEsempi() {
  const slug = Object.keys(ESEMPI);
  const righe = await db().select().from(schema.lavori).where(inArray(schema.lavori.slug, slug));
  return righe.filter((r) => r.bozza.segnaposto && ancoraDiProva(r.bozza) && ancoraDiProva(r.pubblicato));
}

/** Il documento con gli id dell'archivio al posto delle chiavi delle foto di Wix. */
function rimappa(doc: Documento, id: (k: string) => string): Documento {
  const copia = structuredClone(doc);
  for (const b of copia.content) {
    if (b.type === 'foto') b.attrs.media = b.attrs.media.map(id);
    else if (b.type === 'luogo') b.attrs.media = id(b.attrs.media);
    else if (b.type === 'sequenza') b.attrs.voci = b.attrs.voci.map((v) => ({ ...v, media: id(v.media) }));
  }
  return copia;
}

async function scarica(url: string): Promise<Buffer> {
  const r = await fetch(url, { headers: { accept: 'image/jpeg' }, signal: AbortSignal.timeout(60_000) });
  if (!r.ok) throw new Error(`Wix ha risposto ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

/** L'id in archivio della foto: quella già importata con lo stesso nome, o una nuova. */
async function fotoInArchivio(chiave: ChiaveFoto, ipHash: string | null): Promise<string> {
  const nome = `${chiave}.jpg`;
  const [gia] = await db().select({ id: schema.media.id }).from(schema.media).where(eq(schema.media.nomeOriginale, nome)).limit(1);
  if (gia) return gia.id;
  const dati = await scarica(wix(chiave, 3200));
  const { media } = await caricaFoto(new File([new Uint8Array(dati)], nome, { type: 'image/jpeg' }), ipHash);
  if (!media.testoAlternativo) {
    await db().update(schema.media).set({ testoAlternativo: FOTO[chiave].alt }).where(eq(schema.media.id, media.id));
  }
  return media.id;
}

const conEsempio = (d: DatiLavoro, e: Esempio, id: (k: string) => string): DatiLavoro => ({
  ...d,
  anno: d.anno ?? e.anno,
  galleria: e.galleria.map(id),
  corpo: rimappa(e.corpo, id),
  scheda: { ...e.scheda, ...Object.fromEntries(Object.entries(d.scheda).filter(([, v]) => v)) },
});

async function esegui(ipHash: string | null): Promise<void> {
  const lavori = await lavoriPerEsempi();
  const chiavi = [...new Set(lavori.flatMap((l) => fotoDellEsempio(ESEMPI[l.slug]!)))];
  stato.totale = chiavi.length + lavori.length;
  const ids = new Map<string, string>();
  for (const k of chiavi) {
    ids.set(k, await fotoInArchivio(k, ipHash));
    stato.fatte++;
  }
  const id = (k: string) => {
    const v = ids.get(k);
    if (!v) throw new Error(`Foto ${k} non preparata`);
    return v;
  };
  for (const l of lavori) {
    const e = ESEMPI[l.slug]!;
    const bozza = conEsempio(l.bozza, e, id);
    const pubblicato = l.pubblicato ? conEsempio(l.pubblicato, e, id) : null;
    await db().transaction(async (tx) => {
      await tx
        .update(schema.lavori)
        .set({ bozza, pubblicato, aggiornatoIl: new Date() })
        .where(and(eq(schema.lavori.id, l.id), eq(schema.lavori.slug, l.slug)));
      await aggiornaUsi(tx, l.id, bozza, pubblicato);
      await registra({ azione: 'lavoro.esempio', entita: 'lavoro', entitaId: l.id, dettagli: { slug: l.slug }, ipHash }, tx);
    });
    stato.fatte++;
  }
  dimenticaLettura();
  await svuota([percorso.home, percorso.lavori, ...lavori.map((l) => percorso.lavoro(l.slug))]);
}

/** Avvia il caricamento in sottofondo. False se non c'è niente da fare o è già in corso. */
export async function avviaEsempi(ipHash: string | null): Promise<boolean> {
  if (stato.inCorso || (await lavoriPerEsempi()).length === 0) return false;
  Object.assign(stato, { inCorso: true, fatte: 0, totale: 0, errore: null, finitaIl: null });
  void esegui(ipHash)
    .catch((e: unknown) => {
      stato.errore = e instanceof Error ? e.message : String(e);
      console.error('Caricamento dei lavori di esempio:', e);
    })
    .finally(() => {
      stato.inCorso = false;
      stato.finitaIl = new Date();
    });
  return true;
}
