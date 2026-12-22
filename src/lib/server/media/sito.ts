/**
 * Una foto è cambiata (punto di fuoco, testo alternativo, file più leggeri):
 * può stare in ogni pagina, quindi il sito rilegge tutto e la cache si svuota.
 */
import { dopoRipristinoContenuti } from '../contenuti/deposito';
import { dopoRipristino } from '../lavori/deposito';

export async function fotoCambiate(): Promise<void> {
  await dopoRipristino();
  await dopoRipristinoContenuti();
}
