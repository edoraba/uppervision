import { createHash, createHmac } from 'node:crypto';

/**
 * Firma SigV4 per le richieste al bucket.
 *
 * PERCHÉ NON UN SDK. Il client S3 di AWS pesa qualche megabyte e porta dentro
 * decine di dipendenze per fare, qui, due cose: mettere un file e prenderlo. La
 * firma è un algoritmo pubblico di quaranta righe e sta tutto in node:crypto.
 * La stessa scelta fatta per il TOTP, con la stessa condizione: si scrive solo
 * quello che si può provare.
 *
 * In uppervision si prova contro il bucket vero prima di accendere R2 (vedi
 * docs/CMS.md, fase 1): un carico, una lettura, una cancellazione.
 *
 * Nota su R2: la regione da mettere nello scope è `auto`, e l'endpoint è
 * https://<account>.r2.cloudflarestorage.com (i bucket di uppervision non
 * hanno giurisdizione, solo l'indicazione di posizione WEUR).
 */

export interface CredenzialiS3 {
  endpoint: string;
  bucket: string;
  chiave: string;
  segreto: string;
  regione?: string;
}

function sha256Esadecimale(dati: string | Buffer): string {
  return createHash('sha256').update(dati).digest('hex');
}

function hmac(chiave: Buffer | string, dati: string): Buffer {
  return createHmac('sha256', chiave).update(dati).digest();
}

/**
 * Codifica un segmento di percorso come vuole la firma: tutto quello che non è
 * alfanumerico o `-._~` va in percento. `encodeURIComponent` lascia passare
 * `!'()*`, che romperebbero la firma.
 */
function codificaSegmento(valore: string): string {
  return encodeURIComponent(valore).replace(
    /[!'()*]/g,
    (carattere) => `%${carattere.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

export interface RichiestaFirmata {
  url: string;
  intestazioni: Record<string, string>;
}

/**
 * Prepara una richiesta firmata. `corpo` serve solo alle scritture: per le
 * letture si passa una stringa vuota, il cui hash è quello previsto dalla
 * specifica per il corpo assente.
 */
export function firmaRichiesta(
  credenziali: CredenzialiS3,
  metodo: 'GET' | 'PUT' | 'DELETE' | 'HEAD',
  chiaveOggetto: string,
  corpo: Buffer | string = '',
  intestazioniExtra: Record<string, string> = {}
): RichiestaFirmata {
  const regione = credenziali.regione ?? 'auto';
  const servizio = 's3';

  const base = new URL(credenziali.endpoint);
  const percorso = `/${credenziali.bucket}/${chiaveOggetto.split('/').map(codificaSegmento).join('/')}`;
  const url = `${base.origin}${percorso}`;

  const adesso = new Date();
  const istante = adesso.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const giorno = istante.slice(0, 8);

  const hashCorpo = sha256Esadecimale(corpo);

  const intestazioni: Record<string, string> = {
    host: base.host,
    'x-amz-content-sha256': hashCorpo,
    'x-amz-date': istante,
    ...Object.fromEntries(
      Object.entries(intestazioniExtra).map(([nome, valore]) => [nome.toLowerCase(), valore])
    ),
  };

  const nomiOrdinati = Object.keys(intestazioni).sort();
  const intestazioniCanoniche = nomiOrdinati
    .map((nome) => `${nome}:${intestazioni[nome]?.trim() ?? ''}\n`)
    .join('');
  const nomiFirmati = nomiOrdinati.join(';');

  const richiestaCanonica = [
    metodo,
    percorso,
    '',
    intestazioniCanoniche,
    nomiFirmati,
    hashCorpo,
  ].join('\n');

  const ambito = `${giorno}/${regione}/${servizio}/aws4_request`;
  const daFirmare = [
    'AWS4-HMAC-SHA256',
    istante,
    ambito,
    sha256Esadecimale(richiestaCanonica),
  ].join('\n');

  const chiaveFirma = hmac(
    hmac(hmac(hmac(`AWS4${credenziali.segreto}`, giorno), regione), servizio),
    'aws4_request'
  );
  const firma = createHmac('sha256', chiaveFirma).update(daFirmare).digest('hex');

  return {
    url,
    intestazioni: {
      ...intestazioni,
      authorization: `AWS4-HMAC-SHA256 Credential=${credenziali.chiave}/${ambito}, SignedHeaders=${nomiFirmati}, Signature=${firma}`,
    },
  };
}
