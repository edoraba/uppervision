import { z } from 'zod';

/**
 * Variabili d'ambiente del CMS, lette **solo a runtime** e solo da process.env.
 *
 * Mai `import.meta.env` qui: Vite lo congela nel bundle durante la build, e una
 * password cambiata in Envergo resterebbe quella vecchia finché non si
 * ricostruisce l'immagine (guaio visto dal vivo in ecole-universitaire). Le
 * variabili di build (SITE_URL, PUBLIC_ENV, PUBLIC_VETRINA) stanno altrove.
 *
 * Nessuna è obbligatoria per la build: `pnpm build` deve girare senza database
 * e senza segreti (CLAUDE.md, "Prova del confine"). Le pagine del pannello le
 * chiedono quando servono, e se mancano lo dicono.
 */
const schemaServer = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL mancante: il pannello non può funzionare'),
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET troppo corta: servono almeno 32 caratteri'),
  /** L'unico accesso al pannello, creato al primo tentativo se la tabella è vuota. */
  ADMIN_EMAIL: z.email().optional(),
  ADMIN_PASSWORD: z.string().optional(),
  /** 32 byte in base64 o esadecimale. Senza, il backup non parte e il pannello lo dice. */
  BACKUP_KEY: z.string().optional(),
  /** `1` sul server: accende il backup automatico. Spento in build e in locale. */
  BACKUP_AUTOMATICO: z.string().optional(),
  /** Bucket R2. Senza tutte e quattro, i file vanno sul disco (MEDIA_DIR). */
  R2_ENDPOINT: z.url().optional(),
  R2_BUCKET: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
});

export type EnvServer = z.infer<typeof schemaServer>;

export function envServer(): EnvServer {
  const risultato = schemaServer.safeParse(process.env);
  if (!risultato.success) {
    throw new Error(`Configurazione del pannello non valida:\n${z.prettifyError(risultato.error)}`);
  }
  return risultato.data;
}

/** Se il pannello può partire: il database e il segreto delle sessioni ci sono. */
export function cmsConfigurato(): boolean {
  return Boolean(process.env.DATABASE_URL) && (process.env.SESSION_SECRET?.length ?? 0) >= 32;
}
