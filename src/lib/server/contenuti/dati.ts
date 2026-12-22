/**
 * La forma dei contenuti a struttura fissa e della squadra (fase 3,
 * docs/CMS.md). Ogni voce ha uno schema Zod (che il deposito usa per
 * salvare) e un valore di partenza preso dai testi di oggi in src/dati/: il
 * pannello lo mostra finché la voce non è mai stata salvata, e il sito lo usa
 * finché non è pubblicata.
 *
 * Cosa NON passa dal pannello, e perché (deciso il 10-12-2026): nomi, accento
 * e riga breve di servizi e settori, l'anagrafica e le credenziali. Stanno in
 * testata e nel piede di ogni pagina, anche di quelle statiche (contatti,
 * privacy, cookie, 404, 500), che si costruiscono senza database.
 */
import { z } from 'zod';
import { SERVIZI, SETTORI, type Servizio, type Settore } from '../../../dati/catalogo';
import { METODO, PAGINE_SERVIZI, PAGINE_SETTORI, STRUMENTI } from '../../../dati/pagine';
import { CLIENTI } from '../../../dati/studio';

const slugServizi = SERVIZI.map((s) => s.slug) as [string, ...string[]];
const slugSettori = SETTORI.map((s) => s.slug) as [string, ...string[]];

/** Testo obbligatorio, tagliato, con un messaggio che dice quale campo. */
const testo = (nome: string, max: number) =>
  z.string().trim().min(1, `Manca ${nome}.`).max(max, `${nome[0]!.toUpperCase()}${nome.slice(1)}: al massimo ${String(max)} caratteri.`);
const facoltativo = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((s) => s || null)
    .nullable();
const idMedia = z.string().max(40).nullable();

// ── Servizi ──────────────────────────────────────────────────────────────

export const schemaServizio = z.object({
  descrizione: testo('la descrizione', 240),
  foto: idMedia,
  apertura: testo('la frase d’apertura', 400),
  consegne: z
    .array(z.object({ titolo: testo('il titolo di una consegna', 80), nota: testo('la nota di una consegna', 240) }))
    .min(1, 'Serve almeno una consegna.')
    .max(6, 'Al massimo sei consegne.'),
  fasi: z.tuple([testo('la fase 1', 240), testo('la fase 2', 240), testo('la fase 3', 240), testo('la fase 4', 240)]),
  formati: z.array(z.string().trim().min(1).max(24, 'Un formato è troppo lungo: al massimo 24 caratteri.')).max(12, 'Al massimo dodici formati.'),
  settori: z.array(z.enum(slugSettori)).max(6),
  domande: z
    .array(z.object({ d: testo('una domanda', 160), r: testo('una risposta', 600) }))
    .max(10, 'Al massimo dieci domande.'),
  seoTitolo: facoltativo(70),
  seoDescrizione: facoltativo(170),
  /** Solo per i controlli della dashboard. */
  parolaChiave: facoltativo(60).optional(),
});
export type DatiServizio = z.infer<typeof schemaServizio>;

export function servizioDiPartenza(slug: string): DatiServizio {
  const s = SERVIZI.find((x) => x.slug === slug)!;
  const p = PAGINE_SERVIZI[slug]!;
  return {
    descrizione: s.descrizione,
    foto: null,
    apertura: p.apertura,
    consegne: p.consegne.map((c) => ({ ...c })),
    fasi: [...p.fasi],
    formati: [...(p.formati ?? [])],
    settori: [...p.settori],
    domande: p.domande.map((d) => ({ ...d })),
    seoTitolo: null,
    seoDescrizione: null,
  };
}

// ── Settori ──────────────────────────────────────────────────────────────

export const schemaSettore = z.object({
  foto: idMedia,
  problema: testo('il punto', 400),
  servizi: z
    .array(z.object({ slug: z.enum(slugServizi), perche: testo('il perché di un servizio', 240) }))
    .min(1, 'Serve almeno un servizio.')
    .max(5, 'Al massimo cinque servizi.'),
  seoTitolo: facoltativo(70),
  seoDescrizione: facoltativo(170),
  /** Solo per i controlli della dashboard. */
  parolaChiave: facoltativo(60).optional(),
});
export type DatiSettore = z.infer<typeof schemaSettore>;

export function settoreDiPartenza(slug: string): DatiSettore {
  const p = PAGINE_SETTORI[slug]!;
  return { foto: null, problema: p.problema, servizi: p.servizi.map((s) => ({ ...s })), seoTitolo: null, seoDescrizione: null };
}

// ── Metodo (home e Studio) ───────────────────────────────────────────────

const fase = (n: number) =>
  z.object({
    titolo: testo(`il titolo della fase ${String(n)}`, 40),
    testo: testo(`il testo della fase ${String(n)}`, 260),
    dato: testo(`il dato della fase ${String(n)}`, 60),
    foto: idMedia,
  });

const consegne = z.object({
  per: testo('il titolo delle consegne', 40),
  voci: z
    .array(z.string().trim().min(1).max(80, 'Una voce delle consegne è troppo lunga: al massimo 80 caratteri.'))
    .min(1, 'Serve almeno una voce per ogni elenco di consegne.')
    .max(6, 'Al massimo sei voci per ogni elenco di consegne.'),
});
export const schemaMetodo = z.object({
  fasi: z.tuple([fase(1), fase(2), fase(3), fase(4)]),
  consegne: z.tuple([consegne, consegne]),
});
export type DatiMetodo = z.infer<typeof schemaMetodo>;

export const metodoDiPartenza = (): DatiMetodo => ({
  fasi: METODO.fasi.map((f) => ({ titolo: f.titolo, testo: f.testo, dato: f.dato, foto: null })) as DatiMetodo['fasi'],
  consegne: METODO.consegne.map((c) => ({ per: c.per, voci: [...c.voci] })) as DatiMetodo['consegne'],
});

// ── Studio: strumenti e clienti ──────────────────────────────────────────

export const schemaStudio = z.object({
  strumenti: z
    .array(z.object({ titolo: testo('il nome di uno strumento', 60), testo: testo('il testo di uno strumento', 240) }))
    .min(1, 'Serve almeno uno strumento.')
    .max(8, 'Al massimo otto strumenti.'),
  /** Solo nomi con il permesso scritto del cliente (docs/PAGINE.md). */
  clienti: z.array(z.string().trim().min(1).max(60, 'Il nome di un cliente è troppo lungo: al massimo 60 caratteri.')).max(30, 'Al massimo trenta clienti.'),
});
export type DatiStudio = z.infer<typeof schemaStudio>;

export const studioDiPartenza = (): DatiStudio => ({
  strumenti: STRUMENTI.map((s) => ({ titolo: s.titolo, testo: s.testo })),
  clienti: [...CLIENTI],
});

// ── Squadra ──────────────────────────────────────────────────────────────

export const schemaPersona = z.object({
  nome: testo('il nome', 80),
  /** Architetto, pilota SAPR o tutti e due: scritto come si vuole leggerlo. */
  ruolo: testo('il ruolo', 80),
  riga: facoltativo(200),
  foto: idMedia,
  /** Facoltativi: si mostrano solo se compilati. */
  attestato: facoltativo(120),
  albo: facoltativo(120),
});
export type DatiPersona = z.infer<typeof schemaPersona>;

export const personaVuota = (nome: string): DatiPersona => ({ nome, ruolo: 'Architetto', riga: null, foto: null, attestato: null, albo: null });

// ── Le chiavi ────────────────────────────────────────────────────────────

export type Voce =
  | { tipo: 'servizio'; slug: string; chiave: string; titolo: string; servizio: Servizio }
  | { tipo: 'settore'; slug: string; chiave: string; titolo: string; settore: Settore }
  | { tipo: 'metodo'; chiave: 'metodo'; titolo: string }
  | { tipo: 'studio'; chiave: 'studio'; titolo: string };

export const VOCI: Voce[] = [
  ...SERVIZI.map((s) => ({ tipo: 'servizio' as const, slug: s.slug, chiave: `servizio:${s.slug}`, titolo: `${s.titolo} ${s.accento}`, servizio: s })),
  ...SETTORI.map((s) => ({ tipo: 'settore' as const, slug: s.slug, chiave: `settore:${s.slug}`, titolo: s.titolo, settore: s })),
  { tipo: 'metodo', chiave: 'metodo', titolo: 'Metodo' },
  { tipo: 'studio', chiave: 'studio', titolo: 'Strumenti e clienti' },
];

export const voce = (chiave: string): Voce | undefined => VOCI.find((v) => v.chiave === chiave);

/** L'indirizzo della scheda nel pannello. */
export function hrefVoce(v: Voce): string {
  if (v.tipo === 'servizio') return `/admin/testi/servizi/${v.slug}/`;
  if (v.tipo === 'settore') return `/admin/testi/settori/${v.slug}/`;
  return `/admin/testi/${v.tipo}/`;
}

/** Schema e valore di partenza di una voce. */
export function regoleDi(v: Voce): { schema: z.ZodType<Record<string, unknown>>; partenza: () => Record<string, unknown> } {
  switch (v.tipo) {
    case 'servizio':
      return { schema: schemaServizio as never, partenza: () => servizioDiPartenza(v.slug) };
    case 'settore':
      return { schema: schemaSettore as never, partenza: () => settoreDiPartenza(v.slug) };
    case 'metodo':
      return { schema: schemaMetodo as never, partenza: metodoDiPartenza };
    case 'studio':
      return { schema: schemaStudio as never, partenza: studioDiPartenza };
  }
}

/** Le foto scelte in una voce, per gli usi dei media. */
export function fotoDi(v: Voce, d: Record<string, unknown>): string[] {
  if (v.tipo === 'metodo') return (d as DatiMetodo).fasi.map((f) => f.foto).filter((x): x is string => Boolean(x));
  if (v.tipo === 'servizio' || v.tipo === 'settore') return (d as { foto: string | null }).foto ? [(d as { foto: string }).foto] : [];
  return [];
}
