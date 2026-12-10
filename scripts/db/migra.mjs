/**
 * Applica le migrazioni Drizzle e termina. È il primo comando del container:
 * se una migrazione fallisce il container non parte, meglio di un sito servito
 * su uno schema sbagliato. Solo dipendenze di runtime (drizzle-orm, postgres):
 * drizzle-kit nell'immagine non c'è.
 *
 * Senza DATABASE_URL non fa niente ed esce pulito: il sito pubblico deve poter
 * girare anche dove il pannello non è ancora acceso.
 */
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';

const url = process.env.DATABASE_URL;
if (!url) {
  console.log('DATABASE_URL assente: niente migrazioni, il pannello resta spento.');
  process.exit(0);
}

const sql = postgres(url, { max: 1, onnotice: () => {} });

// Al primo avvio il container del database può essere ancora in piedi a metà:
// si riprova per mezzo minuto prima di arrendersi.
for (let prova = 1; ; prova++) {
  try {
    await sql`select 1`;
    break;
  } catch (errore) {
    if (prova >= 15) {
      console.error('Database non raggiungibile:', errore instanceof Error ? errore.message : errore);
      process.exit(1);
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
}

try {
  await migrate(drizzle(sql), { migrationsFolder: './drizzle' });
  console.log('Migrazioni applicate.');
} catch (errore) {
  console.error('Migrazioni fallite:', errore instanceof Error ? errore.message : errore);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
