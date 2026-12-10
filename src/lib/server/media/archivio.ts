import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, normalize, resolve, sep } from 'node:path';
import { firmaRichiesta } from './firma-s3';

/**
 * Dove stanno fisicamente i file caricati dal pannello.
 *
 * Tre funzioni e due implementazioni. Le tre funzioni sono il contratto: `salva`,
 * `leggi`, `cancella`. Le due implementazioni sono il disco (sviluppo, e anche il
 * server finché il bucket non c'è) e Cloudflare R2. Cambiare fornitore è una
 * terza implementazione di tre funzioni, non una riscrittura: è la ragione per
 * cui il resto del CMS non sa dove finiscono i file.
 *
 * Il bucket è **privato** (uppervision-media e uppervision-media-dev, senza
 * r2.dev): nessun file è raggiungibile senza passare da /file/..., che è una
 * rotta nostra. Non costa niente, perché davanti c'è la cache di Cloudflare.
 *
 * Portato da ecole-universitaire; la firma SigV4 in firma-s3.ts.
 */

export interface FileArchiviato {
  contenuto: Buffer;
  mime: string;
}

export interface Archivio {
  nome: 'disco' | 'r2';
  salva(chiave: string, contenuto: Buffer, mime: string): Promise<void>;
  leggi(chiave: string): Promise<FileArchiviato | null>;
  cancella(chiave: string): Promise<void>;
}

/**
 * Cartella dei media in locale e nel container: un volume, non l'immagine.
 *
 * `resolve` anche sul valore che arriva dall'ambiente, e non solo sul ripiego: serve
 * a normalizzare i separatori. Su Windows un `MEDIA_DIR` scritto con le barre in
 * avanti (`C:/qualcosa/media`) non combacia con quello che `join` restituisce, che
 * usa le barre rovesciate, e il controllo qui sotto respingeva percorsi legittimi
 * con "fuori dalla cartella consentita". Visto dal vivo provando il backup in
 * locale il 7 agosto 2026.
 */
/**
 * Solo le variabili R2, lette da process.env: l'archivio serve anche a /file/,
 * che deve rispondere (o dire 404) anche dove il pannello non è configurato.
 * Con `envServer()` una DATABASE_URL mancante diventava un 500 sulle foto.
 */
function envServer() {
  const e = process.env;
  return { R2_ENDPOINT: e.R2_ENDPOINT, R2_BUCKET: e.R2_BUCKET, R2_ACCESS_KEY_ID: e.R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY: e.R2_SECRET_ACCESS_KEY };
}

const CARTELLA_DISCO = resolve(process.env.MEDIA_DIR ?? '.media');

/**
 * Una chiave accettabile. Il controllo non è formale: senza questo, una chiave
 * con `../` scriverebbe fuori dalla cartella dei media, e una chiave assoluta
 * scriverebbe dove le pare. Vale anche per R2, dove una chiave con segmenti
 * strani creerebbe oggetti irraggiungibili.
 */
export function chiaveValida(chiave: string): boolean {
  if (chiave.length === 0 || chiave.length > 400) return false;
  if (chiave.startsWith('/') || chiave.includes('\\')) return false;
  if (
    chiave.split('/').some((segmento) => segmento === '' || segmento === '.' || segmento === '..')
  )
    return false;
  return /^[\w./-]+$/.test(chiave);
}

function percorsoSuDisco(chiave: string): string {
  const completo = join(CARTELLA_DISCO, normalize(chiave));
  // Cintura e bretelle: anche se `chiaveValida` ha già detto sì, si verifica che
  // il percorso risolto stia dentro la cartella.
  if (!completo.startsWith(CARTELLA_DISCO + sep)) {
    throw new Error('Percorso del media fuori dalla cartella consentita');
  }
  return completo;
}

const MIME_PER_ESTENSIONE: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
};

function mimeDaChiave(chiave: string): string {
  const punto = chiave.lastIndexOf('.');
  const estensione = punto === -1 ? '' : chiave.slice(punto).toLowerCase();
  return MIME_PER_ESTENSIONE[estensione] ?? 'application/octet-stream';
}

const archivioDisco: Archivio = {
  nome: 'disco',

  async salva(chiave, contenuto) {
    if (!chiaveValida(chiave)) throw new Error(`Chiave non valida: ${chiave}`);
    const percorso = percorsoSuDisco(chiave);
    await mkdir(dirname(percorso), { recursive: true });
    await writeFile(percorso, contenuto);
  },

  async leggi(chiave) {
    if (!chiaveValida(chiave)) return null;
    try {
      const contenuto = await readFile(percorsoSuDisco(chiave));
      return { contenuto, mime: mimeDaChiave(chiave) };
    } catch {
      // Un file che non c'è non è un errore da propagare: è un 404.
      return null;
    }
  },

  async cancella(chiave) {
    if (!chiaveValida(chiave)) return;
    try {
      await unlink(percorsoSuDisco(chiave));
    } catch {
      /* se non c'era, il risultato voluto è comunque raggiunto */
    }
  },
};

function archivioR2(credenziali: {
  endpoint: string;
  bucket: string;
  chiave: string;
  segreto: string;
}): Archivio {
  return {
    nome: 'r2',

    async salva(chiave, contenuto, mime) {
      if (!chiaveValida(chiave)) throw new Error(`Chiave non valida: ${chiave}`);
      const firmata = firmaRichiesta(credenziali, 'PUT', chiave, contenuto, {
        'content-type': mime,
        // Un anno di cache immutabile: le chiavi contengono l'impronta del file,
        // quindi un contenuto diverso è una chiave diversa.
        'cache-control': 'public, max-age=31536000, immutable',
      });
      const risposta = await fetch(firmata.url, {
        method: 'PUT',
        headers: firmata.intestazioni,
        body: new Uint8Array(contenuto),
      });
      if (!risposta.ok) {
        throw new Error(`Caricamento su R2 non riuscito: ${String(risposta.status)}`);
      }
    },

    async leggi(chiave) {
      if (!chiaveValida(chiave)) return null;
      const firmata = firmaRichiesta(credenziali, 'GET', chiave);
      const risposta = await fetch(firmata.url, { headers: firmata.intestazioni });
      if (!risposta.ok) return null;
      return {
        contenuto: Buffer.from(await risposta.arrayBuffer()),
        mime: risposta.headers.get('content-type') ?? mimeDaChiave(chiave),
      };
    },

    async cancella(chiave) {
      if (!chiaveValida(chiave)) return;
      const firmata = firmaRichiesta(credenziali, 'DELETE', chiave);
      await fetch(firmata.url, { method: 'DELETE', headers: firmata.intestazioni });
    },
  };
}

let scelto: Archivio | null = null;

/**
 * Un identificativo di chiave R2 ha la forma che ha: 32 caratteri esadecimali. Il
 * segreto che gli sta accanto ne ha 64, e la dashboard di Cloudflare li mostra uno
 * sotto l'altro insieme a un terzo valore ancora più lungo.
 *
 * PERCHÉ QUESTO CONTROLLO ESISTE. Il 7 agosto 2026, appena `R2_BUCKET` è arrivata
 * su envergo, le quattro variabili si sono completate e l'archivio è passato dal
 * disco al bucket, come previsto. Solo che in `R2_ACCESS_KEY_ID` c'era un valore da
 * 64 caratteri, cioè quello sbagliato, e R2 rispondeva a ogni richiesta
 * `Credential access key has length 64, should be 32`. Risultato: caricamenti dei
 * media e backup rotti, e rotti **in silenzio**, perché nessuna pagina pubblica
 * tocca l'archivio finché non c'è un media da servire.
 *
 * Quindi la regola dichiarata qui sotto (mezza configurazione non deve cambiare
 * comportamento) vale anche per una configurazione completa ma malformata: quattro
 * variabili di cui una sbagliata sono mezza configurazione travestita.
 */
function chiaveR2Plausibile(chiave: string): boolean {
  return /^[0-9a-f]{32}$/i.test(chiave);
}

/**
 * L'archivio in uso. Si decide dalle variabili d'ambiente: se il bucket è
 * configurato per intero si usa R2, altrimenti il disco. Nessun interruttore
 * separato da ricordarsi di girare, e nessun caso in cui metà configurazione
 * porti a un comportamento a sorpresa.
 */
export function archivio(): Archivio {
  if (scelto) return scelto;

  const env = envServer();
  const completo = Boolean(
    env.R2_ENDPOINT && env.R2_BUCKET && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY
  );

  if (completo && env.R2_ACCESS_KEY_ID && !chiaveR2Plausibile(env.R2_ACCESS_KEY_ID)) {
    // Si resta sul disco, che è la strada che funziona, e si dice perché. Un
    // messaggio nei log è l'unico posto in cui questo si vede: l'alternativa era
    // passare a un bucket che rifiuta tutto.
    console.error(
      `R2 e' configurato ma R2_ACCESS_KEY_ID non ha la forma di un identificativo R2 (${String(env.R2_ACCESS_KEY_ID.length)} caratteri invece di 32). Si continua a usare il disco. Nella dashboard di Cloudflare l'identificativo e' quello da 32 caratteri, non il segreto da 64 ne' il valore del token.`
    );
  }

  if (completo && env.R2_ENDPOINT && env.R2_BUCKET && env.R2_SECRET_ACCESS_KEY) {
    const identificativo = env.R2_ACCESS_KEY_ID ?? '';
    if (chiaveR2Plausibile(identificativo)) {
      scelto = archivioR2({
        endpoint: env.R2_ENDPOINT,
        bucket: env.R2_BUCKET,
        chiave: identificativo,
        segreto: env.R2_SECRET_ACCESS_KEY,
      });
      return scelto;
    }
  }

  scelto = archivioDisco;
  return scelto;
}

/**
 * Un archivio **per nome**, invece di quello in uso adesso.
 *
 * Serve a una cosa sola, ed è un difetto vero che questa funzione ripara: la
 * rotazione dei backup cancellava i file vecchi con `archivio()`, cioè con l'archivio
 * corrente. Il giorno in cui il bucket si è acceso, i backup scritti sul disco sono
 * diventati incancellabili: la rotazione li cercava nel bucket, dove non erano mai
 * stati, la cancellazione non trovava niente e non si lamentava (giustamente: un file
 * che non c'è è il risultato voluto), e i file restavano sul disco per sempre.
 *
 * Chi cancella un file scritto ieri deve guardare dove era stato scritto ieri, e il
 * diario dei backup se lo ricorda nella colonna `archivio`.
 *
 * Restituisce null quando quell'archivio oggi non è raggiungibile, per esempio una
 * riga che dice `r2` su un ambiente dove R2 non è più configurato: chi chiama deve
 * saperlo, non ritrovarsi una cancellazione che finge di essere andata a buon fine.
 */
export function archivioPerNome(nome: string): Archivio | null {
  if (nome === 'disco') return archivioDisco;
  if (nome !== 'r2') return null;

  const env = envServer();
  if (
    !env.R2_ENDPOINT ||
    !env.R2_BUCKET ||
    !env.R2_ACCESS_KEY_ID ||
    !env.R2_SECRET_ACCESS_KEY ||
    !chiaveR2Plausibile(env.R2_ACCESS_KEY_ID)
  ) {
    return null;
  }

  return archivioR2({
    endpoint: env.R2_ENDPOINT,
    bucket: env.R2_BUCKET,
    chiave: env.R2_ACCESS_KEY_ID,
    segreto: env.R2_SECRET_ACCESS_KEY,
  });
}

/** Solo per i test: rimette in dubbio la scelta dell'archivio. */
export function dimenticaArchivio(): void {
  scelto = null;
}
