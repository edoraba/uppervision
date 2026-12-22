/**
 * I dodici lavori con cui il sito parte (src/dati/catalogo.ts e
 * src/dati/racconti.ts), portati nel database con le loro foto. Lo comanda
 * chi gestisce il server, non la dashboard: `SEMINA_LAVORI` all'avvio.
 *
 * - `1`: solo se non c'è ancora nessun lavoro (un database nuovo);
 * - `riscrivi`: rimette titolo, dati e contenuto ai lavori del catalogo che ci
 *   sono già. **Copre quello che è stato scritto dalla dashboard**: prima si fa
 *   un backup. Ogni versione dei racconti si applica una volta sola (l'impronta
 *   resta nel registro), così una variabile dimenticata accesa non cancella
 *   niente al riavvio dopo.
 *
 * Le foto arrivano dal CDN di Wix e passano dalla stessa strada dei caricamenti
 * (riduzione, dati EXIF tolti, varianti); quelle già in archivio si riusano.
 */
import { createHash, randomBytes } from 'node:crypto';
import { and, count, eq, inArray, sql } from 'drizzle-orm';
import { LAVORI, type Lavoro } from '../../../dati/catalogo';
import { FOTO, wix, type ChiaveFoto } from '../../../dati/foto';
import { RACCONTI, fotoDelRacconto } from '../../../dati/racconti';
import type { Documento } from '../../corpo/documento';
import { percorso } from '../../percorsi';
import { svuota } from '../cache';
import { db, schema } from '../db/client';
import { caricaFoto } from '../media/deposito';
import { registra } from '../registro';
import { canonico, datiVuoti, type DatiLavoro } from './dati';
import { aggiornaUsi, revisione } from './deposito';
import { dimenticaLettura } from './lettura';
import { messaggioSicuro } from '../errori';

const AZIONE = 'lavori.caricati';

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

/** L'id in archivio della foto: quella già caricata con lo stesso nome, o una nuova. */
async function fotoInArchivio(chiave: ChiaveFoto): Promise<string> {
  const nome = `${chiave}.jpg`;
  const [gia] = await db().select({ id: schema.media.id }).from(schema.media).where(eq(schema.media.nomeOriginale, nome)).limit(1);
  if (gia) return gia.id;
  // Accept JPEG: Wix sceglie il formato dall'Accept, e la pipeline vuole l'originale migliore
  const r = await fetch(wix(chiave, 3200), { headers: { accept: 'image/jpeg' }, signal: AbortSignal.timeout(60_000) });
  if (!r.ok) throw new Error(`foto ${chiave}: il CDN ha risposto ${String(r.status)}`);
  const { media } = await caricaFoto(new File([new Uint8Array(await r.arrayBuffer())], nome, { type: 'image/jpeg' }), null);
  if (!media.testoAlternativo) {
    await db().update(schema.media).set({ testoAlternativo: FOTO[chiave].alt }).where(eq(schema.media.id, media.id));
  }
  return media.id;
}

const datiDi = (l: Lavoro, prima: DatiLavoro | null, id: (k: string) => string): DatiLavoro => {
  const r = RACCONTI[l.slug]!;
  return {
    ...datiVuoti(l.titolo),
    servizio: l.servizio,
    settore: l.settore,
    luogo: l.luogo,
    anno: r.anno,
    copertina: id(l.foto as ChiaveFoto),
    corpo: rimappa(r.corpo, id),
    seoDescrizione: r.seoDescrizione,
    // il cliente e il suo permesso li sa solo chi li ha scritti
    cliente: prima?.cliente ?? null,
    clienteCitabile: prima?.clienteCitabile ?? false,
  };
};

export async function seminaLavori(riscrivi: boolean): Promise<string> {
  const impronta = createHash('sha256').update(canonico([LAVORI, RACCONTI])).digest('hex').slice(0, 16);
  const [quanti] = await db().select({ n: count() }).from(schema.lavori);
  const vuoto = (quanti?.n ?? 0) === 0;
  if (!vuoto && !riscrivi) return 'ci sono già dei lavori, non tocco niente';
  if (!vuoto) {
    const [fatta] = await db()
      .select({ id: schema.registro.id })
      .from(schema.registro)
      .where(and(eq(schema.registro.azione, AZIONE), sql`${schema.registro.dettagli}->>'impronta' = ${impronta}`))
      .limit(1);
    if (fatta) return 'questa versione dei racconti è già stata applicata';
  }

  const righe = vuoto ? [] : await db().select().from(schema.lavori).where(inArray(schema.lavori.slug, LAVORI.map((l) => l.slug)));
  const daFare = vuoto ? LAVORI : LAVORI.filter((l) => righe.some((r) => r.slug === l.slug));
  const ids = new Map<string, string>();
  for (const k of new Set(daFare.flatMap((l) => [l.foto as ChiaveFoto, ...fotoDelRacconto(RACCONTI[l.slug]!)]))) ids.set(k, await fotoInArchivio(k));
  const id = (k: string) => {
    const v = ids.get(k);
    if (!v) throw new Error(`foto ${k} non preparata`);
    return v;
  };

  let n = 0;
  await db().transaction(async (tx) => {
    const ora = new Date();
    for (const [k, l] of daFare.entries()) {
      const prima = righe.find((r) => r.slug === l.slug);
      const dati = datiDi(l, prima?.bozza ?? null, id);
      if (prima && canonico(prima.bozza) === canonico(dati) && canonico(prima.pubblicato) === canonico(dati)) continue;
      const lavoroId = prima?.id ?? randomBytes(12).toString('base64url');
      if (prima) {
        // un lavoro in bozza o archiviato resta fuori dal sito: cambia il contenuto, non lo stato
        const pubblicato = prima.pubblicato ? dati : null;
        await tx.update(schema.lavori).set({ bozza: dati, pubblicato, aggiornatoIl: ora }).where(eq(schema.lavori.id, lavoroId));
        await aggiornaUsi(tx, lavoroId, dati, pubblicato);
      } else {
        await tx.insert(schema.lavori).values({
          id: lavoroId, slug: l.slug, stato: l.archiviato ? 'archiviato' : 'pubblicato', bozza: dati, pubblicato: dati, ordine: k + 1, cornice: l.cornice ?? null, pubblicatoIl: ora,
        });
        await aggiornaUsi(tx, lavoroId, dati, dati);
      }
      await revisione(tx, lavoroId, l.slug, dati, prima && !prima.pubblicato ? 'salvato' : 'pubblicato');
      n++;
    }
    await registra({ azione: AZIONE, entita: 'lavoro', dettagli: { impronta, n } }, tx);
  });
  dimenticaLettura();
  await svuota([percorso.home, percorso.lavori, ...daFare.map((l) => percorso.lavoro(l.slug))]);
  return `${String(n)} lavori scritti`;
}

/** All'avvio del server, in sottofondo. Senza `SEMINA_LAVORI` non fa niente. */
export function avviaSemina(): void {
  const modo = process.env.SEMINA_LAVORI;
  if (modo !== '1' && modo !== 'riscrivi') return;
  void seminaLavori(modo === 'riscrivi').then(
    (esito) => console.log(`[semina] ${esito}`),
    (e: unknown) => console.error('[semina] non riuscita, il database è rimasto com’era:', messaggioSicuro(e))
  );
}
