import { asc, getTableColumns } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import { schema, type Esecutore } from '../db/client';

/**
 * Quali tabelle entrano nel backup, in che ordine, e cosa resta fuori.
 *
 * COSA SALVIAMO: i dati, non lo schema. Il backup non contiene CREATE TABLE, né
 * indici, né tipi. Lo schema lo ricostruiscono le migrazioni, che stanno in git e
 * il container applica all'avvio: duplicarlo dentro il backup vorrebbe dire avere
 * due verità sulla forma del database e scoprire un giorno che divergono. Il
 * ripristino quindi è sempre: database allo schema giusto, poi questi dati.
 *
 * È anche la differenza con `pg_dump`, e va detta perché è una rinuncia
 * consapevole: un dump di Postgres è fedele al byte e non sa niente
 * dell'applicazione, questo export sa cosa sta salvando ma dipende dalle
 * migrazioni. In cambio gira dentro l'applicazione, dove c'è la connessione al
 * database (che da fuori dal server non si raggiunge) e c'è già l'archivio che sa
 * scrivere sul bucket. Un `pg_dump` avrebbe voluto il binario dentro l'immagine,
 * allineato di versione con il server, e un secondo modo di firmare le richieste S3.
 *
 * L'ORDINE È QUELLO DELLE DIPENDENZE: chi è riferito prima di chi riferisce.
 * `usi_media` riferisce `media` (con restrict), quindi viene dopo; il
 * ripristino svuota all'incontrario.
 *
 * COSA RESTA FUORI, e perché:
 *
 * - `sessioni` e `accessi_falliti`: sono accessi vivi. Rimetterle dentro vorrebbe dire riaprire
 *   sessioni chiuse mesi prima, cioè resuscitare credenziali. Dopo un ripristino
 *   si entra di nuovo, ed è giusto così.
 * - `backup_eseguiti`: il diario dei backup. Non è lavoro dello studio, e un
 *   backup che contiene l'elenco dei backup è solo un modo di confondersi.
 * - `svuotamenti`: indirizzi da far svuotare a Cloudflare, stato di un momento
 *   e non lavoro dello studio. Dopo un ripristino si svuota comunque tutto.
 *
 * `registro` invece **entra**: è la traccia di cosa è stato fatto, e un
 * archivio storico che si perde al primo ripristino non è un archivio storico.
 */

export type { Esecutore };

export interface TabellaDaSalvare {
  nome: string;
  leggi(esecutore: Esecutore, limite: number, salto: number): Promise<object[]>;
  svuota(esecutore: Esecutore): Promise<void>;
  inserisci(esecutore: Esecutore, righe: object[]): Promise<void>;
}

/**
 * Costruisce le operazioni per una tabella. Il lavoro vero è la conversione delle
 * date: uscendo in JSON un `Date` diventa una stringa ISO, e rientrando deve
 * tornare `Date`, perché il driver di Postgres su una colonna timestamp vuole un
 * oggetto data e su una stringa fallisce. Quali colonne sono date lo dice Drizzle,
 * non un elenco scritto a mano che poi si dimentica.
 */
function voce(nome: string, tabella: PgTable, ordina: PgColumn): TabellaDaSalvare {
  const colonneData = Object.entries(getTableColumns(tabella))
    .filter(([, colonna]) => colonna.dataType === 'date')
    .map(([chiave]) => chiave);

  function conDate(riga: object): object {
    const copia: Record<string, unknown> = { ...riga };
    for (const chiave of colonneData) {
      const valore = copia[chiave];
      if (typeof valore === 'string') copia[chiave] = new Date(valore);
    }
    return copia;
  }

  return {
    nome,

    leggi: (esecutore, limite, salto) =>
      esecutore.select().from(tabella).orderBy(asc(ordina)).limit(limite).offset(salto),

    svuota: async (esecutore) => {
      await esecutore.delete(tabella);
    },

    inserisci: async (esecutore, righe) => {
      if (righe.length === 0) return;
      // Le righe qui sono oggetti generici e non il tipo di questa tabella, perché
      // la tabella è un parametro: a compilazione non si sa quale sia. Non arrivano
      // da un modulo, sono uscite da una `select` su questa stessa tabella e sono
      // passate da JSON, quindi le chiavi sono esattamente le sue colonne. Se non lo
      // fossero fallirebbe Postgres, che è il posto giusto in cui fallire.
      await esecutore.insert(tabella).values(righe.map(conDate));
    },
  };
}

/** Le tabelle del backup, in ordine di dipendenza. */
export function tabelleDaSalvare(): TabellaDaSalvare[] {
  return [
    voce('account', schema.account, schema.account.id),
    voce('media', schema.media, schema.media.id),
    voce('registro', schema.registro, schema.registro.id),
    voce('lavori', schema.lavori, schema.lavori.id),
    voce('contenuti', schema.contenuti, schema.contenuti.chiave),
    voce('persone', schema.persone, schema.persone.id),
    voce('usi_media', schema.usiMedia, schema.usiMedia.mediaId),
    voce('revisioni', schema.revisioni, schema.revisioni.id),
  ];
}
