import { randomBytes } from 'node:crypto';
import { desc } from 'drizzle-orm';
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

export async function ultimeAzioni(limite = 100) {
  return db().select().from(schema.registro).orderBy(desc(schema.registro.creatoIl)).limit(limite);
}

/** Come si legge un'azione nel pannello. */
export const NOMI_AZIONI: Record<string, string> = {
  'accesso.riuscito': 'Accesso',
  'accesso.rifiutato': 'Accesso rifiutato',
  'accesso.bloccato': 'Accesso bloccato',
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
