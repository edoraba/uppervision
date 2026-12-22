/**
 * L'unica via per scrivere i contenuti a struttura fissa e la squadra (fase
 * 3, docs/CMS.md). Come per i lavori: una transazione sola per dati, usi dei
 * media, revisione e registro; poi lettura da rifare e cache da svuotare.
 *
 * Tutte le voci hanno bozza, anteprima e pubblicazione come i lavori (metodo e
 * "Strumenti e clienti" dal 22-12-2026), e così le persone della squadra: in
 * più, una persona si può nascondere dal sito.
 */
import { randomBytes } from 'node:crypto';
import { and, asc, desc, eq, inArray, notInArray, sql } from 'drizzle-orm';
import { db, schema, type Esecutore } from '../db/client';
import { registra } from '../registro';
import { svuota, type EsitoSvuotamento } from '../cache';
import { percorso } from '../../percorsi';
import { SERVIZI, SETTORI } from '../../../dati/catalogo';
import { dimenticaContenuti } from './lettura';
import { fotoDi, personaVuota, regoleDi, schemaPersona, type DatiPersona, type Voce } from './dati';

export class ErroreContenuti extends Error {}

const nuovoId = () => randomBytes(12).toString('base64url');
const REVISIONI_TENUTE = 12;

type Dati = Record<string, unknown>;

/** Tutte le pagine che mostrano questi contenuti: poche, si svuotano tutte. */
export function percorsiContenuti(): string[] {
  return [
    percorso.home,
    percorso.servizi,
    ...SERVIZI.map((s) => percorso.servizio(s.slug)),
    percorso.settori,
    ...SETTORI.map((s) => percorso.settore(s.slug)),
    percorso.studio,
  ];
}

async function sitoCambiato(): Promise<EsitoSvuotamento> {
  dimenticaContenuti();
  return svuota(percorsiContenuti());
}

function valida(v: Voce, dati: unknown): Dati {
  const r = regoleDi(v).schema.safeParse(dati);
  if (!r.success) throw new ErroreContenuti(r.error.issues[0]?.message ?? 'Dati non validi.');
  return r.data;
}

/** Ricalcola gli usi dei media di un contenuto, dalla bozza e dalla pubblicata. */
async function aggiornaUsi(tx: Esecutore, entita: 'contenuto' | 'persona', entitaId: string, ids: string[]) {
  await tx.delete(schema.usiMedia).where(and(eq(schema.usiMedia.entita, entita), eq(schema.usiMedia.entitaId, entitaId)));
  const unici = [...new Set(ids)];
  if (!unici.length) return;
  const esistono = await tx.select({ id: schema.media.id }).from(schema.media).where(inArray(schema.media.id, unici));
  if (esistono.length !== unici.length) throw new ErroreContenuti('Una delle foto scelte non è più nell’archivio: toglila e salva di nuovo.');
  await tx.insert(schema.usiMedia).values(unici.map((mediaId) => ({ mediaId, entita, entitaId, ruolo: 'foto' })));
}

async function revisione(tx: Esecutore, entita: string, entitaId: string, dati: Dati, motivo: string) {
  await tx.insert(schema.revisioni).values({ id: nuovoId(), entita, entitaId, dati, motivo });
  const tenute = tx
    .select({ id: schema.revisioni.id })
    .from(schema.revisioni)
    .where(and(eq(schema.revisioni.entita, entita), eq(schema.revisioni.entitaId, entitaId)))
    .orderBy(desc(schema.revisioni.creataIl))
    .limit(REVISIONI_TENUTE);
  await tx
    .delete(schema.revisioni)
    .where(and(eq(schema.revisioni.entita, entita), eq(schema.revisioni.entitaId, entitaId), notInArray(schema.revisioni.id, tenute)));
}

// ── Voci a struttura fissa ───────────────────────────────────────────────

export interface StatoVoce {
  bozza: Dati;
  pubblicato: Dati | null;
  pubblicatoIl: Date | null;
  aggiornatoIl: Date | null;
  /** mai salvata dal pannello: bozza e sito mostrano i testi di src/dati/ */
  daPartenza: boolean;
}

export async function leggiVoce(v: Voce): Promise<StatoVoce> {
  const [r] = await db().select().from(schema.contenuti).where(eq(schema.contenuti.chiave, v.chiave)).limit(1);
  if (!r) return { bozza: regoleDi(v).partenza(), pubblicato: null, pubblicatoIl: null, aggiornatoIl: null, daPartenza: true };
  return { bozza: r.bozza, pubblicato: r.pubblicato, pubblicatoIl: r.pubblicatoIl, aggiornatoIl: r.aggiornatoIl, daPartenza: false };
}

/** Per l'elenco: la bozza di ogni voce salvata, quando è stata toccata e se ha modifiche da pubblicare. */
export async function statoVoci(): Promise<Map<string, { bozza: Dati; aggiornatoIl: Date; modifiche: boolean; pubblicata: boolean }>> {
  const righe = await db().select().from(schema.contenuti);
  return new Map(
    righe.map((r) => [
      r.chiave,
      { bozza: r.bozza, aggiornatoIl: r.aggiornatoIl, pubblicata: r.pubblicato !== null, modifiche: JSON.stringify(r.bozza) !== JSON.stringify(r.pubblicato) },
    ])
  );
}

/** Le foto scelte che non hanno ancora il testo alternativo: senza, non si pubblica. */
export async function fotoSenzaAlt(ids: string[]): Promise<number> {
  if (!ids.length) return 0;
  const righe = await db().select({ alt: schema.media.testoAlternativo }).from(schema.media).where(inArray(schema.media.id, [...new Set(ids)]));
  return righe.filter((r) => !r.alt?.trim()).length;
}

async function scrivi(v: Voce, bozza: Dati, pubblica: boolean, motivo: string, ipHash: string | null): Promise<void> {
  if (pubblica) {
    const n = await fotoSenzaAlt(fotoDi(v, bozza));
    if (n) throw new ErroreContenuti(n === 1 ? 'Una foto scelta non ha il testo alternativo: scrivilo nella scheda della foto, poi pubblica.' : `${String(n)} foto scelte non hanno il testo alternativo: scrivilo nelle loro schede, poi pubblica.`);
  }
  await db().transaction(async (tx) => {
    const [prima] = await tx.select().from(schema.contenuti).where(eq(schema.contenuti.chiave, v.chiave)).limit(1);
    const pubblicato = pubblica ? bozza : (prima?.pubblicato ?? null);
    const ora = new Date();
    await tx
      .insert(schema.contenuti)
      .values({ chiave: v.chiave, bozza, pubblicato, pubblicatoIl: pubblica ? ora : null, aggiornatoIl: ora })
      .onConflictDoUpdate({
        target: schema.contenuti.chiave,
        set: { bozza, pubblicato, aggiornatoIl: ora, ...(pubblica ? { pubblicatoIl: ora } : {}) },
      });
    await aggiornaUsi(tx, 'contenuto', v.chiave, [...fotoDi(v, bozza), ...(pubblicato ? fotoDi(v, pubblicato) : [])]);
    await revisione(tx, 'contenuto', v.chiave, bozza, motivo);
    await registra(
      { azione: pubblica ? 'contenuto.pubblicato' : motivo === 'ripristinato' ? 'contenuto.revisione' : 'contenuto.salvato', entita: 'contenuto', entitaId: v.chiave, dettagli: { titolo: v.titolo }, ipHash },
      tx
    );
  });
}

/** Salva la bozza; con `pubblica` il sito la mostra subito. */
export async function salvaVoce(v: Voce, dati: unknown, pubblica: boolean, ipHash: string | null): Promise<EsitoSvuotamento | null> {
  const bozza = valida(v, dati);
  await scrivi(v, bozza, pubblica, pubblica ? 'pubblicato' : 'salvato', ipHash);
  return pubblica ? sitoCambiato() : null;
}

async function revisioniDi(entita: 'contenuto' | 'persona', entitaId: string) {
  return db()
    .select({ id: schema.revisioni.id, motivo: schema.revisioni.motivo, creataIl: schema.revisioni.creataIl })
    .from(schema.revisioni)
    .where(and(eq(schema.revisioni.entita, entita), eq(schema.revisioni.entitaId, entitaId)))
    .orderBy(desc(schema.revisioni.creataIl));
}
export const revisioniVoce = (v: Voce) => revisioniDi('contenuto', v.chiave);
export const revisioniPersona = (id: string) => revisioniDi('persona', id);

async function trovaRevisione(entita: 'contenuto' | 'persona', entitaId: string, id: string) {
  const [rev] = await db()
    .select()
    .from(schema.revisioni)
    .where(and(eq(schema.revisioni.id, id), eq(schema.revisioni.entita, entita), eq(schema.revisioni.entitaId, entitaId)))
    .limit(1);
  if (!rev) throw new ErroreContenuti('Questa versione non c’è più.');
  return rev.dati;
}

/** Riprende una versione salvata: torna nella bozza, il sito non cambia. */
export async function riprendiVersione(v: Voce, revisioneId: string, ipHash: string | null): Promise<void> {
  const r = regoleDi(v).schema.safeParse(await trovaRevisione('contenuto', v.chiave, revisioneId));
  if (!r.success) throw new ErroreContenuti('Questa versione non si può più aprire: è stata salvata con una forma diversa.');
  await scrivi(v, r.data, false, 'ripristinato', ipHash);
}

// ── Squadra ──────────────────────────────────────────────────────────────

export type RigaPersona = typeof schema.persone.$inferSelect;

export async function elencoPersone(): Promise<RigaPersona[]> {
  return db().select().from(schema.persone).orderBy(asc(schema.persone.ordine), asc(schema.persone.creatoIl));
}

export async function trovaPersona(id: string): Promise<RigaPersona | undefined> {
  const [r] = await db().select().from(schema.persone).where(eq(schema.persone.id, id)).limit(1);
  return r;
}

export const datiPersona = (r: RigaPersona): DatiPersona => {
  const d = schemaPersona.safeParse(r.dati);
  return d.success ? d.data : personaVuota(typeof r.dati.nome === 'string' ? r.dati.nome : 'Senza nome');
};

/** Che cosa esce in Studio: niente se la persona è nascosta. */
export const sulSito = (r: RigaPersona) => (r.visibile ? (r.pubblicato ?? r.dati) : null);
export const personaModificata = (r: RigaPersona) => r.visibile && r.pubblicato !== null && JSON.stringify(r.pubblicato) !== JSON.stringify(r.dati);

/** Una persona nuova nasce in bozza: esce quando la si pubblica. */
export async function creaPersona(nome: string, ipHash: string | null): Promise<string> {
  const id = nuovoId();
  const n = nome.trim().slice(0, 80) || 'Nuova persona';
  const [ultimo] = await db().select({ n: sql<number>`coalesce(max(${schema.persone.ordine}), 0)::int` }).from(schema.persone);
  await db().transaction(async (tx) => {
    await tx.insert(schema.persone).values({ id, dati: personaVuota(n), visibile: false, ordine: (ultimo?.n ?? 0) + 1 });
    await registra({ azione: 'persona.creata', entita: 'persona', entitaId: id, dettagli: { nome: n }, ipHash }, tx);
  });
  return id;
}

const fotoPersona = (d: Record<string, unknown> | null) => (typeof d?.foto === 'string' ? [d.foto] : []);

async function scriviPersona(id: string, dati: unknown, pubblica: boolean, motivo: 'salvato' | 'pubblicato' | 'ripristinato', ipHash: string | null) {
  const r = await trovaPersona(id);
  if (!r) throw new ErroreContenuti('Questa persona non c’è più.');
  const d = schemaPersona.safeParse(dati);
  if (!d.success) throw new ErroreContenuti(d.error.issues[0]?.message ?? 'Dati non validi.');
  if (pubblica && (await fotoSenzaAlt(fotoPersona(d.data)))) {
    throw new ErroreContenuti('Il ritratto non ha il testo alternativo: scrivilo nella scheda della foto, poi pubblica.');
  }
  const pubblicato = pubblica ? d.data : sulSito(r);
  await db().transaction(async (tx) => {
    await tx.update(schema.persone).set({ dati: d.data, pubblicato, visibile: pubblica || r.visibile, aggiornatoIl: new Date() }).where(eq(schema.persone.id, id));
    await aggiornaUsi(tx, 'persona', id, [...fotoPersona(d.data), ...fotoPersona(pubblicato)]);
    await revisione(tx, 'persona', id, d.data, motivo);
    const azione = { salvato: 'persona.salvata', pubblicato: 'persona.pubblicata', ripristinato: 'persona.revisione' }[motivo];
    await registra({ azione, entita: 'persona', entitaId: id, dettagli: { nome: d.data.nome }, ipHash }, tx);
  });
}

/** Salva la bozza; con `pubblica` la persona esce in Studio così com'è. */
export async function salvaPersona(id: string, dati: unknown, pubblica: boolean, ipHash: string | null): Promise<EsitoSvuotamento | null> {
  await scriviPersona(id, dati, pubblica, pubblica ? 'pubblicato' : 'salvato', ipHash);
  return pubblica ? sitoCambiato() : null;
}

/** Riprende una versione salvata: torna nella bozza, il sito non cambia. */
export async function riprendiPersona(id: string, revisioneId: string, ipHash: string | null): Promise<void> {
  await scriviPersona(id, await trovaRevisione('persona', id, revisioneId), false, 'ripristinato', ipHash);
}

/** Toglie la persona dal sito: la scheda resta, in bozza. */
export async function nascondiPersona(id: string, ipHash: string | null): Promise<EsitoSvuotamento | null> {
  const r = await trovaPersona(id);
  if (!r?.visibile) return null;
  await db().transaction(async (tx) => {
    await tx.update(schema.persone).set({ visibile: false, pubblicato: null }).where(eq(schema.persone.id, id));
    await aggiornaUsi(tx, 'persona', id, fotoPersona(r.dati));
    await registra({ azione: 'persona.nascosta', entita: 'persona', entitaId: id, dettagli: { nome: datiPersona(r).nome }, ipHash }, tx);
  });
  return sitoCambiato();
}

export async function eliminaPersona(id: string, ipHash: string | null): Promise<EsitoSvuotamento | null> {
  const r = await trovaPersona(id);
  if (!r) return null;
  await db().transaction(async (tx) => {
    await tx.delete(schema.usiMedia).where(and(eq(schema.usiMedia.entita, 'persona'), eq(schema.usiMedia.entitaId, id)));
    await tx.delete(schema.revisioni).where(and(eq(schema.revisioni.entita, 'persona'), eq(schema.revisioni.entitaId, id)));
    await tx.delete(schema.persone).where(eq(schema.persone.id, id));
    await registra({ azione: 'persona.eliminata', entita: 'persona', entitaId: id, dettagli: { nome: datiPersona(r).nome }, ipHash }, tx);
  });
  return r.visibile ? sitoCambiato() : (dimenticaContenuti(), null);
}

export async function ordinaPersone(ids: string[], ipHash: string | null): Promise<EsitoSvuotamento> {
  await db().transaction(async (tx) => {
    for (const [k, id] of ids.entries()) await tx.update(schema.persone).set({ ordine: k + 1 }).where(eq(schema.persone.id, id));
    await registra({ azione: 'persone.ordinate', entita: 'persona', dettagli: { n: ids.length }, ipHash }, tx);
  });
  return sitoCambiato();
}

/** Dopo un ripristino del backup: contenuti da rileggere e pagine da svuotare. */
export const dopoRipristinoContenuti = () => sitoCambiato();
