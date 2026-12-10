import { defineConfig } from 'drizzle-kit';

/**
 * Migrazioni versionate in drizzle/: si generano con `pnpm db:genera` e le
 * applica il container all'avvio, prima di servire traffico
 * (scripts/db/migra.mjs). In locale `pnpm db:migra`.
 */
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/lib/server/db/schema.ts',
  out: './drizzle',
  dbCredentials: { url: process.env.DATABASE_URL ?? '' },
  strict: true,
  verbose: true,
});
