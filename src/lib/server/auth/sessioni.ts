import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gt, lt } from 'drizzle-orm';
import type { AstroCookies } from 'astro';
import { db, schema } from '../db/client';

/**
 * Sessioni del pannello (da ecole-universitaire).
 *
 * Il cookie porta un token casuale da 256 bit; in tabella va solo il suo hash
 * SHA-256, così un dump del database non apre il pannello. Niente firma sul
 * cookie: il token non si indovina e la sua validità la decide la tabella.
 */
const NOME_COOKIE = 'up_sessione';
const DURATA_ORE = 8;

export interface Sessione {
  id: string;
  accountId: string;
  email: string;
}

function impronta(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Hash dell'IP con un sale che cambia ogni giorno: conta i tentativi per
 * provenienza senza tenere un registro di chi visita.
 */
export function ipOffuscato(ip: string | undefined, segreto: string): string | null {
  if (!ip) return null;
  const giorno = new Date().toISOString().slice(0, 10);
  return createHash('sha256').update(`${giorno}:${segreto}:${ip}`).digest('hex').slice(0, 32);
}

export async function apriSessione(
  accountId: string,
  dati: { ipHash: string | null; userAgent: string | null }
): Promise<{ token: string; scadeIl: Date }> {
  const token = randomBytes(32).toString('base64url');
  const scadeIl = new Date(Date.now() + DURATA_ORE * 60 * 60 * 1000);
  // a ogni accesso si puliscono le sessioni scadute: senza cron, e con un
  // account solo sono poche righe
  await db().delete(schema.sessioni).where(lt(schema.sessioni.scadeIl, new Date()));
  await db()
    .insert(schema.sessioni)
    .values({
      id: randomBytes(16).toString('base64url'),
      accountId,
      tokenHash: impronta(token),
      scadeIl,
      ipHash: dati.ipHash,
      userAgent: dati.userAgent?.slice(0, 300) ?? null,
    });
  return { token, scadeIl };
}

/**
 * `secure` sempre, tranne su http://localhost in sviluppo, dove il browser lo
 * accetta comunque ma Node non vede TLS. `strict`: nessun flusso del pannello
 * arriva da un altro sito, quindi il cookie non deve mai viaggiare cross-site.
 */
export function scriviCookie(cookies: AstroCookies, token: string, scadeIl: Date): void {
  cookies.set(NOME_COOKIE, token, { httpOnly: true, secure: true, sameSite: 'strict', path: '/', expires: scadeIl });
}

export async function leggiSessione(cookies: AstroCookies): Promise<Sessione | null> {
  const token = cookies.get(NOME_COOKIE)?.value;
  if (!token) return null;
  const righe = await db()
    .select({ id: schema.sessioni.id, accountId: schema.account.id, email: schema.account.email })
    .from(schema.sessioni)
    .innerJoin(schema.account, eq(schema.account.id, schema.sessioni.accountId))
    .where(and(eq(schema.sessioni.tokenHash, impronta(token)), gt(schema.sessioni.scadeIl, new Date())))
    .limit(1);
  return righe[0] ?? null;
}

export async function chiudiSessione(cookies: AstroCookies): Promise<void> {
  const token = cookies.get(NOME_COOKIE)?.value;
  if (token) await db().delete(schema.sessioni).where(eq(schema.sessioni.tokenHash, impronta(token)));
  cookies.delete(NOME_COOKIE, { path: '/' });
}

/** Chiude tutte le altre sessioni: al cambio di email o password. */
export async function chiudiAltreSessioni(accountId: string, tranne: string): Promise<void> {
  const altre = await db()
    .select({ id: schema.sessioni.id })
    .from(schema.sessioni)
    .where(eq(schema.sessioni.accountId, accountId));
  for (const s of altre) {
    if (s.id !== tranne) await db().delete(schema.sessioni).where(eq(schema.sessioni.id, s.id));
  }
}
