import { sql } from 'drizzle-orm';
import { boolean, check, index, integer, jsonb, pgEnum, pgTable, primaryKey, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';
import type { DatiLavoro } from '../lavori/dati';

/**
 * Schema del mini CMS (docs/CMS.md). Fase 1: accesso, media, registro,
 * backup. Fase 2: lavori, usi dei media, revisioni, svuotamenti della cache.
 * Fase 3: contenuti a struttura fissa (servizi, settori, metodo, studio) e squadra.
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
    /** Chiave del file più grande nell'archivio (R2 o disco), mai un percorso assoluto. */
    chiave: text('chiave').notNull(),
    nomeOriginale: text('nome_originale').notNull(),
    mime: text('mime').notNull(),
    /** Byte di tutti i file della foto: è lo spazio che occupa. */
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

// ── Lavori ───────────────────────────────────────────────────────────────

export const statoLavoro = pgEnum('stato_lavoro', ['bozza', 'pubblicato', 'archiviato']);

/**
 * I lavori. `bozza` è la copia che il pannello modifica, `pubblicato` quella
 * che il sito mostra (src/lib/server/lavori/dati.ts): pubblicare copia l'una
 * nell'altra. Lo slug sta fuori dai dati perché è l'indirizzo: dopo la prima
 * pubblicazione non cambia più, per non rompere i link.
 *
 * `cornice` è la posizione nella cornice della home (1, 2 o 3). L'indice
 * unico e il controllo sui valori fanno sì che i lavori in apertura siano al
 * massimo tre anche con due salvataggi insieme: la regola sta nel database,
 * non solo nel modulo.
 */
export const lavori = pgTable(
  'lavori',
  {
    id: text('id').primaryKey(),
    slug: text('slug').notNull(),
    stato: statoLavoro('stato').notNull().default('bozza'),
    bozza: jsonb('bozza').$type<DatiLavoro>().notNull(),
    pubblicato: jsonb('pubblicato').$type<DatiLavoro>(),
    ordine: integer('ordine').notNull().default(0),
    cornice: integer('cornice'),
    pubblicatoIl: timestamp('pubblicato_il', { withTimezone: true }),
    creatoIl: timestamp('creato_il', { withTimezone: true }).notNull().defaultNow(),
    aggiornatoIl: timestamp('aggiornato_il', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('lavori_slug_unico').on(t.slug),
    uniqueIndex('lavori_cornice_unica').on(t.cornice),
    check('lavori_cornice_da_1_a_3', sql`${t.cornice} is null or ${t.cornice} between 1 and 3`),
    index('lavori_ordine').on(t.ordine),
  ]
);

// ── Contenuti a struttura fissa e squadra (fase 3) ───────────────────────

/**
 * Le voci che esistono sempre, in numero fisso: le pagine dei cinque servizi e
 * dei sei settori, il metodo, gli strumenti e i clienti. La chiave dice quale
 * (`servizio:fotografia`, `settore:yachting`, `metodo`, `studio`): la voce non
 * si crea né si cancella dal pannello, si scrive la prima volta che si salva.
 * Finché non c'è, il sito usa i testi di src/dati/ (src/lib/server/contenuti/).
 *
 * `bozza` e `pubblicato` come nei lavori. Per metodo e studio si salvano
 * insieme: lì non c'è anteprima.
 */
export const contenuti = pgTable('contenuti', {
  chiave: text('chiave').primaryKey(),
  bozza: jsonb('bozza').$type<Record<string, unknown>>().notNull(),
  pubblicato: jsonb('pubblicato').$type<Record<string, unknown>>(),
  pubblicatoIl: timestamp('pubblicato_il', { withTimezone: true }),
  aggiornatoIl: timestamp('aggiornato_il', { withTimezone: true }).notNull().defaultNow(),
});

/**
 * La squadra, in Studio (deciso il 10-12-2026). Solo contenuto: nessuna
 * persona ha un accesso al pannello. Si salva e si vede subito, se `visibile`.
 */
export const persone = pgTable(
  'persone',
  {
    id: text('id').primaryKey(),
    /** La copia che la dashboard modifica. */
    dati: jsonb('dati').$type<Record<string, unknown>>().notNull(),
    /**
     * Quella che esce in Studio (dal 22-12-2026). Vuota in una persona visibile
     * vuol dire che non ha modifiche in sospeso: escono i `dati`. Così valgono
     * anche le righe e i backup di prima.
     */
    pubblicato: jsonb('pubblicato').$type<Record<string, unknown>>(),
    visibile: boolean('visibile').notNull().default(true),
    ordine: integer('ordine').notNull().default(0),
    creatoIl: timestamp('creato_il', { withTimezone: true }).notNull().defaultNow(),
    aggiornatoIl: timestamp('aggiornato_il', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('persone_ordine').on(t.ordine)]
);

/**
 * Chi usa quale media, ricalcolato a ogni salvataggio nella stessa
 * transazione. Serve a due cose: dire "questa foto è usata da..." e impedire
 * di cancellarla. Il vincolo `restrict` è l'ultima difesa: anche un errore
 * del pannello non può lasciare un lavoro con una foto che non c'è più.
 */
export const usiMedia = pgTable(
  'usi_media',
  {
    mediaId: text('media_id')
      .notNull()
      .references(() => media.id, { onDelete: 'restrict' }),
    entita: text('entita').notNull(),
    entitaId: text('entita_id').notNull(),
    /** copertina, galleria, testo */
    ruolo: text('ruolo').notNull(),
  },
  (t) => [primaryKey({ columns: [t.mediaId, t.entita, t.entitaId, t.ruolo] }), index('usi_media_entita').on(t.entita, t.entitaId)]
);

/** Le ultime versioni salvate di ogni contenuto (ne restano 12), per tornare indietro. */
export const revisioni = pgTable(
  'revisioni',
  {
    id: text('id').primaryKey(),
    entita: text('entita').notNull(),
    entitaId: text('entita_id').notNull(),
    dati: jsonb('dati').notNull(),
    /** salvato, pubblicato, ripristinato */
    motivo: text('motivo').notNull(),
    creataIl: timestamp('creata_il', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('revisioni_entita').on(t.entita, t.entitaId, t.creataIl)]
);

/**
 * Indirizzi da far svuotare a Cloudflare quando la prima chiamata è fallita:
 * si riprovano finché riesce (src/lib/server/cache.ts).
 */
export const svuotamenti = pgTable('svuotamenti', {
  url: text('url').primaryKey(),
  tentativi: integer('tentativi').notNull().default(0),
  ultimoErrore: text('ultimo_errore'),
  creatoIl: timestamp('creato_il', { withTimezone: true }).notNull().defaultNow(),
});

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
