import { sql } from 'drizzle-orm';
import { index, integer, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

/**
 * Schema del mini CMS, fase 1 (docs/CMS.md): accesso, media, registro, backup.
 * I contenuti (lavori, testi, squadra) arrivano con la fase 2, in una
 * migrazione loro.
 *
 * Convenzioni portate da ecole-universitaire: identificatori testuali generati
 * dall'applicazione, timestamp con fuso, nomi in italiano.
 */

// ── Accesso ──────────────────────────────────────────────────────────────

/**
 * L'unico account del pannello (deciso il 10-12-2026): email e password, niente
 * ruoli. È una tabella e non due variabili d'ambiente perché la password si
 * cambia dal pannello e il blocco dei tentativi va ricordato.
 */
export const account = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    email: text('email').notNull(),
    /** scrypt di node:crypto, vedi src/lib/server/auth/password.ts */
    passwordHash: text('password_hash').notNull(),
    tentativiFalliti: integer('tentativi_falliti').notNull().default(0),
    bloccatoFinoA: timestamp('bloccato_fino_a', { withTimezone: true }),
    ultimoAccessoIl: timestamp('ultimo_accesso_il', { withTimezone: true }),
    creatoIl: timestamp('creato_il', { withTimezone: true }).notNull().defaultNow(),
    aggiornatoIl: timestamp('aggiornato_il', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('account_email_unica').on(sql`lower(${t.email})`)]
);

export const sessioni = pgTable(
  'sessioni',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id')
      .notNull()
      .references(() => account.id, { onDelete: 'cascade' }),
    /** In tabella l'hash del token, mai il token: un dump non apre il pannello. */
    tokenHash: text('token_hash').notNull(),
    scadeIl: timestamp('scade_il', { withTimezone: true }).notNull(),
    ipHash: text('ip_hash'),
    userAgent: text('user_agent'),
    /** Conferme della password in corso o sbagliate (src/lib/server/auth/accesso.ts). */
    conferme: integer('conferme').notNull().default(0),
    creataIl: timestamp('creata_il', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('sessioni_token_unico').on(t.tokenHash), index('sessioni_account').on(t.accountId)]
);

/**
 * Tentativi falliti per provenienza. In ecole il blocco era solo per account:
 * con un account solo, chi prova da un indirizzo bloccherebbe fuori anche lo
 * studio. Qui si blocca prima l'indirizzo, e l'account solo come ultima difesa.
 * L'IP non si salva mai in chiaro: hash con un sale che cambia ogni giorno.
 */
export const accessiFalliti = pgTable('accessi_falliti', {
  ipHash: text('ip_hash').primaryKey(),
  tentativi: integer('tentativi').notNull().default(0),
  bloccatoFinoA: timestamp('bloccato_fino_a', { withTimezone: true }),
  aggiornatoIl: timestamp('aggiornato_il', { withTimezone: true }).notNull().defaultNow(),
});

/** Traccia di ogni modifica: cosa, quando, su quale oggetto. */
export const registro = pgTable(
  'registro',
  {
    id: text('id').primaryKey(),
    azione: text('azione').notNull(),
    entita: text('entita').notNull(),
    entitaId: text('entita_id'),
    dettagli: jsonb('dettagli'),
    ipHash: text('ip_hash'),
    creatoIl: timestamp('creato_il', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('registro_data').on(t.creatoIl), index('registro_entita').on(t.entita, t.entitaId)]
);

// ── Media ────────────────────────────────────────────────────────────────

export interface Variante {
  chiave: string;
  formato: 'avif' | 'webp';
  larghezza: number;
  byte: number;
}

export const media = pgTable(
  'media',
  {
    id: text('id').primaryKey(),
    /** Chiave dell'originale ridotto nell'archivio (R2 o disco), mai un percorso assoluto. */
    chiave: text('chiave').notNull(),
    nomeOriginale: text('nome_originale').notNull(),
    mime: text('mime').notNull(),
    /** Byte dell'originale salvato più quelli delle varianti: è lo spazio che occupa. */
    byte: integer('byte').notNull(),
    larghezza: integer('larghezza').notNull(),
    altezza: integer('altezza').notNull(),
    testoAlternativo: text('testo_alternativo'),
    didascalia: text('didascalia'),
    /**
     * Punto di fuoco in percentuale (0-100): cosa non va tagliato quando la foto
     * riempie una cornice di proporzioni diverse. Diventa `object-position`.
     */
    fuocoX: integer('fuoco_x').notNull().default(50),
    fuocoY: integer('fuoco_y').notNull().default(50),
    varianti: jsonb('varianti').$type<Variante[]>().notNull().default(sql`'[]'::jsonb`),
    /** Impronta del file caricato: lo stesso file due volte è un media solo. */
    sha256: text('sha256').notNull(),
    creatoIl: timestamp('creato_il', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('media_chiave_unica').on(t.chiave), uniqueIndex('media_sha256_unico').on(t.sha256), index('media_data').on(t.creatoIl)]
);

// ── Backup ───────────────────────────────────────────────────────────────

export const esitoBackup = pgEnum('esito_backup', ['riuscito', 'fallito']);

/**
 * Diario dei backup, riusciti e falliti. Serve ad accorgersi quando il backup
 * smette di essere fatto, che è la cosa che conta: il pannello lo mostra.
 */
export const backupEseguiti = pgTable(
  'backup_eseguiti',
  {
    id: text('id').primaryKey(),
    esito: esitoBackup('esito').notNull(),
    chiave: text('chiave'),
    byte: integer('byte'),
    righe: integer('righe'),
    /** `disco` o `r2`: dice se il backup è davvero fuori dal server. */
    archivio: text('archivio'),
    messaggio: text('messaggio'),
    /** `pannello` o `automatico` */
    origine: text('origine').notNull().default('automatico'),
    creatoIl: timestamp('creato_il', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('backup_eseguiti_data').on(t.creatoIl)]
);
