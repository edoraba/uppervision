/**
 * Gli errori del database senza i dati. Il messaggio di Drizzle riporta la query
 * con tutti i parametri (in un ripristino: hash della password, email, testi) e
 * quello di Postgres può citare i valori: nei log e nel diario dei backup vanno
 * solo codice, tabella, colonna e vincolo.
 */
import { DrizzleQueryError } from 'drizzle-orm';

const CAMPI = [['code'], ['table', 'table_name'], ['column', 'column_name'], ['constraint', 'constraint_name']] as const;

/** La descrizione sicura di un errore del database, o null se non lo è. */
function delDatabase(e: unknown): string | null {
  let trovata = false;
  for (let x = e, n = 0; x instanceof Error && n < 5; x = x.cause, n++) {
    const campi = x as unknown as Record<string, unknown>;
    if (x instanceof DrizzleQueryError) trovata = true;
    else if (trovata || 'severity' in campi) {
      const detti = CAMPI.flatMap((nomi) => {
        const v = nomi.map((k) => campi[k]).find((c) => typeof c === 'string');
        return v ? [`${nomi[0]} ${String(v)}`] : [];
      });
      return `errore del database${detti.length ? ` (${detti.join(', ')})` : ''}`;
    }
  }
  return trovata ? 'errore del database' : null;
}

/** Il messaggio da scrivere o conservare. */
export const messaggioSicuro = (e: unknown): string => delDatabase(e) ?? (e instanceof Error ? e.message : String(e));

/** Per console.error: l'errore intero, con lo stack, solo se non viene dal database. */
export const perIlLog = (e: unknown): unknown => delDatabase(e) ?? e;
