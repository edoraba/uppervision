/**
 * Difesa contro il CSRF sulle richieste che modificano qualcosa.
 *
 * Il cookie di sessione è `SameSite=Strict`, quindi un sito terzo non riesce a
 * farlo viaggiare: è già la difesa principale. Questo controllo è il secondo
 * strato, e usa gli header che il browser mette da sé e che una pagina non può
 * falsificare:
 *
 *   Sec-Fetch-Site   dice se la richiesta nasce dallo stesso sito
 *   Origin           l'origine di partenza, sempre presente sulle POST
 *
 * Si preferisce questo a un token nascosto nel form perché non ha stato da
 * gestire e non si dimentica su un form nuovo. Quando servirà anche il token
 * sincronizzato (per esempio per le API chiamate da fuori il browser), si
 * aggiunge accanto, non al posto.
 */

export type EsitoOrigine = { ok: true } | { ok: false; motivo: string };

export function verificaOrigine(richiesta: Request): EsitoOrigine {
  const sito = richiesta.headers.get('sec-fetch-site');
  // I browser moderni lo mandano sempre. Se c'è, decide da solo.
  if (sito !== null) {
    return sito === 'same-origin' || sito === 'none'
      ? { ok: true }
      : { ok: false, motivo: `richiesta da ${sito}` };
  }

  // Ripiego per i client che non mandano Sec-Fetch-Site: si confronta Origin con
  // l'host della richiesta. Dietro Traefik l'host arriva in X-Forwarded-Host.
  const origine = richiesta.headers.get('origin');
  if (!origine) return { ok: false, motivo: 'nessuna origine dichiarata' };

  const atteso = richiesta.headers.get('x-forwarded-host') ?? richiesta.headers.get('host');
  if (!atteso) return { ok: false, motivo: 'host assente' };

  try {
    return new URL(origine).host === atteso
      ? { ok: true }
      : { ok: false, motivo: 'origine diversa dall host' };
  } catch {
    return { ok: false, motivo: 'origine non interpretabile' };
  }
}
