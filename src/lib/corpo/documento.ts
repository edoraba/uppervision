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
 * Dal 22-12-2026 il documento è tutta la pagina tra copertina e prossimo
 * lavoro: anche scheda tecnica e galleria sono blocchi, così si spostano, si
 * nascondono e si duplicano come gli altri.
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

/**
 * Lo stato di una sezione della pagina, uguale per tutti i blocchi:
 * - `nascosto`: resta nella dashboard e non esce sul sito;
 * - `inizio`: qui comincia una sezione di testo. Serve alla struttura della
 *   dashboard per tenere separati due testi finiti uno accanto all'altro; sul
 *   sito non cambia niente.
 */
const stato = { nascosto: z.literal(true).optional(), inizio: z.literal(true).optional() };
const soloStato = z.object(stato).strict().optional();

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

const paragrafo = z.object({ type: z.literal('paragraph'), attrs: soloStato, content: z.array(inLinea).optional() }).strict();
const titoletto = z
  .object({
    type: z.literal('heading'),
    attrs: z.object({ level: z.union([z.literal(2), z.literal(3)]), ...stato }).strict(),
    content: z.array(inLinea).optional(),
  })
  .strict();
const voce = z.object({ type: z.literal('listItem'), content: z.array(paragrafo).min(1).max(20) }).strict();
const elenco = z.object({ type: z.literal('bulletList'), attrs: soloStato, content: z.array(voce).min(1).max(60) }).strict();
const elencoNumerato = z
  .object({
    type: z.literal('orderedList'),
    attrs: z.object({ start: z.number().int().min(1).max(999).optional(), type: z.string().nullable().optional(), ...stato }).strict().optional(),
    content: z.array(voce).min(1).max(60),
  })
  .strict();
const citazione = z
  .object({
    type: z.literal('blockquote'),
    attrs: z.object({ fonte: z.string().max(160).nullable().optional(), ...stato }).strict().optional(),
    content: z.array(paragrafo).min(1).max(10),
  })
  .strict();
const separatore = z.object({ type: z.literal('horizontalRule'), attrs: soloStato }).strict();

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
        ...stato,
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
        ...stato,
      })
      .strict(),
  })
  .strict();

// Blocchi animati (21-12-2026), idee portate da CodegridPro e riscritte:
// - luogo: la foto a tutto schermo, il passe-partout si chiude attorno a
//   un'inquadratura, compaiono la griglia e i punti, le fasi scorrono a lato;
// - consegna: che cosa ha ricevuto il cliente, una riga per cosa, con la foto
//   che cambia nella cornice ferma accanto (dal 22-12-2026 al posto del volo
//   con le ore: un progetto medio non ha una giornata da raccontare);
// - sequenza: le foto salgono dentro un mirino fermo, nome e numero cambiano.
// Testi brevi e misure chiuse: sono blocchi da impaginato, non da romanzo.
const riga = (max: number) => z.string().max(max);
const titoloBlocco = riga(120).nullable().optional();
const luogo = z
  .object({
    type: z.literal('luogo'),
    attrs: z
      .object({
        media: idMedia,
        titolo: titoloBlocco,
        fasi: z.array(z.object({ titolo: riga(80), testo: riga(420) }).strict()).min(1).max(4),
        punti: z
          .array(z.object({ x: z.number().min(0).max(100), y: z.number().min(0).max(100), etichetta: riga(40) }).strict())
          .max(5),
        ...stato,
      })
      .strict(),
  })
  .strict();
const consegna = z
  .object({
    type: z.literal('consegna'),
    attrs: z
      .object({
        titolo: titoloBlocco,
        voci: z
          // la foto è facoltativa: '' quando non c'è
          .array(z.object({ nome: riga(80), formato: riga(80), testo: riga(240), media: z.string().max(40) }).strict())
          .min(1)
          .max(8),
        ...stato,
      })
      .strict(),
  })
  .strict();
const sequenza = z
  .object({
    type: z.literal('sequenza'),
    attrs: z
      .object({
        titolo: titoloBlocco,
        voci: z.array(z.object({ media: idMedia, titolo: riga(60) }).strict()).min(2).max(8),
        ...stato,
      })
      .strict(),
  })
  .strict();

// Le due sezioni che prima stavano fisse sotto il testo (22-12-2026):
// - provini: la galleria, da una a quaranta foto, anche più d'una per pagina;
// - scheda: la scheda tecnica, voci libere con nome e valore.
export const MAX_PROVINI = 40;
const provini = z
  .object({
    type: z.literal('provini'),
    attrs: z.object({ titolo: titoloBlocco, media: z.array(idMedia).max(MAX_PROVINI), ...stato }).strict(),
  })
  .strict();
const scheda = z
  .object({
    type: z.literal('scheda'),
    attrs: z
      .object({ titolo: titoloBlocco, voci: z.array(z.object({ nome: riga(60), valore: riga(160) }).strict()).min(1).max(12), ...stato })
      .strict(),
  })
  .strict();

export const BLOCCHI_ANIMATI = ['luogo', 'consegna', 'sequenza'] as const;

const blocco = z.union([paragrafo, titoletto, elenco, elencoNumerato, citazione, separatore, foto, dati, luogo, consegna, sequenza, provini, scheda]);

export const schemaDocumento = z.object({ type: z.literal('doc'), content: z.array(blocco).max(400) }).strict();

export type Documento = z.infer<typeof schemaDocumento>;
export type Blocco = z.infer<typeof blocco>;
type InLinea = z.infer<typeof inLinea>;

/** Un documento vuoto (o solo paragrafi vuoti) è come nessun documento. */
export function vuoto(d: Documento | null | undefined): boolean {
  if (!d) return true;
  return d.content.every((b) => b.type === 'paragraph' && !(b.content ?? []).some((n) => n.type === 'text' && n.text.trim()));
}

/** Una sezione nascosta resta nella dashboard e non esce sul sito. */
export const nascosto = (b: Blocco): boolean => b.attrs?.nascosto === true;

/** Gli id dei media di un blocco. */
export function mediaDi(b: Blocco): string[] {
  if (b.type === 'foto' || b.type === 'provini') return b.attrs.media;
  if (b.type === 'luogo') return [b.attrs.media];
  if (b.type === 'sequenza' || b.type === 'consegna') return b.attrs.voci.map((v) => v.media).filter(Boolean);
  return [];
}

/** Gli id dei media usati nel documento, per contare gli usi: anche nelle sezioni nascoste, che possono tornare. */
export function mediaUsati(d: Documento | null | undefined): string[] {
  if (!d) return [];
  return [
    ...new Set(
      d.content.flatMap(mediaDi)
    ),
  ];
}

/** Il testo nudo di quello che si vede, per descrizioni e conteggi. */
export function testoNudo(d: Documento | null | undefined): string {
  if (!d) return '';
  const riga = (c: InLinea[] | undefined) => (c ?? []).map((n) => (n.type === 'text' ? n.text : ' ')).join('');
  const parti: string[] = [];
  for (const b of d.content) {
    if (nascosto(b)) continue;
    if (b.type === 'paragraph' || b.type === 'heading') parti.push(riga(b.content));
    else if (b.type === 'bulletList' || b.type === 'orderedList') for (const v of b.content) for (const p of v.content) parti.push(riga(p.content));
    else if (b.type === 'blockquote') for (const p of b.content) parti.push(riga(p.content));
    else if (b.type === 'luogo') parti.push(b.attrs.titolo ?? '', ...b.attrs.fasi.flatMap((f) => [f.titolo, f.testo]));
    else if (b.type === 'consegna') parti.push(b.attrs.titolo ?? '', ...b.attrs.voci.flatMap((v) => [v.nome, v.formato, v.testo]));
  }
  return parti.join(' ').replace(/\s+/g, ' ').trim();
}

// ── HTML ─────────────────────────────────────────────────────────────────

export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const due = (n: number) => String(n).padStart(2, '0');

/** Un'immagine come tag, con le misure vere e il punto di fuoco. */
const tagImmagine = (f: FotoNelTesto, sizes: string, extra = '') =>
  `<img src="${esc(f.src)}" srcset="${esc(f.srcset)}" sizes="${sizes}" width="${f.width}" height="${f.height}" alt="${esc(f.alt)}" loading="lazy" decoding="async"${
    f.fuoco ? ` style="object-position: ${esc(f.fuoco)}"` : ''
  }${extra}>`;

/** Il titolo di un blocco animato, o quello di riserva (serve anche ai lettori di schermo). */
const titoloDi = (t: string | null | undefined, riserva: string) => esc(t?.trim() || riserva);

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
    if (nascosto(b)) continue;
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
      case 'luogo': {
        // Senza movimento: la foto intera con la griglia e i punti, le fasi
        // sotto. Con il movimento (src/scripts/blocchi/luogo.ts) la stessa
        // foto riempie lo schermo e il passe-partout le si chiude attorno.
        const f = immagine(b.attrs.media, 'piena', 1);
        if (!f) break;
        const titolo = titoloDi(b.attrs.titolo, 'Il luogo');
        const punti = b.attrs.punti
          .filter((p) => p.etichetta.trim())
          .map(
            (p) =>
              `<li class="c-luogo-punto${p.x > 62 ? ' c-luogo-sx' : ''}" style="left: ${p.x}%; top: ${p.y}%"><span class="c-luogo-segno" aria-hidden="true"></span><span class="c-luogo-nome">${esc(p.etichetta)}</span></li>`
          )
          .join('');
        // sul telefono le etichette non ci stanno sulla foto: i segni prendono
        // un numero e i nomi vanno in questa legenda (solo per gli occhi: per
        // chi legge con la sintesi vocale i nomi restano nei punti)
        const legenda = b.attrs.punti
          .filter((p) => p.etichetta.trim())
          .map((p) => `<li>${esc(p.etichetta)}</li>`)
          .join('');
        const fasi = b.attrs.fasi
          .filter((x) => x.titolo.trim() || x.testo.trim())
          .map(
            (x, k, tutte) =>
              `<li class="c-luogo-fase"><span class="c-luogo-n">${due(k + 1)} / ${due(tutte.length)}</span><h3>${esc(x.titolo)}</h3><p>${esc(x.testo)}</p></li>`
          )
          .join('');
        out.push(
          `<section class="c-fuori c-luogo" data-luogo style="--r: ${(f.width / f.height).toFixed(4)}" aria-label="${titolo}"><div class="c-luogo-palco"><div class="c-luogo-foto"><div class="c-luogo-tela">${tagImmagine(
            f,
            '100vw'
          )}<div class="c-luogo-griglia" aria-hidden="true"></div>${punti ? `<ul class="c-luogo-punti" aria-label="Punti sulla foto">${punti}</ul>` : ''}</div></div>${legenda ? `<ol class="c-luogo-legenda" aria-hidden="true">${legenda}</ol>` : ''}<div class="c-luogo-pp" aria-hidden="true"><div class="mirino"><i></i><i></i><i></i><i></i></div></div><h2 class="c-luogo-titolo">${titolo}</h2></div><ol class="c-luogo-fasi">${fasi}</ol></section>`
        );
        break;
      }
      case 'consegna': {
        // Un elenco vero, ogni voce con la sua foto se c'è. Con il movimento
        // (src/scripts/blocchi/consegna.ts) da 821px le foto passano in una
        // cornice ferma a destra; senza, restano accanto alla loro voce.
        const voci = b.attrs.voci
          .filter((v) => v.nome.trim())
          .map((v) => ({ v, f: v.media ? immagine(v.media, 'colonna', 1) : null }));
        if (!voci.length) break;
        const titolo = titoloDi(b.attrs.titolo, 'La consegna');
        out.push(
          `<section class="c-fuori c-consegna${voci.some((x) => x.f) ? ' con-foto' : ''}" data-consegna aria-label="${titolo}"><h2 class="c-con-titolo">${titolo}</h2><div class="c-con-campo"><ul class="c-con-voci">${voci
            .map(
              ({ v, f }) =>
                `<li class="c-con-voce">${f ? `<div class="c-con-foto">${tagImmagine(f, '(min-width: 821px) 50vw, 100vw')}</div>` : ''}<h3>${esc(v.nome)}</h3>${
                  v.formato.trim() ? `<p class="c-con-formato">${esc(v.formato)}</p>` : ''
                }${v.testo.trim() ? `<p class="c-con-testo">${esc(v.testo)}</p>` : ''}</li>`
            )
            .join('')}</ul></div></section>`
        );
        break;
      }
      case 'sequenza': {
        // Senza movimento: le foto in colonna, ognuna con il suo nome. Con il
        // movimento (src/scripts/blocchi/sequenza.ts) il palco si ferma e le
        // foto salgono dentro il mirino.
        const voci = b.attrs.voci
          .map((v) => ({ v, f: immagine(v.media, 'larga', 1) }))
          .filter((x): x is { v: (typeof b.attrs.voci)[number]; f: FotoNelTesto } => x.f !== null);
        if (!voci.length) break;
        const titolo = titoloDi(b.attrs.titolo, 'In sequenza');
        const n = voci.length;
        out.push(
          `<section class="c-fuori c-sequenza" data-sequenza aria-label="${titolo}"><div class="c-seq-palco"><h2 class="c-seq-titolo">${titolo}</h2><p class="c-seq-conto" aria-hidden="true"><span class="c-seq-ora">01</span> / ${due(
            n
          )}</p><ol class="c-seq-foto">${voci
            .map(
              ({ v, f }, k) =>
                `<li><figure>${tagImmagine(f, '(min-width: 821px) 42vw, 100vw')}<figcaption><span>${due(k + 1)}</span> ${esc(v.titolo)}</figcaption></figure></li>`
            )
            .join('')}</ol><ol class="c-seq-nomi" aria-hidden="true">${voci.map(({ v }) => `<li>${esc(v.titolo)}</li>`).join('')}</ol><div class="c-seq-mirino mirino" aria-hidden="true"><i></i><i></i><i></i><i></i></div></div></section>`
        );
        break;
      }
      case 'provini': {
        // Senza JavaScript un foglio di provini in griglia; con
        // (src/scripts/blocchi/provini.ts) la striscia con il mirino e il
        // visore. Quante foto ci sono non conta: si adatta la striscia.
        const foto = b.attrs.media
          .map((id) => ({ f: immagine(id, 'colonna', 1), grande: immagine(id, 'piena', 1) }))
          .filter((x): x is { f: FotoNelTesto; grande: FotoNelTesto } => x.f !== null && x.grande !== null);
        if (!foto.length) break;
        // una foto sola non è una galleria: esce come foto larga
        if (foto.length === 1) {
          out.push(`<figure class="c-foto c-larga"><div class="c-foto-dentro">${tagImmagine(foto[0]!.grande, '100vw')}</div></figure>`);
          break;
        }
        const titolo = titoloDi(b.attrs.titolo, 'Provini');
        const n = foto.length;
        out.push(
          `<section class="c-fuori l-provini" data-provini-lavoro aria-label="${titolo}"><div class="l-provini-capo griglia"><h2 class="etichetta">${titolo}</h2><p class="l-provini-conto" aria-hidden="true"><span data-provini-ora>01</span> / ${due(
            n
          )}</p></div><div class="l-provini-pista" data-provini-pista role="group" aria-label="Le foto, ${n}">${foto
            .map(
              ({ f, grande }, k) =>
                `<button type="button" class="l-provino" data-grande="${esc(grande.src)}" aria-label="Foto ${k + 1} di ${n}: ${esc(f.alt)}">${tagImmagine(f, '(min-width: 821px) 60vw, 64vw')}</button>`
            )
            .join('')}<div class="l-provini-mirino mirino" aria-hidden="true"><i></i><i></i><i></i><i></i></div></div></section>`
        );
        break;
      }
      case 'scheda': {
        const voci = b.attrs.voci.filter((v) => v.nome.trim() && v.valore.trim());
        if (!voci.length) break;
        const titolo = titoloDi(b.attrs.titolo, 'Scheda tecnica');
        out.push(
          `<section class="c-fuori l-scheda griglia" aria-label="${titolo}"><h2 class="etichetta">${titolo}</h2><dl>${voci
            .map((v) => `<div><dt>${esc(v.nome)}</dt><dd>${esc(v.valore)}</dd></div>`)
            .join('')}</dl></section>`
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
