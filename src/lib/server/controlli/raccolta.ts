/**
 * Smonta un contenuto della dashboard per i controlli (./regole.ts): i testi
 * con il posto dove si correggono, le foto con le loro misure, i link, e il
 * titolo e la descrizione che escono davvero. Legge il modulo così com'è,
 * anche non salvato, come l'anteprima dal vivo.
 */
import { inArray } from 'drizzle-orm';
import type { z } from 'zod';
import type { Controllo, Dove, EsitoControlli } from '../../controlli';
import { SERVIZI, SETTORI } from '../../../dati/catalogo';
import { mediaDi, mediaUsati, nascosto, vuoto, type Blocco, type Documento } from '../../corpo/documento';
import { metaLavoro, metaServizio, metaSettore, type Meta } from '../../meta';
import { percorso } from '../../percorsi';
import { titoloCompleto } from '../../seo';
import { db, schema } from '../db/client';
import { VOCI, regoleDi, voce, type DatiMetodo, schemaPersona, type DatiPersona, type DatiServizio, type DatiSettore, type DatiStudio, type Voce } from '../contenuti/dati';
import { fotoDi } from '../contenuti/dati';
import { leggiModuloPersona, leggiModuloVoce } from '../contenuti/modulo';
import { conBlocchi, schemaDati, type DatiLavoro } from '../lavori/dati';
import { ErroreLavori, type RigaLavoro } from '../lavori/deposito';
import { leggiModuloLavoro } from '../lavori/modulo';
import { leggiModuloFoto } from '../media/modulo';
import type { DatiFoto } from '../media/deposito';
import { usiDelleFoto, type Uso } from '../media/usi';
import { provaLink, statoLink } from './link';
import { controlla, type FotoPagina, type LinkPagina, type PaginaDaControllare, type PezzoPagina } from './regole';

type Media = { id: string; nome: string; alt: string | null; larghezza: number; altezza: number };
interface Contesto {
  media: Map<string, Media>;
  /** gli indirizzi dei lavori: true se sono sul sito */
  lavori: Map<string, boolean>;
}

async function contesto(ids: string[]): Promise<Contesto> {
  const unici = [...new Set(ids)];
  const [media, lavori] = await Promise.all([
    unici.length
      ? db()
          .select({
            id: schema.media.id, nome: schema.media.nomeOriginale, alt: schema.media.testoAlternativo,
            larghezza: schema.media.larghezza, altezza: schema.media.altezza,
          })
          .from(schema.media)
          .where(inArray(schema.media.id, unici))
      : [],
    db().select({ slug: schema.lavori.slug, stato: schema.lavori.stato }).from(schema.lavori),
  ]);
  return { media: new Map(media.map((m) => [m.id, m])), lavori: new Map(lavori.map((l) => [l.slug, l.stato === 'pubblicato'])) };
}

// ── Link ─────────────────────────────────────────────────────────────────

const PAGINE = new Set<string>([
  percorso.home, percorso.lavori, percorso.servizi, percorso.settori, percorso.studio, percorso.contatti, percorso.privacy, percorso.cookie,
  ...SERVIZI.map((s) => percorso.servizio(s.slug)),
  ...SETTORI.map((s) => percorso.settore(s.slug)),
]);

function interno(href: string, c: Contesto): LinkPagina['interno'] {
  const via = href.split(/[?#]/)[0]!;
  if (via.startsWith('/file/')) return 'ok';
  const pieno = via.endsWith('/') ? via : `${via}/`;
  const slug = /^\/lavori\/([^/]+)\/$/.exec(pieno)?.[1];
  const pubblico = slug ? c.lavori.get(slug) : PAGINE.has(pieno) || undefined;
  if (pubblico === undefined) return 'manca';
  if (!pubblico) return 'spento';
  return via.endsWith('/') ? 'ok' : 'barra';
}

// ── Il documento dell'editor ─────────────────────────────────────────────

type InLinea = NonNullable<Extract<Blocco, { type: 'paragraph' }>['content']>;
const riga = (c: InLinea | undefined) => (c ?? []).map((n) => (n.type === 'text' ? n.text : ' ')).join('');

const POSTI: Partial<Record<Blocco['type'], string>> = {
  foto: 'nel testo', luogo: 'del luogo', consegna: 'nella consegna', sequenza: 'nella sequenza', provini: 'nei provini',
};

function smonta(d: Documento | null, c: Contesto) {
  const pezzi: PezzoPagina[] = [];
  const foto: FotoPagina[] = [];
  const link: LinkPagina[] = [];
  let attacco: { testo: string; dove: Dove } | null = null;
  d?.content.forEach((b, blocco) => {
    const dove = { blocco };
    const spenta = nascosto(b);
    for (const id of mediaDi(b)) {
      const m = c.media.get(id);
      if (!m) continue;
      const larga = b.type === 'luogo' || (b.type === 'foto' && b.attrs.misura === 'piena');
      foto.push({
        ...m, dove, spenta,
        ruolo: b.type === 'provini' ? 'provini' : larga ? 'larga' : 'testo',
        posto: spenta ? 'in una sezione nascosta' : (POSTI[b.type] ?? 'nella pagina'),
      });
    }
    // una sezione nascosta non esce: delle sue foto conta solo il testo alternativo
    if (spenta) return;
    const p = (testo: string | null | undefined, genere: PezzoPagina['genere'], extra: Partial<PezzoPagina> = {}) => {
      if (testo?.trim()) pezzi.push({ testo: testo.trim(), genere, dove, ...extra });
    };
    const lega = (contenuto: InLinea | undefined) => {
      for (const n of contenuto ?? []) {
        if (n.type !== 'text') continue;
        for (const m of n.marks ?? []) {
          if (m.type !== 'link') continue;
          const href = m.attrs.href;
          link.push(href.startsWith('/') ? { href, testo: n.text, dove, interno: interno(href, c)! } : { href, testo: n.text, dove, stato: statoLink(href) });
        }
      }
    };
    // i blocchi animati hanno sempre un titolo di secondo livello, anche quello di riserva
    const titolo = (t: string | null | undefined, riserva: string) => pezzi.push({ testo: t?.trim() || riserva, genere: 'h', livello: 2, dove, breve: true });
    switch (b.type) {
      case 'paragraph': {
        const t = riga(b.content);
        p(t, 'p');
        lega(b.content);
        if (t.trim()) attacco ??= { testo: t.trim(), dove };
        break;
      }
      case 'heading':
        p(riga(b.content), 'h', { livello: b.attrs.level });
        lega(b.content);
        break;
      case 'bulletList':
      case 'orderedList':
        for (const v of b.content) for (const x of v.content) {
          p(riga(x.content), 'li');
          lega(x.content);
        }
        break;
      case 'blockquote':
        for (const x of b.content) {
          p(riga(x.content), 'q');
          lega(x.content);
        }
        p(b.attrs?.fonte, 'q', { breve: true });
        break;
      case 'foto':
        p(b.attrs.didascalia, 'li');
        break;
      case 'dati':
        for (const v of b.attrs.voci) p(`${v.cifra} ${v.etichetta}`, 'li', { breve: true });
        break;
      case 'luogo':
        titolo(b.attrs.titolo, 'Il luogo');
        for (const f of b.attrs.fasi) {
          p(f.titolo, 'h', { breve: true });
          p(f.testo, 'p');
        }
        for (const x of b.attrs.punti) p(x.etichetta, 'li', { breve: true });
        break;
      case 'consegna':
        titolo(b.attrs.titolo, 'La consegna');
        for (const v of b.attrs.voci) {
          p(`${v.nome} ${v.formato}`, 'li', { breve: true });
          p(v.testo, 'li');
        }
        break;
      case 'sequenza':
        titolo(b.attrs.titolo, 'La sequenza');
        for (const v of b.attrs.voci) p(v.titolo, 'li', { breve: true });
        break;
      case 'provini':
        titolo(b.attrs.titolo, 'Provini');
        break;
      case 'scheda':
        titolo(b.attrs.titolo, 'Scheda tecnica');
        for (const v of b.attrs.voci) p(`${v.nome} ${v.valore}`, 'li', { breve: true });
        break;
    }
  });
  return { pezzi, foto, link, attacco: attacco as { testo: string; dove: Dove } | null };
}

// ── Lavori ───────────────────────────────────────────────────────────────

const foglia = (m: Media | undefined, extra: Omit<FotoPagina, keyof Media>): FotoPagina[] => (m ? [{ ...m, ...extra }] : []);
const ricercaDi = (m: Meta, extra: Omit<NonNullable<PaginaDaControllare['ricerca']>, 'titolo' | 'descrizione'>) => ({
  titolo: titoloCompleto(m.titolo), descrizione: m.descrizione, ...extra,
});

function paginaLavoro(d: DatiLavoro, slug: string, c: Contesto): PaginaDaControllare {
  const s = SERVIZI.find((x) => x.slug === d.servizio) ?? SERVIZI[0]!;
  const corpo = smonta(d.corpo, c);
  const pubblicare: PaginaDaControllare['pubblicare'] = [];
  if (!d.luogo) pubblicare.push({ id: 'luogo', livello: 'errore', blocca: true, messaggio: 'Manca il luogo', dettaglio: 'Esce accanto al titolo, nelle didascalie e nei motori di ricerca.', dove: { campo: 'luogo' } });
  if (!d.copertina) pubblicare.push({ id: 'copertina', livello: 'errore', blocca: true, messaggio: 'Manca la copertina', dettaglio: 'Senza, il lavoro non ha una foto né in home né nell’indice.', dove: { campo: 'copertina' } });
  if (vuoto(d.corpo)) pubblicare.push({ id: 'testo', livello: 'avviso', messaggio: 'La pagina è ancora vuota', dettaglio: 'Uscirebbero solo titolo, dati e copertina.', dove: { blocco: 0 } });
  if (d.cliente && !d.clienteCitabile) pubblicare.push({ id: 'cliente', livello: 'avviso', messaggio: 'Il nome del cliente non esce sul sito', dettaglio: 'Manca il permesso scritto di citarlo: il nome resta qui.', dove: { campo: 'clienteCitabile' } });
  return {
    pubblicare,
    pezzi: [{ testo: d.titolo, genere: 'h', dove: { campo: 'titolo' }, breve: true }, ...corpo.pezzi],
    foto: [...foglia(d.copertina ? c.media.get(d.copertina) : undefined, { ruolo: 'copertina', posto: 'in copertina', dove: { campo: 'copertina' } }), ...corpo.foto],
    link: corpo.link,
    ricerca: ricercaDi(metaLavoro(d, s), {
      descrizioneAutomatica: !d.seoDescrizione, slug, parolaChiave: d.parolaChiave ?? null, nome: d.titolo, campoNome: 'titolo',
    }),
    attacco: corpo.attacco ?? { testo: '', dove: { blocco: 0 } },
    haImmagineSocial: Boolean(d.copertina),
  };
}

const mediaDelLavoro = (d: DatiLavoro) => [...(d.copertina ? [d.copertina] : []), ...mediaUsati(d.corpo)];

/** I controlli di più lavori insieme, per la colonna dell'elenco: solo quello che è già noto, senza provare link. */
export async function esaminaLavori(righe: RigaLavoro[]): Promise<Map<string, EsitoControlli>> {
  const c = await contesto(righe.flatMap((r) => mediaDelLavoro(r.bozza)));
  return new Map(righe.map((r) => [r.id, controlla(paginaLavoro(r.bozza, r.slug, c))]));
}

// ── Servizi, settori, metodo, studio ─────────────────────────────────────

function paginaVoce(v: Voce, dati: Record<string, unknown>, c: Contesto): PaginaDaControllare {
  const pezzi: PezzoPagina[] = [];
  const p = (testo: string, genere: PezzoPagina['genere'], campo: string, indice?: number, breve = false) => {
    if (testo.trim()) pezzi.push({ testo, genere, dove: { campo, ...(indice === undefined ? {} : { indice }) }, breve });
  };
  const base: PaginaDaControllare = { pubblicare: [], pezzi, foto: [], link: [], ricerca: null, attacco: null, haImmagineSocial: null };
  const conFoto = (id: string | null, campo: string, ruolo: FotoPagina['ruolo'], posto: string) => foglia(id ? c.media.get(id) : undefined, { ruolo, posto, dove: { campo } });
  if (v.tipo === 'servizio') {
    const d = dati as DatiServizio;
    p(d.apertura, 'p', 'apertura');
    p(d.descrizione, 'p', 'descrizione');
    d.consegne.forEach((x, k) => {
      p(x.titolo, 'li', 'consegne_titolo', k, true);
      p(x.nota, 'li', 'consegne_nota', k);
    });
    d.fasi.forEach((x, k) => p(x, 'p', `fase_${String(k + 1)}`));
    d.domande.forEach((x, k) => {
      p(x.d, 'h', 'domande_d', k);
      p(x.r, 'p', 'domande_r', k);
    });
    return {
      ...base,
      foto: conFoto(d.foto, 'foto', 'copertina', 'in testa alla pagina'),
      ricerca: ricercaDi(metaServizio(d, { ...v.servizio, descrizione: d.descrizione }), { descrizioneAutomatica: false, slug: v.slug, parolaChiave: d.parolaChiave ?? null, nome: v.titolo, campoNome: null }),
      attacco: { testo: d.apertura, dove: { campo: 'apertura' } },
      haImmagineSocial: true,
    };
  }
  if (v.tipo === 'settore') {
    const d = dati as DatiSettore;
    p(d.problema, 'p', 'problema');
    d.servizi.forEach((x, k) => p(x.perche, 'li', 'servizi_perche', k));
    return {
      ...base,
      foto: conFoto(d.foto, 'foto', 'copertina', 'in testa alla pagina'),
      ricerca: ricercaDi(metaSettore(d, v.settore), { descrizioneAutomatica: false, slug: v.slug, parolaChiave: d.parolaChiave ?? null, nome: v.titolo, campoNome: null }),
      attacco: { testo: d.problema, dove: { campo: 'problema' } },
      haImmagineSocial: true,
    };
  }
  if (v.tipo === 'metodo') {
    const d = dati as DatiMetodo;
    d.fasi.forEach((f, k) => {
      const n = `fase_${String(k + 1)}`;
      p(f.titolo, 'h', `${n}_titolo`, undefined, true);
      p(f.testo, 'p', `${n}_testo`);
      p(f.dato, 'li', `${n}_dato`, undefined, true);
      base.foto.push(...conFoto(f.foto, `${n}_foto`, 'testo', `della fase ${String(k + 1)}`));
    });
    d.consegne.forEach((x, k) => {
      p(x.per, 'h', `consegne_${String(k + 1)}_per`, undefined, true);
      for (const t of x.voci) p(t, 'li', `consegne_${String(k + 1)}_voci`, undefined, true);
    });
    return base;
  }
  const d = dati as DatiStudio;
  d.strumenti.forEach((x, k) => {
    p(x.titolo, 'li', 'strumenti_titolo', k, true);
    p(x.testo, 'li', 'strumenti_testo', k);
  });
  return base;
}

/** I controlli di tutte le voci insieme, per la colonna dell'elenco dei testi. `bozze`: quelle salvate, per chiave. */
export async function esaminaVoci(bozze: Map<string, Record<string, unknown>>): Promise<Map<string, EsitoControlli>> {
  const dati = VOCI.map((v) => [v, bozze.get(v.chiave) ?? regoleDi(v).partenza()] as const);
  const c = await contesto(dati.flatMap(([v, d]) => fotoDi(v, d)));
  return new Map(
    dati.map(([v, d]) => {
      const r = regoleDi(v).schema.safeParse(d);
      return [v.chiave, r.success ? controlla(paginaVoce(v, r.data, c)) : daSchema(r.error, v)];
    })
  );
}

// ── Squadra ──────────────────────────────────────────────────────────────

/** Nel mirino di Studio il ritratto è largo un quarto dello schermo: il doppio per gli schermi densi. */
const LARGHEZZA_RITRATTO = 800;

function paginaPersona(d: DatiPersona, c: Contesto): PaginaDaControllare {
  const pubblicare: PaginaDaControllare['pubblicare'] = [];
  const foto = foglia(d.foto ? c.media.get(d.foto) : undefined, { ruolo: 'testo', posto: 'del ritratto', dove: { campo: 'foto' } });
  if (!d.foto) pubblicare.push({ id: 'ritratto', livello: 'avviso', messaggio: 'Manca il ritratto', dettaglio: 'Al suo posto escono le iniziali.', dove: { campo: 'foto' } });
  else if (foto[0] && foto[0].larghezza < LARGHEZZA_RITRATTO) pubblicare.push({ id: 'ritratto', livello: 'avviso', messaggio: `Il ritratto è largo ${String(foto[0].larghezza)} px`, dettaglio: `Ne servono almeno ${String(LARGHEZZA_RITRATTO)}, o su un monitor si vede sgranato.`, dove: { campo: 'foto' } });
  if (!d.riga) pubblicare.push({ id: 'riga', livello: 'avviso', messaggio: 'Manca la riga di presentazione', dettaglio: 'Sotto il nome non si apre niente: basta dire di che cosa si occupa.', dove: { campo: 'riga' } });
  const pezzi: PezzoPagina[] = [{ testo: d.ruolo, genere: 'li', dove: { campo: 'ruolo' }, breve: true }];
  if (d.riga) pezzi.push({ testo: d.riga, genere: 'p', dove: { campo: 'riga' } });
  return { pubblicare, pezzi, foto, link: [], ricerca: null, attacco: null, haImmagineSocial: null };
}

/** I controlli di tutta la squadra insieme, per l'elenco. */
export async function esaminaPersone(righe: { id: string; dati: DatiPersona }[]): Promise<Map<string, EsitoControlli>> {
  const c = await contesto(righe.flatMap((r) => (r.dati.foto ? [r.dati.foto] : [])));
  return new Map(righe.map((r) => [r.id, controlla(paginaPersona(r.dati, c))]));
}

// ── Foto ─────────────────────────────────────────────────────────────────

/** Oltre, un lettore di schermo ci mette più di dieci secondi a leggerlo. */
const ALT_LUNGO = 160;
const NOME_DI_FILE = /\.(jpe?g|png|webp|avif|heic|tiff?)$|^(img|dsc|dscn|dji|pxl|foto|image|photo)?[ _-]*\d[\d _-]*$/i;

function paginaFoto(d: DatiFoto, larghezza: number, usi: Uso[], altri: Set<string>): PaginaDaControllare {
  const immagini: NonNullable<PaginaDaControllare['immagini']> = [];
  const alt = d.testoAlternativo?.trim() ?? '';
  const dice = (id: string, livello: 'errore' | 'avviso', messaggio: string, dettaglio: string) => immagini.push({ id, livello, messaggio, dettaglio, dove: { campo: 'alt' } });
  if (!alt) dice('alt', 'errore', 'Manca il testo alternativo', 'Lo leggono i lettori di schermo e i motori di ricerca. Una pagina con questa foto non si pubblica finché manca.');
  else if (NOME_DI_FILE.test(alt)) dice('nome', 'errore', 'Il testo alternativo è il nome del file', 'Scrivi che cosa si vede, come lo diresti al telefono.');
  else {
    if (alt.split(/\s+/).length < 4) dice('corto', 'avviso', 'Il testo alternativo è molto corto', 'Bastano poche parole in più: che cosa si vede, da dove, con che luce.');
    if (alt.length > ALT_LUNGO) dice('lungo', 'avviso', `Il testo alternativo è di ${String(alt.length)} caratteri`, `Sopra i ${String(ALT_LUNGO)} si ascolta a fatica: tieni quello che conta e lascia il resto alla pagina.`);
    if (/^((una|la|un.) ?)?(foto|fotografia|immagine|scatto)\b/i.test(alt)) dice('foto-di', 'avviso', 'Non serve dire che è una foto', 'Chi ascolta lo sa già: comincia da quello che si vede.');
    if (altri.has(alt.toLowerCase())) dice('doppio', 'avviso', 'Un’altra foto ha lo stesso testo alternativo', 'Se si assomigliano, scrivi che cosa cambia tra le due.');
  }
  const stretta = usi.filter((u) => u.serve > larghezza).sort((a, b) => b.serve - a.serve)[0];
  if (stretta) immagini.push({ id: 'misura', livello: 'avviso', messaggio: `La foto è larga ${String(larghezza)} px`, dettaglio: `In "${stretta.titolo}" ne servono almeno ${String(stretta.serve)}, o su un monitor si vede sgranata: caricane una più grande.`, dove: {} });
  // il testo alternativo è una riga sola: valgono le regole della casa, non quelle di stile
  return { pubblicare: [], immagini, pezzi: alt ? [{ testo: alt, genere: 'li', dove: { campo: 'alt' }, breve: true }] : [], foto: [], link: [], ricerca: null, attacco: null, haImmagineSocial: null };
}

type RigaFoto = DatiFoto & { id: string; larghezza: number };
/** I testi alternativi usati più di una volta: per ogni foto contano quelli delle altre. */
const altriTesti = (righe: RigaFoto[], id: string) => new Set(righe.flatMap((r) => (r.id !== id && r.testoAlternativo ? [r.testoAlternativo.trim().toLowerCase()] : [])));

/** I controlli di tutta la libreria insieme, per l'elenco. */
export function esaminaFoto(righe: RigaFoto[], usi: Map<string, Uso[]>): Map<string, EsitoControlli> {
  return new Map(righe.map((r) => [r.id, controlla(paginaFoto(r, r.larghezza, usi.get(r.id) ?? [], altriTesti(righe, r.id)))]));
}

/** Il campo del modulo a cui si riferisce un errore dello schema. */
function campoDi(v: Voce | null, via: PropertyKey[]): Dove {
  const [a, b, c] = via.map(String);
  if (!a) return {};
  if (!v) return a === 'corpo' ? { blocco: Number(via[2]) || 0 } : { campo: a };
  if (v.tipo === 'metodo') return a === 'fasi' ? { campo: `fase_${String(Number(b) + 1)}_${c ?? 'testo'}` } : { campo: `consegne_${String(Number(b) + 1)}_${c ?? 'voci'}` };
  if (a === 'fasi') return { campo: `fase_${String(Number(b) + 1)}` };
  if (b !== undefined && c !== undefined) return { campo: `${a}_${c}`, indice: Number(b) };
  return { campo: a };
}

const soloErrori = (lista: { messaggio: string; dove: Dove }[]): EsitoControlli => ({
  risultati: lista.map((e, k): Controllo => ({
    id: `pubblicare.dati-${String(k)}`, gruppo: 'pubblicare', livello: 'errore', blocca: true, messaggio: e.messaggio,
    dettaglio: 'Finché non è a posto non si salva, e gli altri controlli aspettano.', dove: e.dove,
  })),
  errori: lista.length,
  avvisi: 0,
  inAttesa: false,
});
const daSchema = (e: z.ZodError, v: Voce | null) => soloErrori(e.issues.slice(0, 6).map((i) => ({ messaggio: i.message, dove: campoDi(v, i.path) })));

/** I controlli di un modulo della dashboard. `chiave` è quella dell'anteprima dal vivo: `lavoro:<id>`, `servizio:<slug>`, `metodo`... */
export async function esaminaModulo(chiave: string, modulo: FormData): Promise<EsitoControlli | null> {
  let pagina: PaginaDaControllare;
  if (chiave.startsWith('lavoro:')) {
    let letto: ReturnType<typeof leggiModuloLavoro>;
    try {
      letto = leggiModuloLavoro(modulo);
    } catch (e) {
      if (e instanceof ErroreLavori) return soloErrori([{ messaggio: e.message, dove: {} }]);
      throw e;
    }
    const d = schemaDati.safeParse(letto.dati);
    if (!d.success) return daSchema(d.error, null);
    const dati = conBlocchi(d.data as DatiLavoro);
    pagina = paginaLavoro(dati, letto.slug, await contesto(mediaDelLavoro(dati)));
  } else if (chiave.startsWith('persona:')) {
    const d = schemaPersona.safeParse(leggiModuloPersona(modulo));
    if (!d.success) return daSchema(d.error, null);
    pagina = paginaPersona(d.data, await contesto(d.data.foto ? [d.data.foto] : []));
  } else if (chiave.startsWith('foto:')) {
    const id = chiave.slice(5);
    const [righe, usi] = await Promise.all([
      db().select({ id: schema.media.id, testoAlternativo: schema.media.testoAlternativo, larghezza: schema.media.larghezza, fuocoX: schema.media.fuocoX, fuocoY: schema.media.fuocoY }).from(schema.media),
      usiDelleFoto([id]),
    ]);
    const m = righe.find((r) => r.id === id);
    if (!m) return null;
    pagina = paginaFoto(leggiModuloFoto(modulo), m.larghezza, usi.get(id) ?? [], altriTesti(righe, id));
  } else {
    const v = voce(chiave);
    if (!v) return null;
    const d = regoleDi(v).schema.safeParse(leggiModuloVoce(v, modulo));
    if (!d.success) return daSchema(d.error, v);
    pagina = paginaVoce(v, d.data, await contesto(fotoDi(v, d.data)));
  }
  provaLink(pagina.link.filter((l) => !l.interno && /^https?:/i.test(l.href) && !l.stato).map((l) => l.href));
  return controlla(pagina);
}
