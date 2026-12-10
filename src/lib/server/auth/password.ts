import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';

/**
 * Hash della password del pannello, con scrypt di node:crypto. Portato da
 * ecole-universitaire, dove gira in produzione.
 *
 * Perché scrypt e non argon2id, che la specifica citava: argon2 in Node richiede
 * un modulo nativo da compilare, e questo progetto gira in un container che
 * vogliamo leggero e senza toolchain di compilazione. scrypt è nel cuore di Node,
 * è una funzione di derivazione con costo di memoria (quindi resistente agli
 * attacchi con GPU) ed è accettata da OWASP con i parametri qui sotto. Se un
 * domani si vuole argon2id, la migrazione è prevista: il formato porta il nome
 * dell'algoritmo, quindi i due possono convivere durante il passaggio.
 *
 * Parametri: N = 2^15, r = 8, p = 1, chiave da 64 byte. Sono i valori minimi
 * raccomandati da OWASP per scrypt (N*r*p >= 2^15 * 8). Costano circa 32 MB di
 * memoria e qualche decina di millisecondi per verifica: abbastanza per rendere
 * costoso un attacco a dizionario, poco per un login umano.
 */
const COSTO = 2 ** 15;
const BLOCCO = 8;
const PARALLELISMO = 1;
const LUNGHEZZA_CHIAVE = 64;
// 128 * N * r più margine: senza questo scrypt rifiuta i parametri
const MEMORIA_MASSIMA = 64 * 1024 * 1024;

/**
 * scrypt promettificato a mano e non con promisify: i tipi di promisify prendono
 * la variante a tre argomenti e perdono quella con le opzioni, quindi passare N
 * ed r darebbe un errore di compilazione.
 */
function derivaChiave(
  password: string,
  sale: Buffer,
  lunghezza: number,
  opzioni: ScryptOptions
): Promise<Buffer> {
  return new Promise((risolvi, rifiuta) => {
    scrypt(password, sale, lunghezza, opzioni, (errore, chiave) => {
      if (errore) rifiuta(errore);
      else risolvi(chiave);
    });
  });
}

async function deriva(password: string, sale: Buffer): Promise<Buffer> {
  // normalizzazione NFC: la stessa password digitata su sistemi diversi può
  // arrivare con accenti composti in modo diverso, e sarebbe un hash diverso
  const normalizzata = password.normalize('NFC');
  return derivaChiave(normalizzata, sale, LUNGHEZZA_CHIAVE, {
    N: COSTO,
    r: BLOCCO,
    p: PARALLELISMO,
    maxmem: MEMORIA_MASSIMA,
  });
}

/**
 * Formato salvato in tabella:
 *   scrypt$<N>$<r>$<p>$<sale base64url>$<hash base64url>
 * I parametri stanno dentro la stringa: se domani cambiano, le password vecchie
 * restano verificabili e si ri-hashano al primo accesso riuscito.
 */
export async function hashPassword(password: string): Promise<string> {
  if (password.length < 12) {
    throw new Error('La password deve avere almeno 12 caratteri');
  }
  const sale = randomBytes(16);
  const chiave = await deriva(password, sale);
  return [
    'scrypt',
    String(COSTO),
    String(BLOCCO),
    String(PARALLELISMO),
    sale.toString('base64url'),
    chiave.toString('base64url'),
  ].join('$');
}

/**
 * Verifica in tempo costante. Restituisce anche `daRiaggiornare` quando l'hash è
 * stato prodotto con parametri diversi da quelli attuali: chi chiama può
 * ricalcolarlo e salvarlo, senza chiedere niente all'utente.
 */
export async function verificaPassword(
  password: string,
  salvato: string
): Promise<{ valida: boolean; daRiaggiornare: boolean }> {
  const parti = salvato.split('$');
  if (parti.length !== 6 || parti[0] !== 'scrypt') {
    return { valida: false, daRiaggiornare: false };
  }
  const [, nGrezzo, rGrezzo, pGrezzo, saleGrezzo, hashGrezzo] = parti as [
    string,
    string,
    string,
    string,
    string,
    string,
  ];

  const n = Number(nGrezzo);
  const r = Number(rGrezzo);
  const p = Number(pGrezzo);
  if (!Number.isInteger(n) || !Number.isInteger(r) || !Number.isInteger(p)) {
    return { valida: false, daRiaggiornare: false };
  }

  const sale = Buffer.from(saleGrezzo, 'base64url');
  const atteso = Buffer.from(hashGrezzo, 'base64url');

  const calcolato = await derivaChiave(password.normalize('NFC'), sale, atteso.length, {
    N: n,
    r,
    p,
    maxmem: MEMORIA_MASSIMA,
  });

  // timingSafeEqual lancia se le lunghezze differiscono: si controlla prima
  const valida = calcolato.length === atteso.length && timingSafeEqual(calcolato, atteso);
  return {
    valida,
    daRiaggiornare: valida && (n !== COSTO || r !== BLOCCO || p !== PARALLELISMO),
  };
}
