/**
 * La forma di un lavoro nel CMS (docs/CMS.md, "Lavori"). Un lavoro ha due
 * copie degli stessi dati: la **bozza**, che il pannello modifica, e la
 * **pubblicata**, che il sito mostra. Pubblicare copia la bozza nella
 * pubblicata; finché non si pubblica, il sito non cambia.
 *
 * Due livelli di controllo:
 * - per **salvare** basta che i dati abbiano la forma giusta (`schemaDati`):
 *   una bozza può essere incompleta;
 * - per **pubblicare** servono anche titolo, luogo, copertina e il testo
 *   alternativo di ogni foto (`problemiPerPubblicare`).
 */
import { z } from 'zod';
import { SERVIZI, SETTORI } from '../../../dati/catalogo';
import { schemaDocumento, testoNudo, type Blocco, type Documento } from '../../corpo/documento';

const slugServizi = SERVIZI.map((s) => s.slug) as [string, ...string[]];
const slugSettori = SETTORI.map((s) => s.slug) as [string, ...string[]];

const breve = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((s) => s || null)
    .nullable();

export const CAMPI_SCHEDA = [
  { chiave: 'quota', titolo: 'Quota di volo', esempio: '120 m' },
  { chiave: 'superficie', titolo: 'Superficie', esempio: '14 ettari' },
  { chiave: 'punti', titolo: 'Punti rilevati', esempio: '38 milioni' },
  { chiave: 'risoluzione', titolo: 'Risoluzione a terra', esempio: '1,2 cm/px' },
  { chiave: 'strumenti', titolo: 'Strumenti', esempio: 'DJI Mavic 3 Enterprise, Leica BLK360' },
  { chiave: 'formati', titolo: 'Formati consegnati', esempio: 'Ortofoto GeoTIFF, nuvola E57, DWG' },
] as const;
export type ChiaveScheda = (typeof CAMPI_SCHEDA)[number]['chiave'];

export const schemaScheda = z.object(
  Object.fromEntries(CAMPI_SCHEDA.map((c) => [c.chiave, breve(160).optional()])) as Record<ChiaveScheda, z.ZodOptional<ReturnType<typeof breve>>>
);
export type Scheda = Partial<Record<ChiaveScheda, string | null>>;

/**
 * La galleria e la scheda tecnica di prima, come blocchi in fondo al testo.
 *
 * Fino al 22-12-2026 erano campi a parte (`galleria`, `scheda`) e stavano
 * fisse sotto il testo. Ora sono sezioni come le altre: chi legge un lavoro
 * salvato prima (dal database, da una versione, da un backup) passa da qui, e
 * al primo salvataggio i campi vecchi restano vuoti. Niente migrazione dei
 * dati. Con il blocco "consegna" i formati non si ripetono nella scheda.
 */
export function conBlocchi<T extends { galleria: string[]; scheda: Scheda; corpo: Documento | null }>(d: T): T {
  const consegna = d.corpo?.content.some((b) => b.type === 'consegna');
  const voci = CAMPI_SCHEDA.flatMap((c) => {
    const v = d.scheda[c.chiave]?.trim();
    return v && !(consegna && c.chiave === 'formati') ? [{ nome: c.titolo as string, valore: v }] : [];
  });
  const nuovi: Blocco[] = [
    ...(voci.length ? [{ type: 'scheda' as const, attrs: { voci } }] : []),
    ...(d.galleria.length ? [{ type: 'provini' as const, attrs: { media: d.galleria } }] : []),
  ];
  const corpo = nuovi.length ? { type: 'doc' as const, content: [...(d.corpo?.content ?? []), ...nuovi] } : d.corpo;
  return { ...d, corpo, galleria: [], scheda: {} };
}

/**
 * Un valore come testo da confrontare: chiavi in ordine (Postgres le
 * riordina) e senza i campi vuoti. `cambia` può sostituire un campo.
 */
export const canonico = (valore: unknown, cambia?: (chiave: string) => string | undefined): string =>
  JSON.stringify(valore, (k, v: unknown) => {
    const altro = cambia?.(k);
    if (altro !== undefined) return altro;
    if (v === null || v === undefined) return undefined;
    if (typeof v === 'object' && !Array.isArray(v)) return Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)));
    return v;
  });

export const schemaDati = z.object({
  titolo: z.string().trim().min(1, 'Il titolo serve anche in bozza.').max(120),
  servizio: z.enum(slugServizi),
  settore: z.enum(slugSettori),
  luogo: breve(80),
  anno: z.number().int().min(2010).max(2100).nullable(),
  cliente: breve(120),
  /** Senza il sì scritto del cliente il nome non esce mai (docs/PAGINE.md). */
  clienteCitabile: z.boolean(),
  copertina: z.string().max(40).nullable(),
  /** Vuota dal 22-12-2026: la galleria è il blocco "provini" del corpo (`conBlocchi`). */
  galleria: z.array(z.string().max(40)).max(40),
  corpo: schemaDocumento.nullable(),
  /** Vuota dal 22-12-2026: la scheda tecnica è il blocco "scheda" del corpo. */
  scheda: schemaScheda,
  seoTitolo: breve(70),
  seoDescrizione: breve(170),
  /** Solo per i controlli della dashboard: sul sito non esce. Manca nei lavori salvati prima del 22-12-2026. */
  parolaChiave: breve(60).optional(),
  /** Arrivato con l'importazione dei lavori di prova: il pannello lo segnala finché non si toglie. */
  segnaposto: z.boolean(),
});

export interface DatiLavoro {
  titolo: string;
  servizio: string;
  settore: string;
  luogo: string | null;
  anno: number | null;
  cliente: string | null;
  clienteCitabile: boolean;
  copertina: string | null;
  galleria: string[];
  corpo: Documento | null;
  scheda: Scheda;
  seoTitolo: string | null;
  seoDescrizione: string | null;
  parolaChiave?: string | null | undefined;
  segnaposto: boolean;
}

export const datiVuoti = (titolo: string): DatiLavoro => ({
  titolo,
  servizio: SERVIZI[0]!.slug,
  settore: SETTORI[0]!.slug,
  luogo: null,
  anno: null,
  cliente: null,
  clienteCitabile: false,
  copertina: null,
  galleria: [],
  corpo: null,
  scheda: {},
  seoTitolo: null,
  seoDescrizione: null,
  segnaposto: false,
});

/** Lo slug che si propone dal titolo: minuscole, senza accenti, trattini. */
export function slugDa(titolo: string): string {
  return titolo
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[’']/g, '-')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '');
}

export const schemaSlug = z
  .string()
  .trim()
  .min(2, 'L’indirizzo è troppo corto.')
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Solo lettere minuscole, numeri e trattini, senza accenti.');

/** Gli id dei media usati, ognuno con il suo ruolo (per la tabella degli usi). */
export function usiDi(d: DatiLavoro, mediaNelTesto: string[]): { mediaId: string; ruolo: 'copertina' | 'galleria' | 'testo' }[] {
  const usi = new Map<string, { mediaId: string; ruolo: 'copertina' | 'galleria' | 'testo' }>();
  if (d.copertina) usi.set(`copertina:${d.copertina}`, { mediaId: d.copertina, ruolo: 'copertina' });
  for (const id of d.galleria) usi.set(`galleria:${id}`, { mediaId: id, ruolo: 'galleria' });
  for (const id of mediaNelTesto) usi.set(`testo:${id}`, { mediaId: id, ruolo: 'testo' });
  return [...usi.values()];
}

/** Cosa manca per pubblicare: un elenco di frasi, vuoto se si può. */
export function problemiPerPubblicare(d: DatiLavoro, senzaAlt: string[]): string[] {
  const p: string[] = [];
  if (!d.luogo) p.push('Manca il luogo: compare nelle didascalie e nel titolo della pagina.');
  if (!d.copertina) p.push('Manca la copertina.');
  if (senzaAlt.length) p.push(`${senzaAlt.length === 1 ? 'Una foto non ha' : `${senzaAlt.length} foto non hanno`} il testo alternativo: si scrive nella scheda della foto.`);
  return p;
}

/** Cose da guardare prima di pubblicare, che però non lo impediscono. */
export function avvisi(d: DatiLavoro): string[] {
  const a: string[] = [];
  if (!testoNudo(d.corpo)) a.push('La pagina non ha ancora un testo: mostrerà solo le foto.');
  if (d.cliente && !d.clienteCitabile) a.push('Il nome del cliente resta nella dashboard: senza il permesso di citarlo non esce sul sito.');
  if (d.segnaposto) a.push('È ancora segnato come lavoro di prova.');
  return a;
}
