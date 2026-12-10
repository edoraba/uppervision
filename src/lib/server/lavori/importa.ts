/**
 * Importa i 12 lavori di prova del sito (src/dati/catalogo.ts) nel CMS, con
 * le loro foto prese dal CDN di Wix e passate dalla stessa pipeline dei
 * caricamenti (riduzione, EXIF via, varianti). Deciso il 10-12-2026: il
 * pannello parte con i lavori che il sito mostra già, e il cliente li
 * corregge o li sostituisce. Ognuno resta segnato "di prova" finché non si
 * toglie il segno.
 *
 * Si fa una volta, a tabella vuota. Gira in sottofondo: dodici foto da
 * preparare e spedire a R2 richiedono più dei 100 secondi che Cloudflare
 * concede a una richiesta. Il pannello legge `statoImportazione()` e si
 * aggiorna da solo finché non finisce.
 *
 * Quando arriveranno gli originali dal cliente si caricano dal pannello: la
 * foto nuova sostituisce quella Wix nel lavoro, e quella vecchia resta tra le
 * foto non usate, da eliminare.
 */
import { randomBytes } from 'node:crypto';
import { count, eq } from 'drizzle-orm';
import { LAVORI } from '../../../dati/catalogo';
import { FOTO, wix } from '../../../dati/foto';
import { db, schema } from '../db/client';
import { registra } from '../registro';
import { caricaFoto } from '../media/deposito';
import { svuota } from '../cache';
import { datiVuoti, type DatiLavoro } from './dati';
import { dimenticaLettura } from './lettura';
import { percorso } from '../../percorsi';

interface Stato {
  inCorso: boolean;
  fatte: number;
  totale: number;
  errore: string | null;
  finitaIl: Date | null;
}
const stato: Stato = { inCorso: false, fatte: 0, totale: 0, errore: null, finitaIl: null };

export const statoImportazione = (): Readonly<Stato> => stato;

export async function siPuoImportare(): Promise<boolean> {
  const [r] = await db().select({ n: count() }).from(schema.lavori);
  return (r?.n ?? 0) === 0 && !stato.inCorso;
}

async function scarica(url: string): Promise<Buffer> {
  // Accept JPEG: Wix sceglie il formato dall'Accept, e la pipeline vuole l'originale migliore
  const r = await fetch(url, { headers: { accept: 'image/jpeg' }, signal: AbortSignal.timeout(60_000) });
  if (!r.ok) throw new Error(`Wix ha risposto ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

const testoDiProva = (titolo: string, luogo: string) => ({
  type: 'doc' as const,
  content: [
    {
      type: 'paragraph' as const,
      content: [
        {
          type: 'text' as const,
          text: `${titolo}, ${luogo}. Testo di prova: qui il cliente racconta il lavoro dalla dashboard, cioè il luogo, la quota scelta, la luce e che cosa abbiamo consegnato.`,
        },
      ],
    },
  ],
});

async function esegui(ipHash: string | null): Promise<void> {
  const righe: (typeof schema.lavori.$inferInsert)[] = [];
  for (const [k, l] of LAVORI.entries()) {
    const chiave = l.foto as keyof typeof FOTO;
    const dati = await scarica(wix(chiave, 3200));
    const file = new File([new Uint8Array(dati)], `${chiave}.jpg`, { type: 'image/jpeg' });
    const { media } = await caricaFoto(file, ipHash);
    if (!media.testoAlternativo) {
      await db().update(schema.media).set({ testoAlternativo: FOTO[chiave].alt }).where(eq(schema.media.id, media.id));
    }
    const d: DatiLavoro = {
      ...datiVuoti(l.titolo),
      servizio: l.servizio,
      settore: l.settore,
      luogo: l.luogo,
      copertina: media.id,
      corpo: testoDiProva(l.titolo, l.luogo),
      segnaposto: true,
    };
    righe.push({
      id: randomBytes(12).toString('base64url'),
      slug: l.slug,
      stato: 'pubblicato',
      bozza: d,
      pubblicato: d,
      ordine: k + 1,
      cornice: l.cornice ?? null,
      pubblicatoIl: new Date(),
    });
    stato.fatte = k + 1;
  }
  await db().transaction(async (tx) => {
    await tx.insert(schema.lavori).values(righe);
    await tx.insert(schema.usiMedia).values(
      righe.map((r) => ({ mediaId: r.bozza.copertina!, entita: 'lavoro', entitaId: r.id, ruolo: 'copertina' }))
    );
    await registra({ azione: 'lavori.importati', entita: 'lavoro', dettagli: { n: righe.length }, ipHash }, tx);
  });
  dimenticaLettura();
  await svuota([percorso.home, percorso.lavori, ...righe.map((r) => percorso.lavoro(r.slug))]);
}

/** Avvia l'importazione in sottofondo. False se non si può (già fatta o in corso). */
export async function avviaImportazione(ipHash: string | null): Promise<boolean> {
  if (!(await siPuoImportare())) return false;
  Object.assign(stato, { inCorso: true, fatte: 0, totale: LAVORI.length, errore: null, finitaIl: null });
  void esegui(ipHash)
    .catch((e: unknown) => {
      stato.errore = e instanceof Error ? e.message : String(e);
      console.error('Importazione dei lavori di prova:', e);
    })
    .finally(() => {
      stato.inCorso = false;
      stato.finitaIl = new Date();
    });
  return true;
}
