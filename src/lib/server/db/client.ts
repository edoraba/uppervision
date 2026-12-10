import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { envServer } from '../env';
import * as schema from './schema';

/**
 * Una connessione per processo, aperta alla prima query e non all'import: le
 * pagine prerenderizzate non toccano il database, e la build gira su una
 * macchina che non ne ha uno. Se un giorno la build chiede DATABASE_URL, una
 * pagina che legge dal CMS ha dimenticato `export const prerender = false`.
 */
let connessione: ReturnType<typeof crea> | null = null;

function crea() {
  const sql = postgres(envServer().DATABASE_URL, {
    // poco traffico e un solo processo: un pool piccolo basta
    max: 6,
    idle_timeout: 30,
    connect_timeout: 10,
    onnotice: () => {},
  });
  return { db: drizzle(sql, { schema }), sql };
}

export function db() {
  connessione ??= crea();
  return connessione.db;
}

export type Database = ReturnType<typeof db>;
/** La connessione o una transazione: chi scrive in più passi usa quella che riceve. */
export type Esecutore = Database | Parameters<Parameters<Database['transaction']>[0]>[0];

export async function chiudiDatabase(): Promise<void> {
  if (!connessione) return;
  await connessione.sql.end({ timeout: 5 });
  connessione = null;
}

// Su SIGTERM (docker stop) il pool si chiude prima che il processo esca: in
// ecole questo mancava, e Postgres registrava connessioni troncate a ogni deploy.
let agganciato = false;
export function chiusuraOrdinata(): void {
  if (agganciato || typeof process === 'undefined') return;
  agganciato = true;
  for (const segnale of ['SIGTERM', 'SIGINT'] as const) {
    process.once(segnale, () => {
      void chiudiDatabase().finally(() => process.exit(0));
    });
  }
}

export { schema };
