/**
 * L'unica via per scrivere i lavori. Ogni operazione è una transazione sola
 * (in ecole erano più passi separati, docs/CMS.md "Si corregge passando"):
 * dati, usi dei media, revisione e registro vanno insieme o non vanno.
 *
 * Dopo ogni scrittura che cambia il sito: si dimentica la lettura in memoria
 * (src/lib/server/lavori/lettura.ts) e si chiede a Cloudflare di svuotare
 * gli indirizzi toccati.
 */
import { randomBytes } from 'node:crypto';
import { and, asc, desc, eq, inArray, notInArray, sql } from 'drizzle-orm';
import { db, schema, type Esecutore } from '../db/client';
import { registra } from '../registro';
import { svuota, type EsitoSvuotamento } from '../cache';
import { mediaUsati } from '../../corpo/documento';
import { percorso } from '../../percorsi';
import { canonico, conBlocchi, datiVuoti, problemiPerPubblicare, schemaDati, schemaSlug, slugDa, usiDi, type DatiLavoro } from './dati';
import { dimenticaLettura } from './lettura';
import { hrefVoce, voce } from '../contenuti/dati';

export type RigaLavoro = typeof schema.lavori.$inferSelect;

export class ErroreLavori extends Error {}

const nuovoId = () => randomBytes(12).toString('base64url');
const REVISIONI_TENUTE = 12;

/** Errore di vincolo di Postgres, anche quando Drizzle lo avvolge. */
function vincolo(e: unknown): string | null {
  const c = (e as { cause?: { code?: string; constraint_name?: string } })?.cause ?? (e as { code?: string; constraint_name?: string });
  return c?.code === '23505' || c?.code === '23514' ? (c.constraint_name ?? 'vincolo') : null;
}

// ── Lettura per il pannello ──────────────────────────────────────────────

/** Una riga con galleria e scheda di prima già in forma di blocchi. */
const aBlocchi = (r: RigaLavoro): RigaLavoro => ({ ...r, bozza: conBlocchi(r.bozza), pubblicato: r.pubblicato && conBlocchi(r.pubblicato) });

export async function elencoLavori(): Promise<RigaLavoro[]> {
  const righe = await db().select().from(schema.lavori).orderBy(asc(schema.lavori.ordine), asc(schema.lavori.creatoIl));
  return righe.map(aBlocchi);
}

export async function trovaLavoro(id: string): Promise<RigaLavoro | undefined> {
  const [r] = await db().select().from(schema.lavori).where(eq(schema.lavori.id, id)).limit(1);
  return r && aBlocchi(r);
}

/** La bozza è diversa da quello che il sito mostra? */
export const modificheDaPubblicare = (r: RigaLavoro) => r.stato === 'pubblicato' && canonico(r.bozza) !== canonico(r.pubblicato);

export async function revisioniDi(id: string) {
  return db()
    .select({ id: schema.revisioni.id, motivo: schema.revisioni.motivo, creataIl: schema.revisioni.creataIl })
    .from(schema.revisioni)
    .where(and(eq(schema.revisioni.entita, 'lavoro'), eq(schema.revisioni.entitaId, id)))
    .orderBy(desc(schema.revisioni.creataIl));
}

/** Chi usa questo media: per la scheda della foto e per non cancellarla. */
export async function usiDelMedia(mediaId: string): Promise<{ href: string; titolo: string; ruolo: string }[]> {
  const usi = await db().select().from(schema.usiMedia).where(eq(schema.usiMedia.mediaId, mediaId));
  const di = (entita: string) => [...new Set(usi.filter((u) => u.entita === entita).map((u) => u.entitaId))];
  const idLavori = di('lavoro');
  const idPersone = di('persona');
  const lavori = idLavori.length
    ? await db().select({ id: schema.lavori.id, bozza: schema.lavori.bozza }).from(schema.lavori).where(inArray(schema.lavori.id, idLavori))
    : [];
  const persone = idPersone.length
    ? await db().select({ id: schema.persone.id, dati: schema.persone.dati }).from(schema.persone).where(inArray(schema.persone.id, idPersone))
    : [];
  return usi.map((u) => {
    if (u.entita === 'lavoro') return { href: `/admin/lavori/${u.entitaId}/`, titolo: lavori.find((r) => r.id === u.entitaId)?.bozza.titolo ?? 'Lavoro', ruolo: u.ruolo };
    if (u.entita === 'persona') {
      const nome = persone.find((r) => r.id === u.entitaId)?.dati.nome;
      return { href: `/admin/squadra/${u.entitaId}/`, titolo: typeof nome === 'string' ? `Squadra: ${nome}` : 'Squadra', ruolo: u.ruolo };
    }
    const v = voce(u.entitaId);
    return { href: v ? hrefVoce(v) : '/admin/testi/', titolo: v ? `Testi: ${v.titolo}` : 'Testi', ruolo: u.ruolo };
  });
}

/** I media che nessun contenuto usa, per la lista "non usate" delle foto. */
export async function mediaNonUsati(): Promise<Set<string>> {
  const usati = db().selectDistinct({ id: schema.usiMedia.mediaId }).from(schema.usiMedia);
  const righe = await db().select({ id: schema.media.id }).from(schema.media).where(notInArray(schema.media.id, usati));
  return new Set(righe.map((r) => r.id));
}

/** Le foto senza testo alternativo tra quelle usate dai dati. */
export async function fotoSenzaAlt(d: DatiLavoro): Promise<string[]> {
  const ids = usiDi(d, mediaUsati(d.corpo)).map((u) => u.mediaId);
  if (!ids.length) return [];
  const righe = await db().select({ id: schema.media.id, alt: schema.media.testoAlternativo }).from(schema.media).where(inArray(schema.media.id, ids));
  return righe.filter((r) => !r.alt?.trim()).map((r) => r.id);
}

// ── Scrittura ────────────────────────────────────────────────────────────

/** Ricalcola gli usi dei media del lavoro: quelli della bozza più quelli della pubblicata. Lo usa anche il caricatore degli esempi. */
export async function aggiornaUsi(tx: Esecutore, id: string, bozza: DatiLavoro, pubblicato: DatiLavoro | null) {
  const usi = new Map<string, { mediaId: string; ruolo: string }>();
  for (const d of [bozza, pubblicato]) {
    if (!d) continue;
    for (const u of usiDi(d, mediaUsati(d.corpo))) usi.set(`${u.ruolo}:${u.mediaId}`, u);
  }
  await tx.delete(schema.usiMedia).where(and(eq(schema.usiMedia.entita, 'lavoro'), eq(schema.usiMedia.entitaId, id)));
  if (usi.size === 0) return;
  // un media che non esiste più fa fallire la transazione sul vincolo: meglio
  // dirlo chiaro prima
  const ids = [...new Set([...usi.values()].map((u) => u.mediaId))];
  const esistono = await tx.select({ id: schema.media.id }).from(schema.media).where(inArray(schema.media.id, ids));
  if (esistono.length !== ids.length) throw new ErroreLavori('Una delle foto scelte non è più nell’archivio: toglila e salva di nuovo.');
  await tx.insert(schema.usiMedia).values([...usi.values()].map((u) => ({ ...u, entita: 'lavoro', entitaId: id })));
}

async function revisione(tx: Esecutore, id: string, slug: string, dati: DatiLavoro, motivo: string) {
  await tx.insert(schema.revisioni).values({ id: nuovoId(), entita: 'lavoro', entitaId: id, dati: { slug, ...dati }, motivo });
  const tenute = tx
    .select({ id: schema.revisioni.id })
    .from(schema.revisioni)
    .where(and(eq(schema.revisioni.entita, 'lavoro'), eq(schema.revisioni.entitaId, id)))
    .orderBy(desc(schema.revisioni.creataIl))
    .limit(REVISIONI_TENUTE);
  await tx
    .delete(schema.revisioni)
    .where(and(eq(schema.revisioni.entita, 'lavoro'), eq(schema.revisioni.entitaId, id), notInArray(schema.revisioni.id, tenute)));
}

async function slugLibero(base: string, tranne?: string): Promise<string> {
  const radice = base || 'lavoro';
  for (let n = 1; n < 100; n++) {
    const prova = n === 1 ? radice : `${radice}-${n}`;
    const [c] = await db().select({ id: schema.lavori.id }).from(schema.lavori).where(eq(schema.lavori.slug, prova)).limit(1);
    if (!c || c.id === tranne) return prova;
  }
  return `${radice}-${nuovoId().slice(0, 6).toLowerCase()}`;
}

/** Gli indirizzi del sito che un lavoro tocca: tutti quelli che mostrano lavori. */
async function percorsiLavori(extra: string[] = []): Promise<string[]> {
  const pubblicati = await db().select({ slug: schema.lavori.slug, d: schema.lavori.pubblicato }).from(schema.lavori).where(eq(schema.lavori.stato, 'pubblicato'));
  const servizi = new Set<string>();
  const settori = new Set<string>();
  for (const p of pubblicati) {
    if (p.d) {
      servizi.add(p.d.servizio);
      settori.add(p.d.settore);
    }
  }
  return [
    percorso.home,
    percorso.lavori,
    percorso.servizi,
    percorso.settori,
    '/sitemap-index.xml',
    // ogni pagina lavoro mostra il "prossimo": cambiare un lavoro tocca anche quella prima
    ...pubblicati.map((p) => percorso.lavoro(p.slug)),
    ...[...servizi].map(percorso.servizio),
    ...[...settori].map(percorso.settore),
    ...extra,
  ];
}

/** Dopo una scrittura che il sito vede: lettura da rifare, cache da svuotare. */
async function sitoCambiato(extra: string[] = []): Promise<EsitoSvuotamento> {
  dimenticaLettura();
  return svuota(await percorsiLavori(extra));
}

export async function creaLavoro(titolo: string, ipHash: string | null): Promise<string> {
  const id = nuovoId();
  const t = titolo.trim().slice(0, 120) || 'Nuovo lavoro';
  const slug = await slugLibero(slugDa(t));
  const [ultimo] = await db().select({ n: sql<number>`coalesce(max(${schema.lavori.ordine}), 0)::int` }).from(schema.lavori);
  await db().transaction(async (tx) => {
    const dati = datiVuoti(t);
    await tx.insert(schema.lavori).values({ id, slug, bozza: dati, ordine: (ultimo?.n ?? 0) + 1 });
    await revisione(tx, id, slug, dati, 'creato');
    await registra({ azione: 'lavoro.creato', entita: 'lavoro', entitaId: id, dettagli: { titolo: t }, ipHash }, tx);
  });
  return id;
}

export interface Salvataggio {
  dati: unknown;
  slug?: string;
  cornice: number | null;
}

/** Salva la bozza. Lo slug cambia solo se il lavoro non è mai stato pubblicato. */
export async function salvaLavoro(id: string, s: Salvataggio, ipHash: string | null): Promise<{ svuotamento: EsitoSvuotamento | null }> {
  const r = await trovaLavoro(id);
  if (!r) throw new ErroreLavori('Questo lavoro non esiste più.');
  const dati = schemaDati.safeParse(s.dati);
  if (!dati.success) throw new ErroreLavori(dati.error.issues[0]?.message ?? 'Dati non validi.');
  const bozza = conBlocchi(dati.data as DatiLavoro);

  let slug = r.slug;
  if (s.slug !== undefined && s.slug !== r.slug) {
    if (r.pubblicatoIl) throw new ErroreLavori('L’indirizzo non cambia dopo la prima pubblicazione: i link già condivisi si romperebbero.');
    const v = schemaSlug.safeParse(s.slug);
    if (!v.success) throw new ErroreLavori(v.error.issues[0]?.message ?? 'Indirizzo non valido.');
    slug = v.data;
  }
  const cornice = s.cornice && s.cornice >= 1 && s.cornice <= 3 ? s.cornice : null;
  if (cornice && r.stato === 'archiviato') throw new ErroreLavori('Un lavoro archiviato non può stare in apertura.');

  try {
    await db().transaction(async (tx) => {
      await tx.update(schema.lavori).set({ bozza, slug, cornice, aggiornatoIl: new Date() }).where(eq(schema.lavori.id, id));
      await aggiornaUsi(tx, id, bozza, r.pubblicato);
      await revisione(tx, id, slug, bozza, 'salvato');
      await registra({ azione: 'lavoro.salvato', entita: 'lavoro', entitaId: id, dettagli: { titolo: bozza.titolo }, ipHash }, tx);
    });
  } catch (e) {
    const v = vincolo(e);
    if (v === 'lavori_slug_unico') throw new ErroreLavori(`L’indirizzo /lavori/${slug}/ è già di un altro lavoro.`);
    if (v === 'lavori_cornice_unica') {
      const [chi] = await db().select({ b: schema.lavori.bozza }).from(schema.lavori).where(eq(schema.lavori.cornice, cornice ?? 0)).limit(1);
      throw new ErroreLavori(`La posizione ${cornice} dell’apertura è già di "${chi?.b.titolo ?? 'un altro lavoro'}": liberala prima da lì.`);
    }
    throw e;
  }
  // la posizione in apertura si vede subito sul sito, il resto solo dopo "Pubblica"
  if (r.stato === 'pubblicato' && cornice !== r.cornice) return { svuotamento: await sitoCambiato() };
  return { svuotamento: null };
}

/** Pubblica la bozza: il sito mostra da subito questa versione. */
export async function pubblicaLavoro(id: string, ipHash: string | null): Promise<EsitoSvuotamento> {
  const r = await trovaLavoro(id);
  if (!r) throw new ErroreLavori('Questo lavoro non esiste più.');
  const problemi = problemiPerPubblicare(r.bozza, await fotoSenzaAlt(r.bozza));
  if (problemi.length) throw new ErroreLavori(problemi.join(' '));
  const vecchio = r.pubblicato;
  await db().transaction(async (tx) => {
    await tx
      .update(schema.lavori)
      .set({ pubblicato: r.bozza, stato: 'pubblicato', pubblicatoIl: r.pubblicatoIl ?? new Date(), aggiornatoIl: new Date() })
      .where(eq(schema.lavori.id, id));
    await aggiornaUsi(tx, id, r.bozza, r.bozza);
    await revisione(tx, id, r.slug, r.bozza, 'pubblicato');
    await registra({ azione: 'lavoro.pubblicato', entita: 'lavoro', entitaId: id, dettagli: { titolo: r.bozza.titolo }, ipHash }, tx);
  });
  // se sono cambiati servizio o settore, anche le pagine di prima vanno svuotate
  const prima = vecchio ? [percorso.servizio(vecchio.servizio), percorso.settore(vecchio.settore)] : [];
  return sitoCambiato(prima);
}

/** Toglie il lavoro dal sito senza cancellarlo; esce anche dall'apertura. */
export async function archiviaLavoro(id: string, ipHash: string | null): Promise<EsitoSvuotamento> {
  const r = await trovaLavoro(id);
  if (!r) throw new ErroreLavori('Questo lavoro non esiste più.');
  await db().transaction(async (tx) => {
    await tx.update(schema.lavori).set({ stato: 'archiviato', cornice: null, aggiornatoIl: new Date() }).where(eq(schema.lavori.id, id));
    await registra({ azione: 'lavoro.archiviato', entita: 'lavoro', entitaId: id, dettagli: { titolo: r.bozza.titolo }, ipHash }, tx);
  });
  return sitoCambiato([percorso.lavoro(r.slug)]);
}

/** Dall'archivio torna com'era: pubblicato se lo era stato, altrimenti bozza. */
export async function riprendiLavoro(id: string, ipHash: string | null): Promise<EsitoSvuotamento | null> {
  const r = await trovaLavoro(id);
  if (!r || r.stato !== 'archiviato') return null;
  const stato = r.pubblicato ? 'pubblicato' : 'bozza';
  await db().transaction(async (tx) => {
    await tx.update(schema.lavori).set({ stato, aggiornatoIl: new Date() }).where(eq(schema.lavori.id, id));
    await registra({ azione: 'lavoro.ripreso', entita: 'lavoro', entitaId: id, dettagli: { titolo: r.bozza.titolo }, ipHash }, tx);
  });
  return stato === 'pubblicato' ? sitoCambiato() : null;
}

/** Cancella per sempre. Un lavoro pubblicato prima si archivia. */
export async function eliminaLavoro(id: string, ipHash: string | null): Promise<void> {
  const r = await trovaLavoro(id);
  if (!r) return;
  if (r.stato === 'pubblicato') throw new ErroreLavori('Un lavoro pubblicato prima si archivia, poi si può eliminare.');
  await db().transaction(async (tx) => {
    await tx.delete(schema.usiMedia).where(and(eq(schema.usiMedia.entita, 'lavoro'), eq(schema.usiMedia.entitaId, id)));
    await tx.delete(schema.revisioni).where(and(eq(schema.revisioni.entita, 'lavoro'), eq(schema.revisioni.entitaId, id)));
    await tx.delete(schema.lavori).where(eq(schema.lavori.id, id));
    await registra({ azione: 'lavoro.eliminato', entita: 'lavoro', entitaId: id, dettagli: { titolo: r.bozza.titolo, slug: r.slug }, ipHash }, tx);
  });
  dimenticaLettura();
}

/** Il nuovo ordine dell'indice: gli id nell'ordine voluto. */
export async function ordinaLavori(ids: string[], ipHash: string | null): Promise<EsitoSvuotamento> {
  await db().transaction(async (tx) => {
    for (const [k, id] of ids.entries()) await tx.update(schema.lavori).set({ ordine: k + 1 }).where(eq(schema.lavori.id, id));
    await registra({ azione: 'lavori.ordinati', entita: 'lavoro', dettagli: { n: ids.length }, ipHash }, tx);
  });
  return sitoCambiato();
}

/** Riporta nella bozza una versione salvata prima (non la pubblica). */
export async function ripristinaRevisione(id: string, revisioneId: string, ipHash: string | null): Promise<void> {
  const r = await trovaLavoro(id);
  if (!r) throw new ErroreLavori('Questo lavoro non esiste più.');
  const [rev] = await db()
    .select()
    .from(schema.revisioni)
    .where(and(eq(schema.revisioni.id, revisioneId), eq(schema.revisioni.entitaId, id)))
    .limit(1);
  if (!rev) throw new ErroreLavori('Questa versione non c’è più.');
  const { slug: _slug, ...resto } = rev.dati as Record<string, unknown>;
  const dati = schemaDati.safeParse(resto);
  if (!dati.success) throw new ErroreLavori('Questa versione non si può più aprire: è stata salvata con una forma diversa.');
  const bozza = conBlocchi(dati.data as DatiLavoro);
  await db().transaction(async (tx) => {
    await tx.update(schema.lavori).set({ bozza, aggiornatoIl: new Date() }).where(eq(schema.lavori.id, id));
    await aggiornaUsi(tx, id, bozza, r.pubblicato);
    await revisione(tx, id, r.slug, bozza, 'ripristinato');
    await registra({ azione: 'lavoro.revisione', entita: 'lavoro', entitaId: id, dettagli: { revisione: revisioneId }, ipHash }, tx);
  });
}

/** Dopo un ripristino del backup: tutto il sito dei lavori va riletto e svuotato. */
export const dopoRipristino = () => sitoCambiato();
