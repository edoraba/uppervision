import { randomBytes } from 'node:crypto';
import { count, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '../db/client';
import { envServer } from '../env';
import { registra } from '../registro';
import { hashPassword, verificaPassword } from './password';

/**
 * L'accesso al pannello, con tutte le decisioni di sicurezza in un posto solo.
 * Un account solo, email e password (docs/CMS.md, "Accesso").
 *
 * 1. Un solo messaggio per ogni fallimento: email sbagliata e password
 *    sbagliata rispondono uguale, e costano lo stesso tempo (si verifica
 *    comunque contro un hash finto).
 * 2. Blocco crescente **per provenienza** dopo 5 errori, e **per account** dopo
 *    20. Con un account solo il blocco per account, da solo, lo userebbe chiunque
 *    per chiudere fuori lo studio: quello per IP ferma chi prova, quello per
 *    account resta l'ultima difesa contro chi cambia indirizzo.
 * 3. Il primo account nasce da ADMIN_EMAIL e ADMIN_PASSWORD, una volta, a
 *    tabella vuota. Poi le variabili non contano più: email e password si
 *    cambiano dal pannello.
 */

export const schemaAccesso = z.object({
  email: z.email(),
  password: z.string().min(1).max(500),
});

export type EsitoAccesso =
  | { stato: 'ok'; accountId: string }
  | { stato: 'rifiutato' }
  | { stato: 'bloccato'; finoA: Date };

const ERRORI_PER_IP = 5;
const ERRORI_PER_ACCOUNT = 20;
const MINUTI = [1, 5, 15, 60];
const minutiDiBlocco = (tentativi: number, soglia: number) =>
  MINUTI[Math.min(Math.max(0, tentativi - soglia), MINUTI.length - 1)] ?? 60;

let hashFinto: Promise<string> | null = null;
const hashDiConfronto = () => (hashFinto ??= hashPassword(randomBytes(24).toString('base64url')));

/** Crea l'account dalle variabili d'ambiente se la tabella è vuota. */
export async function assicuraAccount(): Promise<'esiste' | 'creato' | 'manca'> {
  const [riga] = await db().select({ n: count() }).from(schema.account);
  if ((riga?.n ?? 0) > 0) return 'esiste';
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = envServer();
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return 'manca';
  const creati = await db()
    .insert(schema.account)
    .values({ id: randomBytes(12).toString('base64url'), email: ADMIN_EMAIL, passwordHash: await hashPassword(ADMIN_PASSWORD) })
    .onConflictDoNothing()
    .returning({ id: schema.account.id });
  if (creati[0]) await registra({ azione: 'account.creato', entita: 'account', entitaId: creati[0].id });
  return 'creato';
}

async function bloccoIp(ipHash: string): Promise<Date | null> {
  const [riga] = await db().select().from(schema.accessiFalliti).where(eq(schema.accessiFalliti.ipHash, ipHash)).limit(1);
  return riga?.bloccatoFinoA && riga.bloccatoFinoA > new Date() ? riga.bloccatoFinoA : null;
}

async function erroreIp(ipHash: string): Promise<void> {
  const [riga] = await db()
    .insert(schema.accessiFalliti)
    .values({ ipHash, tentativi: 1 })
    .onConflictDoUpdate({
      target: schema.accessiFalliti.ipHash,
      set: { tentativi: sql`${schema.accessiFalliti.tentativi} + 1`, aggiornatoIl: new Date() },
    })
    .returning({ tentativi: schema.accessiFalliti.tentativi });
  const tentativi = riga?.tentativi ?? 1;
  if (tentativi >= ERRORI_PER_IP) {
    const finoA = new Date(Date.now() + minutiDiBlocco(tentativi, ERRORI_PER_IP) * 60_000);
    await db().update(schema.accessiFalliti).set({ bloccatoFinoA: finoA }).where(eq(schema.accessiFalliti.ipHash, ipHash));
  }
}

/**
 * Un errore in più sull'account, contato dentro il database: con due richieste
 * insieme, leggere il numero e riscriverlo +1 ne perderebbe una.
 */
async function erroreAccount(accountId: string): Promise<void> {
  const [riga] = await db()
    .update(schema.account)
    .set({ tentativiFalliti: sql`${schema.account.tentativiFalliti} + 1` })
    .where(eq(schema.account.id, accountId))
    .returning({ tentativi: schema.account.tentativiFalliti });
  const tentativi = riga?.tentativi ?? 0;
  if (tentativi >= ERRORI_PER_ACCOUNT) {
    const finoA = new Date(Date.now() + minutiDiBlocco(tentativi, ERRORI_PER_ACCOUNT) * 60_000);
    await db().update(schema.account).set({ bloccatoFinoA: finoA }).where(eq(schema.account.id, accountId));
  }
}

export async function tentaAccesso(dati: z.infer<typeof schemaAccesso>, ipHash: string | null): Promise<EsitoAccesso> {
  const ip = ipHash ?? 'sconosciuto';
  const bloccatoIp = await bloccoIp(ip);
  if (bloccatoIp) return { stato: 'bloccato', finoA: bloccatoIp };

  await assicuraAccount();
  const [account] = await db()
    .select()
    .from(schema.account)
    .where(eq(sql`lower(${schema.account.email})`, dati.email.toLowerCase()))
    .limit(1);

  if (!account) {
    await verificaPassword(dati.password, await hashDiConfronto());
    await erroreIp(ip);
    return { stato: 'rifiutato' };
  }
  if (account.bloccatoFinoA && account.bloccatoFinoA > new Date()) {
    return { stato: 'bloccato', finoA: account.bloccatoFinoA };
  }

  const esito = await verificaPassword(dati.password, account.passwordHash);
  if (!esito.valida) {
    await erroreAccount(account.id);
    await erroreIp(ip);
    return { stato: 'rifiutato' };
  }

  await db()
    .update(schema.account)
    .set({
      tentativiFalliti: 0,
      bloccatoFinoA: null,
      ultimoAccessoIl: new Date(),
      ...(esito.daRiaggiornare ? { passwordHash: await hashPassword(dati.password) } : {}),
    })
    .where(eq(schema.account.id, account.id));
  await db().delete(schema.accessiFalliti).where(eq(schema.accessiFalliti.ipHash, ip));
  return { stato: 'ok', accountId: account.id };
}

/**
 * Per le operazioni pericolose: si riscrive la password prima di procedere.
 * Gli errori contano come quelli dell'accesso, sull'account e sulla
 * provenienza: chi ha rubato una sessione non può usare questo modulo per
 * indovinare la password senza limiti. Con l'account bloccato si rifiuta
 * senza nemmeno verificare.
 */
export async function confermaPassword(accountId: string, password: string, ipHash: string | null): Promise<boolean> {
  const ip = ipHash ?? 'sconosciuto';
  const [account] = await db().select().from(schema.account).where(eq(schema.account.id, accountId)).limit(1);
  if (!account || password.length === 0) return false;
  if ((account.bloccatoFinoA && account.bloccatoFinoA > new Date()) || (await bloccoIp(ip))) return false;
  if ((await verificaPassword(password, account.passwordHash)).valida) return true;
  await erroreAccount(account.id);
  await erroreIp(ip);
  await registra({ azione: 'accesso.rifiutato', entita: 'account', entitaId: account.id, dettagli: { conferma: true }, ipHash });
  return false;
}

export async function cambiaEmail(accountId: string, email: string): Promise<void> {
  await db().update(schema.account).set({ email, aggiornatoIl: new Date() }).where(eq(schema.account.id, accountId));
}

export async function cambiaPassword(accountId: string, nuova: string): Promise<void> {
  await db()
    .update(schema.account)
    .set({ passwordHash: await hashPassword(nuova), aggiornatoIl: new Date() })
    .where(eq(schema.account.id, accountId));
}
