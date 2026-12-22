import { randomBytes } from 'node:crypto';
import { and, desc, like, lt, or } from 'drizzle-orm';
import { db, schema, type Esecutore } from './db/client';

/**
 * Il registro delle azioni del pannello: ogni modifica passa da qui. Con un
 * account solo non dice "chi", dice cosa, quando e da quale provenienza
 * (offuscata).
 */
export async function registra(
  voce: { azione: string; entita: string; entitaId?: string | null; dettagli?: unknown; ipHash?: string | null },
  esecutore: Esecutore = db()
): Promise<void> {
  await esecutore.insert(schema.registro).values({
    id: randomBytes(12).toString('base64url'),
    azione: voce.azione,
    entita: voce.entita,
    entitaId: voce.entitaId ?? null,
    dettagli: voce.dettagli ?? null,
    ipHash: voce.ipHash ?? null,
  });
}

/** Le parti della dashboard, per filtrare il registro: ognuna con l'inizio dei nomi delle sue azioni. */
export const PARTI = [
  { id: 'lavori', nome: 'Lavori', icona: 'galleria', inizi: ['lavor'] },
  { id: 'testi', nome: 'Testi', icona: 'paragrafo', inizi: ['contenuto.'] },
  { id: 'squadra', nome: 'Squadra', icona: 'persone', inizi: ['person'] },
  { id: 'foto', nome: 'Foto', icona: 'foto', inizi: ['media.'] },
  { id: 'backup', nome: 'Backup', icona: 'backup', inizi: ['backup.'] },
  { id: 'accessi', nome: 'Accessi', icona: 'chiave', inizi: ['accesso.', 'conferma.', 'account.'] },
] as const;
export type Parte = (typeof PARTI)[number];
export const parteDi = (azione: string): Parte | undefined => PARTI.find((p) => p.inizi.some((i) => azione.startsWith(i)));

export async function ultimeAzioni(limite = 100, filtro: { parte?: Parte | undefined; prima?: Date | undefined } = {}) {
  return db()
    .select()
    .from(schema.registro)
    .where(and(
      filtro.parte && or(...filtro.parte.inizi.map((i) => like(schema.registro.azione, `${i}%`))),
      filtro.prima && lt(schema.registro.creatoIl, filtro.prima)
    ))
    .orderBy(desc(schema.registro.creatoIl))
    .limit(limite);
}

/** Come si legge un'azione nel pannello. */
export const NOMI_AZIONI: Record<string, string> = {
  'accesso.riuscito': 'Accesso',
  'accesso.rifiutato': 'Accesso rifiutato',
  'accesso.bloccato': 'Accesso bloccato',
  'accesso.scollegato': 'Dispositivo scollegato',
  'conferma.rifiutata': 'Password di conferma sbagliata',
  'account.creato': 'Account creato',
  'account.email': 'Email cambiata',
  'account.password': 'Password cambiata',
  'media.caricato': 'Foto caricata',
  'media.modificato': 'Foto modificata',
  'media.eliminato': 'Foto eliminata',
  'media.alleggerito': 'Foto alleggerita',
  'backup.manuale': 'Backup a mano',
  'backup.scaricato': 'Backup scaricato',
  'backup.ripristinato': 'Backup ripristinato',
  'backup.eliminato': 'Backup eliminato',
  'lavoro.creato': 'Lavoro creato',
  'lavoro.salvato': 'Lavoro salvato in bozza',
  'lavoro.pubblicato': 'Lavoro pubblicato',
  'lavoro.archiviato': 'Lavoro archiviato',
  'lavoro.ripreso': 'Lavoro ripreso dall’archivio',
  'lavoro.eliminato': 'Lavoro eliminato',
  'lavoro.revisione': 'Versione di un lavoro ripresa',
  'lavoro.esempio': 'Contenuto del lavoro aggiornato',
  'lavori.scelti': 'Lavori in apertura cambiati',
  'lavori.ordinati': 'Ordine dei lavori cambiato',
  'lavori.importati': 'Lavori caricati',
  'lavori.caricati': 'Lavori caricati',
  'contenuto.salvato': 'Testo salvato in bozza',
  'contenuto.pubblicato': 'Testo pubblicato',
  'contenuto.revisione': 'Versione di un testo ripresa',
  'persona.creata': 'Persona aggiunta alla squadra',
  'persona.salvata': 'Persona salvata in bozza',
  'persona.pubblicata': 'Persona pubblicata in Studio',
  'persona.nascosta': 'Persona nascosta dal sito',
  'persona.revisione': 'Versione di una persona ripresa',
  'persona.eliminata': 'Persona tolta dalla squadra',
  'persone.ordinate': 'Ordine della squadra cambiato',
};
