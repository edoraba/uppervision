/**
 * Dove è usata ogni foto, detto a chi legge: il contenuto, il suo stato, il
 * posto che ha nella pagina e l'anteprima in cui si vede. Gli usi li scrivono
 * i depositi di lavori e contenuti (`usi_media`), bozza e pubblicata insieme.
 */
import { inArray } from 'drizzle-orm';
import { db, schema } from '../db/client';
import { hrefVoce, voce } from '../contenuti/dati';

export interface Uso {
  /** la chiave dell'anteprima dal vivo: `lavoro:<id>`, `servizio:<slug>`, `persona:<id>`... */
  chiave: string;
  tipo: 'Lavoro' | 'Testi' | 'Squadra';
  titolo: string;
  /** "In copertina e nella pagina" */
  posto: string;
  /** la scheda del contenuto */
  href: string;
  /** la pagina che lo mostra, con la bozza */
  anteprima: string;
  /** il contenuto è pubblicato: cambiare la foto cambia il sito */
  sulSito: boolean;
  /** la larghezza che serve lì, in pixel, perché non si veda sgranata */
  serve: number;
}

const POSTI: Record<string, string> = { copertina: 'in copertina', testo: 'nella pagina', galleria: 'nella pagina' };
const TESTI: Record<string, string> = { servizio: 'in testa alla pagina', settore: 'in testa alla pagina', metodo: 'in una delle fasi' };
const maiuscola = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Gli usi delle foto, per id. Senza `ids` tutte quelle usate: chi non c'è non è usata da nessuna parte. */
export async function usiDelleFoto(ids?: string[]): Promise<Map<string, Uso[]>> {
  if (ids && !ids.length) return new Map();
  const righe = await db().select().from(schema.usiMedia).where(ids ? inArray(schema.usiMedia.mediaId, ids) : undefined);
  const di = (entita: string) => [...new Set(righe.filter((u) => u.entita === entita).map((u) => u.entitaId))];
  const [idLavori, idPersone, chiavi] = [di('lavoro'), di('persona'), di('contenuto')];
  const [lavori, persone, contenuti] = await Promise.all([
    idLavori.length ? db().select({ id: schema.lavori.id, bozza: schema.lavori.bozza, stato: schema.lavori.stato }).from(schema.lavori).where(inArray(schema.lavori.id, idLavori)) : [],
    idPersone.length ? db().select({ id: schema.persone.id, dati: schema.persone.dati, visibile: schema.persone.visibile }).from(schema.persone).where(inArray(schema.persone.id, idPersone)) : [],
    chiavi.length ? db().select({ chiave: schema.contenuti.chiave, pubblicato: schema.contenuti.pubblicato }).from(schema.contenuti).where(inArray(schema.contenuti.chiave, chiavi)) : [],
  ]);

  const uso = (entita: string, id: string, ruoli: string[]): Uso | null => {
    if (entita === 'lavoro') {
      const l = lavori.find((r) => r.id === id);
      if (!l) return null;
      const posti = [...new Set(ruoli.map((r) => POSTI[r] ?? 'nella pagina'))].sort();
      return {
        chiave: `lavoro:${id}`, tipo: 'Lavoro', titolo: l.bozza.titolo, posto: maiuscola(posti.join(' e ')), href: `/admin/lavori/${id}/`,
        anteprima: `/admin/anteprima/lavori/${id}/`, sulSito: l.stato === 'pubblicato', serve: ruoli.includes('copertina') ? 1600 : 0,
      };
    }
    if (entita === 'persona') {
      const p = persone.find((r) => r.id === id);
      if (!p) return null;
      return {
        chiave: `persona:${id}`, tipo: 'Squadra', titolo: typeof p.dati.nome === 'string' ? p.dati.nome : 'Squadra', posto: 'Nel ritratto', href: `/admin/squadra/${id}/`,
        anteprima: `/admin/anteprima/squadra/${id}/`, sulSito: p.visibile, serve: 800,
      };
    }
    const v = voce(id);
    if (!v) return null;
    return {
      chiave: v.chiave, tipo: 'Testi', titolo: v.titolo, posto: maiuscola(TESTI[v.tipo] ?? 'nella pagina'), href: hrefVoce(v),
      anteprima: hrefVoce(v).replace('/admin/testi/', '/admin/anteprima/'), sulSito: contenuti.some((c) => c.chiave === id && c.pubblicato), serve: v.tipo === 'metodo' ? 0 : 1600,
    };
  };

  const perFoto = new Map<string, Map<string, { entita: string; id: string; ruoli: string[] }>>();
  for (const u of righe) {
    const suoi = perFoto.get(u.mediaId) ?? new Map<string, { entita: string; id: string; ruoli: string[] }>();
    perFoto.set(u.mediaId, suoi);
    const k = `${u.entita}:${u.entitaId}`;
    const c = suoi.get(k) ?? { entita: u.entita, id: u.entitaId, ruoli: [] };
    suoi.set(k, c);
    c.ruoli.push(u.ruolo);
  }
  return new Map(
    [...perFoto].map(([id, suoi]) => [
      id,
      [...suoi.values()]
        .flatMap((c) => uso(c.entita, c.id, c.ruoli) ?? [])
        // prima dove si vede di più: sul sito, poi in copertina
        .sort((a, b) => Number(b.sulSito) - Number(a.sulSito) || b.serve - a.serve || a.titolo.localeCompare(b.titolo, 'it')),
    ])
  );
}
