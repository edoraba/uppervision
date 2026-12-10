import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';

/**
 * Il contenitore di un file di backup: compresso e cifrato.
 *
 * PERCHÉ CIFRATO, E NON È ECCESSO DI ZELO. Un export del database contiene la
 * tabella `account`, cioè l'hash della password del pannello. Senza un
 * ripristino chiuderebbe fuori lo studio, quindi va inclusa; ma un file così,
 * appoggiato in un bucket, vale quanto il pannello. E le chiavi di un bucket si
 * perdono. Con la cifratura, chi si prende il bucket si prende rumore.
 *
 * Portato da ecole-universitaire, dove gira in produzione.
 *
 * La chiave sta in `BACKUP_KEY`, su envergo, che è un posto diverso dal bucket:
 * perdere l'uno non basta. **E va conservata anche fuori da envergo**, nel gestore
 * di password: senza chiave i backup non si aprono, e questo è l'unico modo in
 * cui questo meccanismo può fallire in silenzio.
 *
 * AES-256-GCM e non CBC: GCM autentica, quindi un file troncato o manomesso non
 * si decifra a metà lasciando credere di aver funzionato, si rifiuta.
 *
 * Formato, in chiaro solo per i primi 36 byte:
 *
 *     "UPPVBK01"   8 byte, per riconoscere il file e la versione del formato
 *     iv          12 byte, quello raccomandato per GCM
 *     tag         16 byte, l'autenticazione calcolata dopo la cifratura
 *     resto       AES-256-GCM di gzip(NDJSON)
 *
 * Non si scrive in streaming: il tag esiste solo a cifratura finita e sta in
 * testa, quindi il file si compone in memoria. Per qualche megabyte di JSON va
 * bene; se un giorno il database diventasse grosso, il tag andrebbe in coda.
 */

const MAGIA = Buffer.from('UPPVBK01', 'ascii');
const BYTE_IV = 12;
const BYTE_TAG = 16;
const BYTE_CHIAVE = 32;

/** L'estensione dei file di backup. Non è `.gz`: dentro non c'è gzip puro. */
export const ESTENSIONE_BACKUP = '.uppbk';

/**
 * La chiave, letta e verificata. Accetta base64 o esadecimale e pretende
 * esattamente 32 byte: una chiave più corta accettata in silenzio darebbe un
 * backup che sembra cifrato e non lo è abbastanza.
 */
export function chiaveDiCifratura(valore: string | undefined): Buffer {
  if (!valore || valore.trim().length === 0) {
    throw new Error(
      "BACKUP_KEY non impostata: senza chiave i backup non si possono cifrare, e senza cifratura non si fanno. Se ne genera una con: node -e \"console.log(require('crypto').randomBytes(32).toString('base64'))\""
    );
  }
  const pulito = valore.trim();
  const grezza = /^[0-9a-fA-F]{64}$/.test(pulito)
    ? Buffer.from(pulito, 'hex')
    : Buffer.from(pulito, 'base64');
  if (grezza.length !== BYTE_CHIAVE) {
    throw new Error(
      `BACKUP_KEY deve valere 32 byte (44 caratteri base64 o 64 esadecimali): questa ne vale ${String(grezza.length)}.`
    );
  }
  return grezza;
}

/** Da testo a file: gzip, poi AES-256-GCM, poi l'intestazione in chiaro. */
export function impacchetta(testo: string, chiave: Buffer): Buffer {
  const iv = randomBytes(BYTE_IV);
  const cifrario = createCipheriv('aes-256-gcm', chiave, iv);
  // La magia entra come dato autenticato ma non cifrato: se qualcuno cambia
  // l'intestazione per far leggere il file come un'altra versione, il tag non
  // torna più.
  cifrario.setAAD(MAGIA);
  const compresso = gzipSync(Buffer.from(testo, 'utf8'), { level: 9 });
  const cifrato = Buffer.concat([cifrario.update(compresso), cifrario.final()]);
  return Buffer.concat([MAGIA, iv, cifrario.getAuthTag(), cifrato]);
}

/**
 * Da file a testo. Ogni errore diventa un messaggio che dice cosa non torna,
 * perché chi apre un backup lo fa in un giorno brutto e non deve indovinare se
 * il problema è il file o la chiave.
 */
export function spacchetta(file: Buffer, chiave: Buffer): string {
  const minimo = MAGIA.length + BYTE_IV + BYTE_TAG;
  if (file.length <= minimo) {
    throw new Error('Il file è troppo corto per essere un backup.');
  }
  if (!file.subarray(0, MAGIA.length).equals(MAGIA)) {
    throw new Error('Questo non è un file di backup di questo sito: manca la sua intestazione.');
  }

  const iv = file.subarray(MAGIA.length, MAGIA.length + BYTE_IV);
  const tag = file.subarray(MAGIA.length + BYTE_IV, minimo);
  const cifrato = file.subarray(minimo);

  const decifrario = createDecipheriv('aes-256-gcm', chiave, iv);
  decifrario.setAAD(MAGIA);
  decifrario.setAuthTag(tag);
  let compresso: Buffer;
  try {
    compresso = Buffer.concat([decifrario.update(cifrato), decifrario.final()]);
  } catch {
    // GCM non distingue i due casi, e nemmeno noi possiamo: il messaggio dice
    // entrambe le possibilità invece di sceglierne una sbagliata.
    throw new Error(
      'Il backup non si apre: la chiave BACKUP_KEY non è quella con cui è stato scritto, oppure il file è stato troncato o modificato.'
    );
  }
  return gunzipSync(compresso).toString('utf8');
}
