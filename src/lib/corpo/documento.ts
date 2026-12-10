/**
 * Il testo lungo dei contenuti (oggi "Il progetto" di un lavoro): un documento
 * strutturato come lo produce l'editor del pannello (Tiptap, JSON di
 * ProseMirror), mai HTML scritto a mano.
 *
 * Perché un documento e non HTML (docs/CMS.md diceva "HTML pulito"):
 * - le foto dentro il testo sono riferimenti a media, non indirizzi: si contano
 *   negli usi (una foto usata nel testo non si cancella) e prendono sempre le
 *   varianti e il punto di fuoco di oggi;
 * - l'HTML lo scrive solo `inHtml()` qui sotto, con ogni testo passato da
 *   `esc()`: quello che arriva dal pannello non può portare script o stili,
 *   perché lo schema non ha un posto dove metterli.
 *
 * Lo schema è una lista chiusa: un nodo o un segno che non è qui fa rifiutare
 * il salvataggio. Aggiungere un blocco vuol dire aggiungerlo in tre posti:
 * lo schema, `inHtml()` e l'editor (src/scripts/pannello/editor/).
 */
import { z } from 'zod';
import { hrefValido } from './link';

export { hrefValido };

// ── Schema ───────────────────────────────────────────────────────────────

const MAX_TESTO = 20_000;

const segno = z.discriminatedUnion('type', [
  z.object({ type: z.literal('bold') }).strict(),
  z.object({ type: z.literal('italic') }).strict(),
  z
    .object({
      type: z.literal('link'),
      attrs: z.object({ href: z.string().refine(hrefValido, 'Link non valido') }).loose(),
    })
    .strict(),
]);

const testo = z
  .object({ type: z.literal('text'), text: z.string().min(1).max(MAX_TESTO), marks: z.array(segno).max(3).optional() })
  .strict();
const aCapo = z.object({ type: z.literal('hardBreak') }).strict();
const inLinea = z.union([testo, aCapo]);

const paragrafo = z.object({ type: z.literal('paragraph'), content: z.array(inLinea).optional() }).strict();
const titoletto = z
  .object({
    type: z.literal('heading'),
    attrs: z.object({ level: z.union([z.literal(2), z.literal(3)]) }).strict(),
    content: z.array(inLinea).optional(),
  })
  .strict();
const voce = z.object({ type: z.literal('listItem'), content: z.array(paragrafo).min(1).max(20) }).strict();
const elenco = z.object({ type: z.literal('bulletList'), content: z.array(voce).min(1).max(60) }).strict();
const elencoNumerato = z
  .object({
    type: z.literal('orderedList'),
    attrs: z.object({ start: z.number().int().min(1).max(999).optional(), type: z.string().nullable().optional() }).strict().optional(),
    content: z.array(voce).min(1).max(60),
  })
  .strict();
const citazione = z
  .object({
    type: z.literal('blockquote'),
    attrs: z.object({ fonte: z.string().max(160).nullable().optional() }).strict().optional(),
    content: z.array(paragrafo).min(1).max(10),
  })
  .strict();
const separatore = z.object({ type: z.literal('horizontalRule') }).strict();

export const MISURE_FOTO = ['colonna', 'larga', 'piena'] as const;
export type MisuraFoto = (typeof MISURE_FOTO)[number];
const idMedia = z.string().min(1).max(40);
const foto = z
  .object({
    type: z.literal('foto'),
    attrs: z
      .object({
        media: z.array(idMedia).min(1).max(3),
        didascalia: z.string().max(300).nullable().optional(),
        misura: z.enum(MISURE_FOTO),
      })
      .strict(),
  })
  .strict();
const dati = z
  .object({
    type: z.literal('dati'),
    attrs: z
      .object({
        voci: z
          .array(z.object({ cifra: z.string().max(24), etichetta: z.string().max(80) }).strict())
          .min(1)
          .max(4),
      })
      .strict(),
  })
  .strict();

const blocco = z.union([paragrafo, titoletto, elenco, elencoNumerato, citazione, separatore, foto, dati]);

export const schemaDocumento = z.object({ type: z.literal('doc'), content: z.array(blocco).max(400) }).strict();

export type Documento = z.infer<typeof schemaDocumento>;
export type Blocco = z.infer<typeof blocco>;
type InLinea = z.infer<typeof inLinea>;

/** Un documento vuoto (o solo paragrafi vuoti) è come nessun documento. */
export function vuoto(d: Documento | null | undefined): boolean {
  if (!d) return true;
  return d.content.every((b) => b.type === 'paragraph' && !(b.content ?? []).some((n) => n.type === 'text' && n.text.trim()));
}

/** Gli id dei media usati nel documento, per contare gli usi. */
export function mediaUsati(d: Documento | null | undefined): string[] {
  if (!d) return [];
  return [...new Set(d.content.flatMap((b) => (b.type === 'foto' ? b.attrs.media : [])))];
}

/** Il testo nudo, per descrizioni e conteggi. */
export function testoNudo(d: Documento | null | undefined): string {
  if (!d) return '';
  const riga = (c: InLinea[] | undefined) => (c ?? []).map((n) => (n.type === 'text' ? n.text : ' ')).join('');
  const parti: string[] = [];
  for (const b of d.content) {
    if (b.type === 'paragraph' || b.type === 'heading') parti.push(riga(b.content));
    else if (b.type === 'bulletList' || b.type === 'orderedList') for (const v of b.content) for (const p of v.content) parti.push(riga(p.content));
    else if (b.type === 'blockquote') for (const p of b.content) parti.push(riga(p.content));
  }
  return parti.join(' ').replace(/\s+/g, ' ').trim();
}

// ── HTML ─────────────────────────────────────────────────────────────────

export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** Come diventa un'immagine dentro il testo: lo decide chi chiama (il sito o l'anteprima). */
export interface FotoNelTesto {
  src: string;
  srcset: string;
  width: number;
  height: number;
  alt: string;
  fuoco: string | undefined;
}

function inLineaHtml(c: InLinea[] | undefined): string {
  return (c ?? [])
    .map((n) => {
      if (n.type === 'hardBreak') return '<br>';
      let h = esc(n.text);
      // l'ordine è fisso: il link fuori, poi accento e grassetto, così due
      // documenti uguali danno sempre lo stesso HTML
      const tipi = new Set((n.marks ?? []).map((m) => m.type));
      if (tipi.has('bold')) h = `<strong>${h}</strong>`;
      if (tipi.has('italic')) h = `<em>${h}</em>`;
      const link = n.marks?.find((m) => m.type === 'link');
      if (link && link.type === 'link') {
        const href = link.attrs.href;
        const fuori = /^https?:/i.test(href);
        h = `<a href="${esc(href)}"${fuori ? ' rel="noopener noreferrer"' : ''}>${h}</a>`;
      }
      return h;
    })
    .join('');
}

/**
 * Il documento in HTML. `immagine` risolve un id di media (null se il media
 * non c'è più: la foto si salta, non si rompe la pagina).
 */
export function inHtml(d: Documento | null | undefined, immagine: (id: string, misura: MisuraFoto, quante: number) => FotoNelTesto | null): string {
  if (!d) return '';
  const out: string[] = [];
  for (const b of d.content) {
    switch (b.type) {
      case 'paragraph': {
        const h = inLineaHtml(b.content);
        if (h.trim()) out.push(`<p>${h}</p>`);
        break;
      }
      case 'heading':
        out.push(`<h${b.attrs.level}>${inLineaHtml(b.content)}</h${b.attrs.level}>`);
        break;
      case 'bulletList':
      case 'orderedList': {
        const tag = b.type === 'bulletList' ? 'ul' : 'ol';
        const start = b.type === 'orderedList' && b.attrs?.start && b.attrs.start > 1 ? ` start="${b.attrs.start}"` : '';
        const voci = b.content.map((v) => `<li>${v.content.map((p) => inLineaHtml(p.content)).join('<br>')}</li>`).join('');
        out.push(`<${tag}${start}>${voci}</${tag}>`);
        break;
      }
      case 'blockquote': {
        const fonte = b.attrs?.fonte?.trim();
        out.push(
          `<figure class="c-citazione"><blockquote>${b.content.map((p) => `<p>${inLineaHtml(p.content)}</p>`).join('')}</blockquote>${
            fonte ? `<figcaption>${esc(fonte)}</figcaption>` : ''
          }</figure>`
        );
        break;
      }
      case 'horizontalRule':
        out.push('<hr>');
        break;
      case 'foto': {
        const imgs = b.attrs.media
          .map((id) => immagine(id, b.attrs.misura, b.attrs.media.length))
          .filter((f): f is FotoNelTesto => f !== null)
          .map(
            (f) =>
              `<img src="${esc(f.src)}" srcset="${esc(f.srcset)}" sizes="${b.attrs.misura === 'colonna' ? '(min-width: 821px) 50vw, 100vw' : '100vw'}" width="${f.width}" height="${f.height}" alt="${esc(f.alt)}" loading="lazy" decoding="async"${f.fuoco ? ` style="object-position: ${esc(f.fuoco)}"` : ''}>`
          );
        if (!imgs.length) break;
        const dida = b.attrs.didascalia?.trim();
        out.push(
          `<figure class="c-foto c-${b.attrs.misura}${imgs.length > 1 ? ` c-${imgs.length}` : ''}"><div class="c-foto-dentro">${imgs.join('')}</div>${
            dida ? `<figcaption>${esc(dida)}</figcaption>` : ''
          }</figure>`
        );
        break;
      }
      case 'dati': {
        const voci = b.attrs.voci.filter((v) => v.cifra.trim() || v.etichetta.trim());
        if (voci.length) out.push(`<dl class="c-dati">${voci.map((v) => `<div><dt>${esc(v.etichetta)}</dt><dd>${esc(v.cifra)}</dd></div>`).join('')}</dl>`);
        break;
      }
    }
  }
  return out.join('\n');
}
