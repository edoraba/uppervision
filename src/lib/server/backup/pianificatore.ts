import { and, desc, eq, gt } from 'drizzle-orm';
import { db, schema } from '../db/client';
import { eseguiBackup } from './esportazione';
import { messaggioSicuro } from '../errori';

/**
 * Il pianificatore del backup notturno.
 *
 * PERCHÉ DENTRO L'APPLICAZIONE E NON UN CRON. Tre motivi, in ordine di peso. Il
 * database sta nella rete interna dei container e da fuori non si raggiunge, quindi
 * qualunque cosa lo tocchi gira comunque qui dentro. Un cron sul server sarebbe
 * configurazione che vive fuori da git, e questo progetto ha già pagato una
 * giornata per una cosa che non stava scritta da nessuna parte. E un workflow
 * schedulato su GitHub Actions dipenderebbe da GitHub, che il 6 agosto 2026 è
 * rimasto giù mezzo pomeriggio: un backup non deve avere fra le sue dipendenze un
 * servizio di terzi.
 *
 * NON GUARDA L'OROLOGIO, GUARDA IL DIARIO. Non c'è un "alle 3 di notte": ogni ora
 * si chiede se esiste un backup riuscito nelle ultime venti ore, e se non c'è lo
 * fa. La differenza conta: un container riavviato alle 3:05 con un cron perderebbe
 * la notte, qui recupera al primo controllo utile. Ed è idempotente, quindi due
 * processi non si pestano i piedi.
 *
 * Venti ore e non ventiquattro per lasciare gioco: con ventiquattro esatte, un
 * riavvio quotidiano poco prima della scadenza sposterebbe il backup di un'ora al
 * giorno finché non salta un giorno intero.
 */

const ORE_DI_VALIDITA = 20;
const INTERVALLO_CONTROLLO = 60 * 60 * 1000;
/** Il primo controllo non è immediato: il server prima deve stare in piedi. */
const PRIMO_CONTROLLO = 2 * 60 * 1000;

let avviato = false;
let inCorso = false;

async function serveUnBackup(): Promise<boolean> {
  const soglia = new Date(Date.now() - ORE_DI_VALIDITA * 60 * 60 * 1000);
  const righe = await db()
    .select({ id: schema.backupEseguiti.id })
    .from(schema.backupEseguiti)
    .where(
      and(eq(schema.backupEseguiti.esito, 'riuscito'), gt(schema.backupEseguiti.creatoIl, soglia))
    )
    .orderBy(desc(schema.backupEseguiti.creatoIl))
    .limit(1);
  return righe.length === 0;
}

async function controlla(): Promise<void> {
  if (inCorso) return;
  inCorso = true;
  try {
    if (!(await serveUnBackup())) return;
    const esito = await eseguiBackup();
    // Del successo si occupa il diario, che è il posto in cui lo studio lo
    // guarda: nei log del container va solo quello che richiede attenzione.
    if (!esito.ok) console.error(`Backup non riuscito: ${String(esito.messaggio)}`);
  } catch (errore) {
    // Qui ci si arriva solo se il database non risponde nemmeno per il controllo.
    console.error(
      'Il pianificatore del backup non ha potuto controllare il diario:',
      messaggioSicuro(errore)
    );
  } finally {
    inCorso = false;
  }
}

/**
 * Avvia il pianificatore, una volta per processo. Non fa niente se
 * `BACKUP_AUTOMATICO` non vale `1`: questo è anche quello che tiene il
 * pianificatore fuori dalla build, dove il modulo viene caricato ma la variabile
 * non c'è.
 */
export function avviaPianificatoreBackup(): void {
  if (avviato) return;
  if (process.env.BACKUP_AUTOMATICO !== '1') return;
  avviato = true;

  const primo = setTimeout(() => void controlla(), PRIMO_CONTROLLO);
  const orologio = setInterval(() => void controlla(), INTERVALLO_CONTROLLO);
  // `unref` perché un timer non deve tenere in piedi il processo quando arriva
  // SIGTERM: il container si deve poter fermare.
  primo.unref();
  orologio.unref();
}
