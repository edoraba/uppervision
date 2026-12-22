/**
 * I lavori come li vede il sito: dalla copia pubblicata nel database, con le
 * foto risolte (varianti, punto di fuoco, testo alternativo) e il testo già
 * in HTML. Le pagine non sanno niente del database: ricevono un `Lavoro`
 * come quelli di src/dati/catalogo.ts.
 *
 * La lettura si tiene in memoria finché il deposito non scrive qualcosa
 * (`dimenticaLettura`): il sito gira in un container solo, quindi chi scrive
 * e chi legge sono lo stesso processo. Così una pagina su richiesta non
 * interroga il database a ogni visita, anche senza Cloudflare davanti.
 */
import { asc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '../db/client';
import { inHtml, mediaUsati, type MisuraFoto } from '../../corpo/documento';
import { sorgenti, fuocoDi, type Immagine } from '../../../dati/foto';
import type { Lavoro } from '../../../dati/catalogo';
import type { FotoViva } from '../vivo';
import { conBlocchi, type DatiLavoro } from './dati';

type RigaMedia = typeof schema.media.$inferSelect;

let memo: Promise<Lavoro[]> | null = null;

export function dimenticaLettura(): void {
  memo = null;
}

/** `viva`: nell'anteprima dalla scheda di una foto, i suoi dati non ancora salvati. */
export function immagineDa(riga: RigaMedia, viva?: FotoViva): Immagine {
  const m = viva?.id === riga.id ? { ...riga, ...viva } : riga;
  return {
    id: m.id,
    chiave: m.chiave,
    larghezza: m.larghezza,
    altezza: m.altezza,
    alt: m.testoAlternativo?.trim() ?? '',
    fuocoX: m.fuocoX,
    fuocoY: m.fuocoY,
    varianti: m.varianti.map(({ chiave, formato, larghezza }) => ({ chiave, formato, larghezza })),
  };
}

async function mediaPer(dati: DatiLavoro[], viva?: FotoViva): Promise<Map<string, Immagine>> {
  const ids = new Set<string>();
  for (const d of dati) {
    if (d.copertina) ids.add(d.copertina);
    for (const g of d.galleria) ids.add(g);
    for (const t of mediaUsati(d.corpo)) ids.add(t);
  }
  if (!ids.size) return new Map();
  const righe = await db().select().from(schema.media).where(inArray(schema.media.id, [...ids]));
  return new Map(righe.map((m) => [m.id, immagineDa(m, viva)]));
}

/** I dati del pannello nella forma delle pagine. Null se manca la copertina. */
export function comeLavoro(slug: string, dati: DatiLavoro, foto: Map<string, Immagine>, cornice: number | null): Lavoro | null {
  const d = conBlocchi(dati);
  const copertina = d.copertina ? foto.get(d.copertina) : undefined;
  if (!copertina) return null;
  const max = (m: MisuraFoto, quante: number) => (m === 'colonna' || quante > 1 ? 1600 : 2400);
  const corpo = inHtml(d.corpo, (id, misura, quante) => {
    const f = foto.get(id);
    if (!f) return null;
    const s = sorgenti(f, max(misura, quante));
    return { ...s, width: f.larghezza, height: f.altezza, alt: f.alt, fuoco: fuocoDi(f) };
  });
  return {
    slug,
    titolo: d.titolo,
    servizio: d.servizio,
    settore: d.settore,
    luogo: d.luogo ?? '',
    foto: copertina,
    corpo: corpo || null,
    anno: d.anno,
    cliente: d.clienteCitabile ? d.cliente : null,
    seoTitolo: d.seoTitolo,
    seoDescrizione: d.seoDescrizione,
    ...(cornice ? { cornice } : {}),
  };
}

async function leggi(): Promise<Lavoro[]> {
  const righe = await db()
    .select()
    .from(schema.lavori)
    .where(eq(schema.lavori.stato, 'pubblicato'))
    .orderBy(asc(schema.lavori.ordine), asc(schema.lavori.creatoIl));
  const dati = righe.flatMap((r) => (r.pubblicato ? [r.pubblicato] : []));
  const foto = await mediaPer(dati);
  return righe.flatMap((r) => {
    const l = r.pubblicato ? comeLavoro(r.slug, r.pubblicato, foto, r.cornice) : null;
    return l ? [l] : [];
  });
}

/** I lavori pubblicati, nell'ordine dell'indice. */
export function lavoriPubblicati(): Promise<Lavoro[]> {
  memo ??= leggi().catch((e: unknown) => {
    memo = null;
    throw e;
  });
  return memo;
}

/** La bozza di un lavoro come pagina, per l'anteprima del pannello. */
export async function bozzaComeLavoro(id: string, vivi?: DatiLavoro, viva?: FotoViva): Promise<{ lavoro: Lavoro | null; slug: string } | null> {
  const [r] = await db().select().from(schema.lavori).where(eq(schema.lavori.id, id)).limit(1);
  if (!r) return null;
  // con l'anteprima dal vivo, i dati del modulo non ancora salvati
  const d = vivi ?? r.bozza;
  const foto = await mediaPer([d], viva);
  return { lavoro: comeLavoro(r.slug, d, foto, r.cornice), slug: r.slug };
}
