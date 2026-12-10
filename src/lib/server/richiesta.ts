import type { APIContext, AstroGlobal } from 'astro';
import { ipOffuscato } from './auth/sessioni';
import { envServer } from './env';

/**
 * L'indirizzo di chi visita. Dietro Cloudflare e Traefik la connessione arriva
 * da Traefik, quindi `clientAddress` sarebbe lo stesso per tutti: il blocco per
 * IP chiuderebbe fuori chiunque dopo cinque errori di uno solo. Si legge
 * l'header di Cloudflare, poi quello di Traefik, e solo in ultimo la connessione
 * (in locale).
 *
 * Gli header si possono falsificare da chi raggiunge il server senza passare da
 * Cloudflare: al massimo evita il blocco per IP, e resta quello per account.
 */
export function indirizzo(ctx: Pick<APIContext, 'request' | 'clientAddress'>): string | undefined {
  const h = ctx.request.headers;
  const cf = h.get('cf-connecting-ip');
  if (cf) return cf.trim();
  const inoltro = h.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (inoltro) return inoltro;
  try {
    return ctx.clientAddress;
  } catch {
    return undefined;
  }
}

/** L'IP offuscato, per il registro e il blocco dei tentativi. */
export function ipDi(ctx: AstroGlobal | APIContext): string | null {
  return ipOffuscato(indirizzo(ctx), envServer().SESSION_SECRET);
}

/** I campi di testo di un modulo, puliti. Un file al posto di un testo vale vuoto. */
export function testo(modulo: FormData, nome: string, massimo = 2000): string {
  const v = modulo.get(nome);
  return typeof v === 'string' ? v.trim().slice(0, massimo) : '';
}
