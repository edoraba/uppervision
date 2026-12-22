/**
 * Carica nei lavori di prova già importati i testi ricchi di esempio
 * (src/dati/esempi.ts): blocchi animati, galleria, anno e scheda. Serve a
 * vedere il sito pieno, sullo staging, prima che arrivino i lavori veri
 * (21-12-2026). Testi e numeri sono inventati: i lavori restano segnati "di
 * prova".
 *
 * Tocca solo i lavori di prova il cui testo è ancora quello dell'importazione,
 * senza altre sezioni: quello che il cliente ha già scritto non si sovrascrive
 * mai. Quando cambia un esempio, i lavori che lo hanno già e che nessuno ha
 * salvato dalla dashboard si aggiornano all'ultima versione. Le foto arrivano dal CDN di Wix e passano dalla pipeline
 * dei caricamenti; quelle già in archivio (stesso file) si riusano. Gira in
 * sottofondo come l'importazione, per lo stesso limite di Cloudflare.
 */
import { and, eq, inArray } from 'drizzle-orm';
import { ESEMPI, fotoDellEsempio, type Esempio } from '../../../dati/esempi';
import { FOTO, wix, type ChiaveFoto } from '../../../dati/foto';
import { testoNudo, type Documento } from '../../corpo/documento';
import { db, schema } from '../db/client';
import { registra } from '../registro';
import { caricaFoto } from '../media/deposito';
import { svuota } from '../cache';
import { percorso } from '../../percorsi';
import { canonico, conBlocchi, type DatiLavoro } from './dati';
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
  !d ||
  (d.galleria.length === 0 &&
    (!d.corpo || (d.corpo.content.every((b) => b.type === 'paragraph') && JSON.stringify(d.corpo).includes('Testo di prova: qui il cliente racconta'))));

/** La prima frase dell'esempio: se un lavoro di prova la ha ancora, ha l'esempio e nessuno l'ha riscritto. */
const apertura = (e: Esempio) => testoNudo({ type: 'doc', content: e.corpo.content.slice(0, 1) });
const haEsempio = (d: DatiLavoro, e: Esempio) => !!d.corpo && testoNudo(d.corpo).startsWith(apertura(e));

/**
 * La forma della pagina, per confrontarla con l'esempio: senza gli id delle
 * foto, che nell'esempio sono le chiavi di Wix.
 */
const forma = (d: Pick<DatiLavoro, 'galleria' | 'scheda' | 'corpo'>): string => canonico(conBlocchi(d).corpo, (k) => (k === 'media' ? '·' : undefined));

/**
 * Che cosa fare con un lavoro di prova: `nuovo` se ha ancora il testo
 * dell'importazione, `vecchio` se ha l'esempio in una versione superata e
 * nessuno l'ha riscritto, null se non si tocca.
 */
export function statoEsempio(bozza: DatiLavoro, pubblicato: DatiLavoro | null, e: Esempio, toccato: boolean): 'nuovo' | 'vecchio' | null {
  if (!bozza.segnaposto) return null;
  if (ancoraDiProva(bozza) && ancoraDiProva(pubblicato)) return 'nuovo';
  // chi ha spostato una sezione o cambiato una foto ha già fatto suo l'esempio
  if (toccato) return null;
  const versioni = pubblicato ? [bozza, pubblicato] : [bozza];
  const vecchio = versioni.every((d) => haEsempio(d, e)) && versioni.some((d) => forma(d) !== forma(e));
  return vecchio ? 'vecchio' : null;
}

/** I lavori di prova che possono ricevere il loro esempio, o la sua ultima versione (`aggiorna`). */
export async function lavoriPerEsempi() {
  const slug = Object.keys(ESEMPI);
  const righe = await db().select().from(schema.lavori).where(inArray(schema.lavori.slug, slug));
  const salvati = await db()
    .selectDistinct({ id: schema.revisioni.entitaId })
    .from(schema.revisioni)
    .where(and(eq(schema.revisioni.entita, 'lavoro'), inArray(schema.revisioni.motivo, ['salvato', 'ripristinato'])));
  const toccati = new Set(salvati.map((s) => s.id));
  return righe.flatMap((r) => {
    const stato = statoEsempio(r.bozza, r.pubblicato, ESEMPI[r.slug]!, toccati.has(r.id));
    return stato ? [{ ...r, aggiorna: stato === 'vecchio' }] : [];
  });
}

/** Il documento con gli id dell'archivio al posto delle chiavi delle foto di Wix. */
function rimappa(doc: Documento, id: (k: string) => string): Documento {
  const copia = structuredClone(doc);
  for (const b of copia.content) {
    if (b.type === 'foto' || b.type === 'provini') b.attrs.media = b.attrs.media.map(id);
    else if (b.type === 'luogo') b.attrs.media = id(b.attrs.media);
    else if (b.type === 'sequenza') b.attrs.voci = b.attrs.voci.map((v) => ({ ...v, media: id(v.media) }));
    else if (b.type === 'consegna') b.attrs.voci = b.attrs.voci.map((v) => ({ ...v, media: v.media && id(v.media) }));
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

const conEsempio = (d: DatiLavoro, e: Esempio, id: (k: string) => string): DatiLavoro =>
  conBlocchi({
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
