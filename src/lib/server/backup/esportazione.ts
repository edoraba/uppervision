import { randomBytes } from 'node:crypto';
import { desc, eq, isNotNull } from 'drizzle-orm';
import { db, schema } from '../db/client';
import { envServer } from '../env';
import { archivio, archivioPerNome } from '../media/archivio';
import { chiaveDiCifratura, ESTENSIONE_BACKUP, impacchetta } from './formato';
import { tabelleDaSalvare } from './tabelle';
import { messaggioSicuro } from '../errori';

/**
 * L'export del database, cifrato, verso l'archivio.
 *
 * DOVE FINISCE, E QUANDO È DAVVERO FUORI DAL SERVER. Il backup usa lo stesso
 * archivio dei media (src/lib/media/archivio.ts), che sceglie da sé: se le quattro
 * variabili R2 sono configurate va nel bucket `uppervision-media`, altrimenti sul volume
 * del server. Non è pigrizia nel riusare: è che un secondo posto da configurare
 * sarebbe un secondo posto da dimenticare, e il giorno in cui arrivano le chiavi
 * del bucket i backup ci si spostano senza che nessuno debba ricordarsene.
 *
 * Finché l'archivio è il disco, questo backup protegge da una migrazione
 * sbagliata, da una cancellazione per errore e da un contenuto rovinato: cioè dai
 * guai probabili. **Non protegge dalla perdita del server**, che è il guaio raro.
 * La colonna `archivio` del diario dice quale dei due casi era, per ogni backup, e
 * il pannello lo mostra: non deve esistere un momento in cui qualcuno crede di
 * essere coperto e non lo è.
 *
 * Il formato e la cifratura stanno in formato.ts, l'elenco delle tabelle in
 * tabelle.ts, il ripristino in ripristino.ts.
 */

/** Righe lette per volta. Serve a non tenere in memoria tutte le revisioni. */
const RIGHE_PER_PAGINA = 500;

/** Quanti file si conservano. Oltre, il più vecchio si cancella. */
export const BACKUP_DA_TENERE = 30;

/** Quante righe di diario si conservano, compresi i tentativi falliti. */
const RIGHE_DI_DIARIO = 200;

export interface EsitoBackup {
  ok: boolean;
  chiave?: string;
  byte?: number;
  righe?: number;
  archivio?: string;
  messaggio?: string;
}

/**
 * Nome del file: data e ora fino ai secondi, così l'ordine alfabetico e quello
 * cronologico coincidono e due backup nello stesso minuto non si sovrascrivono.
 */
function chiaveNuova(adesso: Date): string {
  const parti = adesso.toISOString().replace(/[:T-]/g, '').slice(0, 14);
  const giorno = `${parti.slice(0, 4)}-${parti.slice(4, 6)}-${parti.slice(6, 8)}`;
  return `backup/${giorno}-${parti.slice(8, 14)}${ESTENSIONE_BACKUP}`;
}

/**
 * Il corpo del backup: una riga di intestazione, poi una riga per record.
 *
 * Tutto dentro una transazione a `repeatable read`, e questo è il punto: la
 * lettura di più tabelle non è istantanea, e senza uno snapshot un salvataggio
 * dal pannello a metà export produrrebbe un backup con un contenuto ma senza i
 * suoi collegamenti. Con `repeatable read` tutte le letture vedono tutte lo stesso
 * istante del database.
 */
async function componiNdjson(): Promise<{ testo: string; righe: number }> {
  const tabelle = tabelleDaSalvare();
  const pezzi: string[] = [
    JSON.stringify({
      formato: 1,
      creatoIl: new Date().toISOString(),
      tabelle: tabelle.map((tabella) => tabella.nome),
    }),
  ];

  let righe = 0;
  await db().transaction(
    async (tx) => {
      for (const tabella of tabelle) {
        let salto = 0;
        for (;;) {
          const pagina = await tabella.leggi(tx, RIGHE_PER_PAGINA, salto);
          for (const riga of pagina) {
            pezzi.push(JSON.stringify({ t: tabella.nome, r: riga }));
          }
          righe += pagina.length;
          if (pagina.length < RIGHE_PER_PAGINA) break;
          salto += RIGHE_PER_PAGINA;
        }
      }
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' }
  );

  return { testo: `${pezzi.join('\n')}\n`, righe };
}

async function scriviNelDiario(voce: {
  esito: 'riuscito' | 'fallito';
  chiave?: string | null;
  byte?: number | null;
  righe?: number | null;
  archivio?: string | null;
  messaggio?: string | null;
  origine?: 'pannello' | 'automatico';
}): Promise<void> {
  await db()
    .insert(schema.backupEseguiti)
    .values({
      id: randomBytes(12).toString('base64url'),
      esito: voce.esito,
      chiave: voce.chiave ?? null,
      byte: voce.byte ?? null,
      righe: voce.righe ?? null,
      archivio: voce.archivio ?? null,
      messaggio: voce.messaggio ?? null,
      origine: voce.origine ?? 'automatico',
    });
}

/**
 * Cancella il file di un backup **dall'archivio in cui era stato scritto**, non da
 * quello in uso adesso, e azzera la sua chiave nel diario.
 *
 * La riga resta: sapere che quel giorno il backup c'era vale anche quando il file non
 * c'è più. Senza chiave il pannello non offre un download che darebbe errore.
 *
 * Il "dove era stato scritto" è il motivo per cui questa funzione esiste. Prima la
 * rotazione usava l'archivio corrente, e il giorno in cui il bucket si è acceso i
 * backup rimasti sul disco sono diventati incancellabili: la rotazione li cercava nel
 * bucket, non li trovava, e non si lamentava. Restituisce false quando l'archivio di
 * quella riga oggi non è raggiungibile, così chi chiama può dirlo invece di credere
 * di aver pulito.
 */
async function cancellaFile(voce: {
  id: string;
  chiave: string | null;
  archivio: string | null;
  nota: string;
}): Promise<boolean> {
  if (!voce.chiave) return true;

  // Le righe scritte prima che il diario annotasse l'archivio non hanno il nome: si
  // prova con quello corrente, che è il meglio che si può fare.
  const deposito = archivioPerNome(voce.archivio ?? archivio().nome);
  if (!deposito) return false;

  await deposito.cancella(voce.chiave);
  await db()
    .update(schema.backupEseguiti)
    .set({ chiave: null, messaggio: voce.nota })
    .where(eq(schema.backupEseguiti.id, voce.id));
  return true;
}

/**
 * Rotazione: tiene i più recenti `BACKUP_DA_TENERE` e cancella i file degli altri.
 *
 * Conta i backup, non i giorni: così funziona uguale se un giorno il pianificatore
 * salta un turno o se qualcuno ne fa tre a mano. Le righe di diario si conservano più
 * a lungo dei file, perché pesano niente e raccontano quando il meccanismo ha smesso
 * di funzionare, che è l'informazione che serve davvero.
 */
async function ruota(): Promise<void> {
  const conFile = await db()
    .select({
      id: schema.backupEseguiti.id,
      chiave: schema.backupEseguiti.chiave,
      archivio: schema.backupEseguiti.archivio,
    })
    .from(schema.backupEseguiti)
    .where(isNotNull(schema.backupEseguiti.chiave))
    .orderBy(desc(schema.backupEseguiti.creatoIl));

  for (const voce of conFile.slice(BACKUP_DA_TENERE)) {
    const fatto = await cancellaFile({ ...voce, nota: 'File cancellato dalla rotazione.' });
    if (!fatto) {
      console.error(
        `Rotazione: il backup ${String(voce.chiave)} stava su "${String(voce.archivio)}", che oggi non e' raggiungibile. Il file resta dov'e'.`
      );
    }
  }

  const tutte = await db()
    .select({ id: schema.backupEseguiti.id })
    .from(schema.backupEseguiti)
    .orderBy(desc(schema.backupEseguiti.creatoIl));
  for (const voce of tutte.slice(RIGHE_DI_DIARIO)) {
    await db().delete(schema.backupEseguiti).where(eq(schema.backupEseguiti.id, voce.id));
  }
}

/**
 * Cancella un backup su richiesta, dal pannello. Serve per i file che la rotazione non
 * toccherebbe ancora ma che non si vogliono tenere: per esempio quelli rimasti sul
 * disco del server dopo il passaggio al bucket.
 */
export async function eliminaBackup(id: string): Promise<boolean> {
  const righe = await db()
    .select({
      id: schema.backupEseguiti.id,
      chiave: schema.backupEseguiti.chiave,
      archivio: schema.backupEseguiti.archivio,
    })
    .from(schema.backupEseguiti)
    .where(eq(schema.backupEseguiti.id, id))
    .limit(1);
  const voce = righe[0];
  if (!voce) return false;

  return cancellaFile({ ...voce, nota: 'File cancellato a mano dalla dashboard.' });
}

/**
 * Esegue un backup. Non solleva: un fallimento è una riga nel diario, perché chi
 * lo chiama è il pianificatore o una pagina del pannello, e in nessuno dei due
 * casi un backup andato male deve buttare giù qualcosa.
 */
export async function eseguiBackup(
  opzioni: { origine?: 'pannello' | 'automatico' } = {}
): Promise<EsitoBackup> {
  try {
    const chiave = chiaveDiCifratura(envServer().BACKUP_KEY);
    const { testo, righe } = await componiNdjson();
    const file = impacchetta(testo, chiave);

    const deposito = archivio();
    const nome = chiaveNuova(new Date());
    await deposito.salva(nome, file, 'application/octet-stream');

    await scriviNelDiario({
      esito: 'riuscito',
      chiave: nome,
      byte: file.length,
      righe,
      archivio: deposito.nome,
      origine: opzioni.origine ?? 'automatico',
    });
    await ruota();

    return { ok: true, chiave: nome, byte: file.length, righe, archivio: deposito.nome };
  } catch (errore) {
    const messaggio = messaggioSicuro(errore);
    // Il diario è l'unico posto in cui questo fallimento diventa visibile, quindi
    // se anche la scrittura del diario non riesce (database giù) non si insiste.
    try {
      await scriviNelDiario({
        esito: 'fallito',
        messaggio,
        origine: opzioni.origine ?? 'automatico',
      });
    } catch {
      /* database non raggiungibile: resta il valore di ritorno */
    }
    return { ok: false, messaggio };
  }
}

export interface VoceDiario {
  id: string;
  esito: 'riuscito' | 'fallito';
  chiave: string | null;
  byte: number | null;
  righe: number | null;
  archivio: string | null;
  messaggio: string | null;
  origine: string;
  creatoIl: Date;
}

export async function elencaBackup(limite = 30): Promise<VoceDiario[]> {
  return db()
    .select({
      id: schema.backupEseguiti.id,
      esito: schema.backupEseguiti.esito,
      chiave: schema.backupEseguiti.chiave,
      byte: schema.backupEseguiti.byte,
      righe: schema.backupEseguiti.righe,
      archivio: schema.backupEseguiti.archivio,
      messaggio: schema.backupEseguiti.messaggio,
      origine: schema.backupEseguiti.origine,
      creatoIl: schema.backupEseguiti.creatoIl,
    })
    .from(schema.backupEseguiti)
    .orderBy(desc(schema.backupEseguiti.creatoIl))
    .limit(limite);
}

/** Il file di un backup, per il download dal pannello. */
export async function leggiFileBackup(chiave: string): Promise<Buffer | null> {
  if (!chiave.startsWith('backup/') || !chiave.endsWith(ESTENSIONE_BACKUP)) return null;
  // La chiave non arriva dal browser a caso: deve essere una di quelle scritte nel
  // diario. Senza questo controllo il pannello diventerebbe un modo di leggere
  // qualunque oggetto dell'archivio.
  const righe = await db()
    .select({ chiave: schema.backupEseguiti.chiave })
    .from(schema.backupEseguiti)
    .where(eq(schema.backupEseguiti.chiave, chiave))
    .limit(1);
  if (righe.length === 0) return null;

  const file = await archivio().leggi(chiave);
  return file?.contenuto ?? null;
}

/** Se la cifratura è configurata. Il pannello lo dice prima di provare. */
export function backupConfigurato(): boolean {
  try {
    chiaveDiCifratura(envServer().BACKUP_KEY);
    return true;
  } catch {
    return false;
  }
}
