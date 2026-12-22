/**
 * La lettura dei contenuti pubblicati per il sito (fase 3): dal database allo
 * stato in memoria di src/lib/contenuti/vivi.ts, da cui le pagine leggono in
 * modo sincrono. La chiama il middleware prima di ogni pagina su richiesta.
 *
 * Come per i lavori, la lettura si tiene finché il deposito non scrive
 * (`dimenticaContenuti`): un container solo, chi scrive e chi legge sono lo
 * stesso processo. Se il database non risponde resta lo stato di prima (o i
 * testi di src/dati/): il sito non cade per un testo.
 */
import { asc, eq, inArray, isNotNull } from 'drizzle-orm';
import { db, schema } from '../db/client';
import { METODO } from '../../../dati/pagine';
import type { Immagine } from '../../../dati/foto';
import type { Metodo, PaginaServizio, PaginaSettore } from '../../../dati/pagine';
import { impostaVivi, type Persona, type ServizioVivo, type SettoreVivo, type Vivi } from '../../contenuti/vivi';
import { immagineDa } from '../lavori/lettura';
import type { FotoViva } from '../vivo';
import {
  schemaMetodo, schemaPersona, schemaServizio, schemaSettore, schemaStudio, voce,
  type DatiMetodo, type DatiPersona, type DatiServizio, type DatiSettore,
} from './dati';
import { messaggioSicuro } from '../errori';

let memo: Promise<void> | null = null;

export function dimenticaContenuti(): void {
  memo = null;
}

/** Carica i contenuti pubblicati, una volta finché non cambiano. Non lancia mai. */
export function caricaContenuti(): Promise<void> {
  memo ??= leggi().catch((e: unknown) => {
    memo = null;
    console.error('[contenuti] lettura non riuscita, restano i testi di prima:', messaggioSicuro(e));
  });
  return memo;
}

/** Le foto dell'archivio per id. `viva`: vedi `immagineDa`. */
export async function immaginiPer(ids: Iterable<string>, viva?: FotoViva): Promise<Map<string, Immagine>> {
  const tutti = [...new Set(ids)];
  if (!tutti.length) return new Map();
  const righe = await db().select().from(schema.media).where(inArray(schema.media.id, tutti));
  return new Map(righe.map((m) => [m.id, immagineDa(m, viva)]));
}

export function comeServizio(d: DatiServizio, foto: Map<string, Immagine>): ServizioVivo {
  const pagina: PaginaServizio = {
    apertura: d.apertura,
    consegne: d.consegne,
    fasi: d.fasi,
    ...(d.formati.length ? { formati: d.formati } : {}),
    settori: d.settori,
    domande: d.domande,
    seoTitolo: d.seoTitolo,
    seoDescrizione: d.seoDescrizione,
  };
  return { descrizione: d.descrizione, foto: (d.foto && foto.get(d.foto)) || null, pagina };
}

export function comeSettore(d: DatiSettore, foto: Map<string, Immagine>): SettoreVivo {
  const pagina: PaginaSettore = { problema: d.problema, servizi: d.servizi, seoTitolo: d.seoTitolo, seoDescrizione: d.seoDescrizione };
  return { foto: (d.foto && foto.get(d.foto)) || null, pagina };
}

/** Le fasi senza una foto scelta tengono quella di partenza. */
export function comeMetodo(d: DatiMetodo, foto: Map<string, Immagine>): Metodo {
  return {
    fasi: d.fasi.map((f, i) => ({ titolo: f.titolo, testo: f.testo, dato: f.dato, foto: (f.foto && foto.get(f.foto)) || METODO.fasi[i]!.foto })),
    consegne: d.consegne,
  };
}

export function comePersona(id: string, d: DatiPersona, foto: Map<string, Immagine>): Persona {
  return { id, nome: d.nome, ruolo: d.ruolo, riga: d.riga, foto: (d.foto && foto.get(d.foto)) || null, attestato: d.attestato, albo: d.albo };
}

/** Le foto scelte nei dati di una voce o di una persona, per caricarle tutte insieme. */
function fotoNei(d: Record<string, unknown>): string[] {
  const ids: string[] = [];
  if (typeof d.foto === 'string') ids.push(d.foto);
  if (Array.isArray(d.fasi)) for (const f of d.fasi as { foto?: unknown }[]) if (typeof f?.foto === 'string') ids.push(f.foto);
  return ids;
}

async function leggi(): Promise<void> {
  const righe = await db()
    .select({ chiave: schema.contenuti.chiave, d: schema.contenuti.pubblicato })
    .from(schema.contenuti)
    .where(isNotNull(schema.contenuti.pubblicato));
  const persone = await db()
    .select()
    .from(schema.persone)
    .where(eq(schema.persone.visibile, true))
    .orderBy(asc(schema.persone.ordine), asc(schema.persone.creatoIl));
  const foto = await immaginiPer([...righe.flatMap((r) => (r.d ? fotoNei(r.d) : [])), ...persone.flatMap((p) => fotoNei(p.pubblicato ?? p.dati))]);

  const v: Vivi = { servizi: new Map(), settori: new Map(), metodo: null, strumenti: null, clienti: null, squadra: [] };
  for (const r of righe) {
    const quale = voce(r.chiave);
    if (!quale || !r.d) continue;
    // un dato salvato con una forma vecchia non rompe la pagina: resta il testo di partenza
    const scarta = (cosa: string) => console.warn(`[contenuti] ${r.chiave}: ${cosa} non valido, resta il testo di prima`);
    if (quale.tipo === 'servizio') {
      const d = schemaServizio.safeParse(r.d);
      if (d.success) v.servizi.set(quale.slug, comeServizio(d.data, foto));
      else scarta('servizio');
    } else if (quale.tipo === 'settore') {
      const d = schemaSettore.safeParse(r.d);
      if (d.success) v.settori.set(quale.slug, comeSettore(d.data, foto));
      else scarta('settore');
    } else if (quale.tipo === 'metodo') {
      const d = schemaMetodo.safeParse(r.d);
      if (d.success) v.metodo = comeMetodo(d.data, foto);
      else scarta('metodo');
    } else {
      const d = schemaStudio.safeParse(r.d);
      if (d.success) {
        v.strumenti = d.data.strumenti;
        v.clienti = d.data.clienti;
      } else scarta('studio');
    }
  }
  for (const p of persone) {
    const d = schemaPersona.safeParse(p.pubblicato ?? p.dati);
    if (d.success) v.squadra.push(comePersona(p.id, d.data, foto));
  }
  impostaVivi(v);
}
