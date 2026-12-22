/**
 * Svuotare la cache di Cloudflare dopo una pubblicazione (docs/CMS.md,
 * "Pubblicare"). Le pagine su richiesta escono con `s-maxage` lungo: senza
 * svuotamento il sito mostrerebbe la versione vecchia fino a un giorno.
 *
 * Si svuotano solo gli indirizzi toccati, mai tutta la zona: la zona dello
 * staging (redergo.net) è condivisa con altri siti.
 *
 * Se la chiamata fallisce, gli indirizzi restano nella tabella `svuotamenti`
 * e si riprovano ogni cinque minuti (e a ogni nuova pubblicazione). Il
 * pannello mostra quelli in sospeso. Senza `CF_ZONE_ID` e `CF_API_TOKEN` non
 * si fa niente: in locale e dove Cloudflare non c'è, la cache non esiste.
 */
import { eq, inArray, sql } from 'drizzle-orm';
import { db, schema } from './db/client';

const API = 'https://api.cloudflare.com/client/v4';
/** Cloudflare accetta al massimo 30 indirizzi per chiamata. */
const PER_CHIAMATA = 30;
const OGNI = 5 * 60_000;

function config() {
  const zona = process.env.CF_ZONE_ID;
  const token = process.env.CF_API_TOKEN;
  const sito = process.env.SITE_URL;
  return zona && token && sito ? { zona, token, sito } : null;
}

export const cacheConfigurata = () => config() !== null;

/** Da percorso ("/lavori/") a indirizzo completo, con il dominio del sito. */
function assoluto(percorso: string, sito: string): string {
  return new URL(percorso, sito).href;
}

async function chiama(urls: string[], zona: string, token: string): Promise<string | null> {
  try {
    const r = await fetch(`${API}/zones/${zona}/purge_cache`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ files: urls }),
      signal: AbortSignal.timeout(15_000),
    });
    if (r.ok) return null;
    const corpo = (await r.json().catch(() => null)) as { errors?: { message: string }[] } | null;
    return `Cloudflare ${r.status}: ${corpo?.errors?.map((e) => e.message).join(', ') ?? r.statusText}`;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

/** Quando l'aggiornamento del sito resta indietro: come si dice nella dashboard. */
export const SITO_IN_RITARDO = 'Per qualche minuto il sito può mostrare ancora la versione di prima. Si aggiorna da solo, non serve rifare niente.';

export interface EsitoSvuotamento {
  /** false solo se qualcosa è rimasto da riprovare */
  ok: boolean;
  indirizzi: number;
  errore?: string;
  /** la cache non c'è (manca la configurazione): niente da fare */
  spento?: boolean;
}

/**
 * Svuota questi percorsi, più quelli rimasti in sospeso da prima. Non lancia
 * mai: un errore di Cloudflare non deve far fallire una pubblicazione, che a
 * quel punto è già scritta nel database.
 */
export async function svuota(percorsi: string[]): Promise<EsitoSvuotamento> {
  const c = config();
  if (!c) return { ok: true, indirizzi: 0, spento: true };
  const nuovi = [...new Set(percorsi.map((p) => assoluto(p, c.sito)))];
  const sospesi = (await db().select({ url: schema.svuotamenti.url }).from(schema.svuotamenti)).map((r) => r.url);
  const tutti = [...new Set([...nuovi, ...sospesi])];
  let errore: string | undefined;
  for (let i = 0; i < tutti.length; i += PER_CHIAMATA) {
    const gruppo = tutti.slice(i, i + PER_CHIAMATA);
    const e = await chiama(gruppo, c.zona, c.token);
    if (e === null) {
      await db().delete(schema.svuotamenti).where(inArray(schema.svuotamenti.url, gruppo));
    } else {
      errore = e;
      for (const url of gruppo) {
        await db()
          .insert(schema.svuotamenti)
          .values({ url, tentativi: 1, ultimoErrore: e })
          .onConflictDoUpdate({
            target: schema.svuotamenti.url,
            set: { tentativi: sql`${schema.svuotamenti.tentativi} + 1`, ultimoErrore: e },
          });
      }
    }
  }
  return errore ? { ok: false, indirizzi: tutti.length, errore } : { ok: true, indirizzi: tutti.length };
}

/** Quanti indirizzi aspettano ancora di essere svuotati, per il pannello. */
export async function inSospeso(): Promise<{ n: number; errore: string | null }> {
  const righe = await db().select().from(schema.svuotamenti);
  return { n: righe.length, errore: righe[0]?.ultimoErrore ?? null };
}

/** Toglie un indirizzo dai sospesi (per le prove e per chi lo ha svuotato a mano). */
export async function dimentica(url: string): Promise<void> {
  await db().delete(schema.svuotamenti).where(eq(schema.svuotamenti.url, url));
}

let avviato = false;
/** Riprova i sospesi ogni cinque minuti, nello stesso processo del sito. */
export function avviaRitentativi(): void {
  if (avviato || !config()) return;
  avviato = true;
  const t = setInterval(() => {
    void (async () => {
      const [r] = await db().select({ n: sql<number>`count(*)::int` }).from(schema.svuotamenti);
      if ((r?.n ?? 0) > 0) await svuota([]);
    })().catch(() => {});
  }, OGNI);
  t.unref();
}
