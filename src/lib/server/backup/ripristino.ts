import { z } from 'zod';
import { db } from '../db/client';
import { envServer } from '../env';
import { chiaveDiCifratura, spacchetta } from './formato';
import { tabelleDaSalvare } from './tabelle';
import { dopoRipristino } from '../lavori/deposito';
import { dopoRipristinoContenuti } from '../contenuti/deposito';
import { messaggioSicuro } from '../errori';

/**
 * Il ripristino da un file di backup.
 *
 * TUTTO O NIENTE. Una transazione sola: si svuotano le tabelle e si reinserisce, e
 * se qualcosa non torna Postgres annulla l'intero blocco. Un ripristino che
 * fallisce a metà lascerebbe un database mezzo vuoto, cioè il guaio peggiore di
 * quello che stava rimediando. Per lo stesso motivo il file si legge e si valida
 * **prima** di toccare qualunque riga: se il file è rotto o la chiave è sbagliata
 * non si comincia nemmeno.
 *
 * CHI RESTA FUORI. Le sessioni non sono nel backup, e svuotare `account` le fa
 * cadere in cascata: dopo un ripristino si rientra con la password che c'era nel
 * backup, compreso chi lo ha appena lanciato. È voluto. Il diario dei backup non viene
 * toccato: è la cronaca di questo server, non del database che si sta rimettendo
 * dentro.
 *
 * PERCHÉ STA NEL PANNELLO E NON IN UNO SCRIPT. Il database vive nella rete interna
 * dei container e da fuori non si raggiunge, quindi uno script da riga di comando
 * andrebbe comunque eseguito dentro l'applicazione; e un secondo programma che apre
 * i file di backup vorrebbe dire una seconda implementazione del formato e della
 * cifratura, da tenere allineata. Una sola, qui.
 */

/** L'intestazione del file. Se non combacia, non si prosegue. */
const schemaIntestazione = z.object({
  formato: z.literal(1),
  creatoIl: z.string(),
  tabelle: z.array(z.string()),
});

const schemaRiga = z.object({
  t: z.string(),
  r: z.record(z.string(), z.unknown()),
});

export interface EsitoRipristino {
  ok: boolean;
  /** Quante righe sono rientrate, per tabella. */
  conteggi?: Record<string, number>;
  creatoIl?: string;
  messaggio?: string;
}

/**
 * Legge il file e lo divide per tabella, senza scrivere niente. Separata dal
 * ripristino perché è la parte che può dire "questo file non va bene" mentre il
 * database è ancora intatto.
 */
function interpreta(testo: string): {
  intestazione: z.infer<typeof schemaIntestazione>;
  righePerTabella: Map<string, object[]>;
} {
  const linee = testo.split('\n').filter((linea) => linea.trim().length > 0);
  const prima = linee.shift();
  if (!prima) throw new Error('Il backup è vuoto.');

  let intestazioneGrezza: unknown;
  try {
    intestazioneGrezza = JSON.parse(prima);
  } catch {
    throw new Error('La prima riga del backup non è leggibile.');
  }
  const intestazione = schemaIntestazione.safeParse(intestazioneGrezza);
  if (!intestazione.success) {
    throw new Error(
      'L’intestazione del backup non è quella attesa: è stato scritto da una versione diversa del sito.'
    );
  }

  const conosciute = new Set(tabelleDaSalvare().map((tabella) => tabella.nome));
  const righePerTabella = new Map<string, object[]>();

  for (const [indice, linea] of linee.entries()) {
    let grezza: unknown;
    try {
      grezza = JSON.parse(linea);
    } catch {
      throw new Error(`La riga ${String(indice + 2)} del backup non è leggibile.`);
    }
    const riga = schemaRiga.safeParse(grezza);
    if (!riga.success) {
      throw new Error(`La riga ${String(indice + 2)} del backup non ha la forma attesa.`);
    }
    // Una tabella che non conosciamo più è un errore e non un dettaglio da
    // ignorare: vorrebbe dire ripristinare meno di quello che c'era, in silenzio.
    if (!conosciute.has(riga.data.t)) {
      throw new Error(
        `Il backup contiene la tabella "${riga.data.t}", che questa versione del sito non conosce.`
      );
    }
    const elenco = righePerTabella.get(riga.data.t) ?? [];
    elenco.push(riga.data.r);
    righePerTabella.set(riga.data.t, elenco);
  }

  return { intestazione: intestazione.data, righePerTabella };
}

export async function ripristinaDaBackup(file: Buffer): Promise<EsitoRipristino> {
  try {
    const chiave = chiaveDiCifratura(envServer().BACKUP_KEY);
    const { intestazione, righePerTabella } = interpreta(spacchetta(file, chiave));

    const tabelle = tabelleDaSalvare();
    const conteggi: Record<string, number> = {};

    await db().transaction(async (tx) => {
      // Si svuota all'incontrario: prima chi riferisce, poi chi è riferito.
      // `sessioni` cade in cascata con `account` e non serve nominarla.
      for (const tabella of [...tabelle].reverse()) {
        await tabella.svuota(tx);
      }

      for (const tabella of tabelle) {
        const righe = righePerTabella.get(tabella.nome) ?? [];
        await tabella.inserisci(tx, righe);
        conteggi[tabella.nome] = righe.length;
      }
    });

    // lavori e contenuti sono cambiati tutti insieme: via la lettura in
    // memoria e la cache di Cloudflare, come dopo una pubblicazione
    await dopoRipristino();
    await dopoRipristinoContenuti();
    return { ok: true, conteggi, creatoIl: intestazione.creatoIl };
  } catch (errore) {
    return { ok: false, messaggio: messaggioSicuro(errore) };
  }
}
