/**
 * Le regole dei controlli: funzioni pure su una pagina già smontata (testi,
 * foto, link, meta). Chi smonta è ./raccolta.ts. Gruppi, soglie e ordine
 * vengono da `rules.ts` di redergo-hub; dove questo sito è diverso c'è scritto
 * perché. Un gruppo senza problemi esce con un "tutto a posto".
 */
import { GRUPPI, type Controllo, type Dove, type EsitoControlli, type Gruppo } from '../../controlli';
import { PAROLE_DA_EVITARE } from '../../../dati/regole-casa';
import type { StatoLink } from './link';
import { controlliStile, parole, type Pezzo } from './stile';

export interface PezzoPagina extends Pezzo {
  /** 2 o 3, solo per i titoletti */
  livello?: number;
  /** un testo breve (etichetta, nome): vale per le regole della casa, non per lo stile */
  breve?: boolean;
}

export interface FotoPagina {
  id: string;
  nome: string;
  alt: string | null;
  larghezza: number;
  altezza: number;
  ruolo: 'copertina' | 'larga' | 'provini' | 'testo';
  /** dove sta, detto a chi legge: "in copertina", "nella consegna" */
  posto: string;
  dove: Dove;
  /** in una sezione nascosta: non esce, ma il testo alternativo serve lo stesso */
  spenta?: boolean;
}

export interface LinkPagina {
  href: string;
  testo: string;
  dove: Dove;
  /** solo per le pagine del sito: che cosa c'è a quell'indirizzo */
  interno?: 'ok' | 'manca' | 'spento' | 'barra';
  stato?: StatoLink | undefined;
}

export interface PaginaDaControllare {
  /** le cose che il deposito rifiuterebbe, e gli avvisi del contenuto */
  pubblicare: Omit<Controllo, 'gruppo'>[];
  /** controlli già fatti sulle foto, solo nella scheda di una foto */
  immagini?: Omit<Controllo, 'gruppo'>[];
  pezzi: PezzoPagina[];
  foto: FotoPagina[];
  link: LinkPagina[];
  /** null per i contenuti senza una pagina loro (metodo, strumenti e clienti) */
  ricerca: {
    titolo: string;
    descrizione: string;
    descrizioneAutomatica: boolean;
    slug: string;
    parolaChiave: string | null;
    nome: string;
    campoNome: string | null;
  } | null;
  /** il primo testo grande della pagina, quello che le AI citano */
  attacco: { testo: string; dove: Dove } | null;
  haImmagineSocial: boolean | null;
}

const LARGHEZZA_TITOLO = 600;
const DESCRIZIONE = { min: 70, max: 155 };
/**
 * redergo-hub ha un campo apposta (40-60 parole). Qui l'attacco è il primo
 * paragrafo, che esce grande: sotto le 25 parole non dice abbastanza per
 * essere citato, sopra le 60 non lo cita nessuno e in pagina pesa.
 */
const ATTACCO = { min: 25, max: 60 };
const LARGHEZZA_FOTO = 1600;

/** Minuscole e senza accenti: "Città" e "citta" sono la stessa parola chiave. */
const nudo = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").toLowerCase();

// quanto è largo un titolo nei risultati di Google: Arial a 20 px, stima per carattere
const LARGHEZZE: Record<string, number> = {
  ' ': 5.6, '.': 5.6, ',': 5.6, ':': 5.6, ';': 5.6, '!': 5.6, "'": 3.8, '’': 4.4, '|': 5.2, '-': 6.7, i: 4.4, j: 4.4, l: 4.4, t: 5.6, f: 5.6, r: 6.7,
  I: 5.6, J: 10, m: 16.7, w: 14.4, M: 16.7, W: 18.9, '@': 20.3,
};
export const pixelTitolo = (t: string) =>
  Math.round([...t.normalize('NFC')].reduce((n, c) => n + (LARGHEZZE[c] ?? (/[A-Z]/.test(c) ? 13.3 : 11.1)), 0));

const ACCENTI: Record<string, string> = { e: 'è', perche: 'perché', poiche: 'poiché', piu: 'più', gia: 'già', puo: 'può', cio: 'ciò', cosi: 'così', citta: 'città', qualita: 'qualità', attivita: 'attività', meta: 'metà', sara: 'sarà', potra: 'potrà', dovra: 'dovrà', verra: 'verrà', pero: 'però', cioe: 'cioè', finche: 'finché', 'c\'e': 'c’è', 'com\'e': 'com’è', 'dov\'e': 'dov’è', proprieta: 'proprietà', possibilita: 'possibilità', velocita: 'velocità', universita: 'università', novita: 'novità', si: 'sì' };
const APOSTROFO = new RegExp(`(?<![\\p{L}\\p{N}])(${Object.keys(ACCENTI).map((k) => k.replace("'", "['’]")).join('|')})['’](?=[\\s.,;:!?)»"”]|$)`, 'giu');

export function controlla(p: PaginaDaControllare): EsitoControlli {
  const out: Controllo[] = [];
  const add = (gruppo: Gruppo, id: string, livello: 'errore' | 'avviso', messaggio: string, dettaglio?: string, dove: Dove = {}, blocca = false) =>
    out.push({ id: `${gruppo}.${id}`, gruppo, livello, messaggio, dettaglio, dove, ...(blocca ? { blocca } : {}) });
  const guardati = new Set<Gruppo>(['immagini', 'casa']);
  // una foto non si pubblica da sola
  if (!p.immagini) guardati.add('pubblicare');
  const daLeggere = p.pezzi.filter((x) => !x.breve);
  if (daLeggere.length) guardati.add('stile');

  for (const c of p.pubblicare) out.push({ ...c, id: `pubblicare.${c.id}`, gruppo: 'pubblicare' });
  for (const c of p.immagini ?? []) out.push({ ...c, id: `immagini.${c.id}`, gruppo: 'immagini' });

  // ── Link ──
  if (p.link.length) guardati.add('link');
  let inAttesa = false;
  for (const l of p.link) {
    const chi = `"${l.testo.trim().slice(0, 60) || l.href}"`;
    if (l.interno === 'manca') add('link', 'interno', 'errore', `Il link ${chi} porta a una pagina che non esiste`, l.href, l.dove);
    else if (l.interno === 'spento') add('link', 'spento', 'errore', `Il link ${chi} porta a un lavoro che non è sul sito`, `${l.href}: finché non è pubblicato chi clicca trova una pagina vuota.`, l.dove);
    else if (l.interno === 'barra') add('link', 'barra', 'avviso', `Al link ${chi} manca la barra finale`, `Scrivi ${l.href.replace(/([^/])(?=[?#]|$)/, '$1/')}: senza, il browser fa un salto in più.`, l.dove);
    else if (!l.interno && /^https?:/i.test(l.href)) {
      if (!l.stato) inAttesa = true;
      else if (l.stato.stato === 404 || l.stato.stato === 410 || l.stato.errore === 'vietato')
        add('link', 'rotto', 'errore', `Il link ${chi} è rotto`, `${l.href}: ${l.stato.errore === 'vietato' ? 'non è un indirizzo pubblico' : `risponde ${String(l.stato.stato)}, pagina non trovata`}.`, l.dove);
      else if (l.stato.errore || (l.stato.stato ?? 0) >= 500)
        add('link', 'muto', 'avviso', `Il link ${chi} non risponde`, `${l.href}: ${l.stato.errore ? 'il sito non ha risposto' : `errore ${String(l.stato.stato)}`}. Può essere un momento: si riprova da solo.`, l.dove);
    }
  }

  // ── Immagini ──
  const viste = new Set<string>();
  for (const f of p.foto) {
    if (viste.has(f.id)) continue;
    viste.add(f.id);
    if (!f.alt?.trim())
      add('immagini', 'alt', 'errore', `Manca il testo alternativo alla foto ${f.posto}`, `${f.nome}. Lo leggono i lettori di schermo e i motori di ricerca: senza, non si pubblica.`, { href: `/admin/foto/${f.id}/` }, true);
  }
  for (const f of p.foto) {
    if (f.ruolo !== 'copertina' && f.ruolo !== 'larga') continue;
    if (f.spenta || f.larghezza >= LARGHEZZA_FOTO) continue;
    add('immagini', 'misura', f.ruolo === 'copertina' ? 'errore' : 'avviso', `La foto ${f.posto} è larga ${String(f.larghezza)} px`, `Esce a tutto schermo: ne servono almeno ${String(LARGHEZZA_FOTO)}, o su un monitor si vede sgranata.`, f.dove);
  }
  const provini = p.foto.filter((f) => f.ruolo === 'provini' && !f.spenta);
  const altrove = new Map(p.foto.filter((f) => f.ruolo !== 'provini' && !f.spenta).map((f) => [f.id, f.posto]));
  const ripetute = provini.filter((f) => altrove.has(f.id));
  if (ripetute.length)
    add('immagini', 'ripetute', 'avviso', `Nei provini ${ripetute.length === 1 ? 'c’è una foto già vista' : `ci sono ${String(ripetute.length)} foto già viste`} nella pagina`, `${ripetute.length === 1 ? 'È già' : 'Sono già'} ${[...new Set(ripetute.map((f) => altrove.get(f.id)!))].join(', ')}. I provini valgono di più con foto che non si sono ancora viste.`, ripetute[0]!.dove);

  // ── Motori di ricerca ──
  const r = p.ricerca;
  if (r) {
    guardati.add('ricerca');
    const px = pixelTitolo(r.titolo);
    if (px > LARGHEZZA_TITOLO) add('ricerca', 'titolo', 'avviso', `Il titolo per i motori è largo circa ${String(px)} px`, `Google taglia intorno a ${String(LARGHEZZA_TITOLO)}: "${r.titolo}".`, { campo: 'seoTitolo' });
    const n = r.descrizione.length;
    if (n > DESCRIZIONE.max) add('ricerca', 'descrizione', 'avviso', `La descrizione per i motori è di ${String(n)} caratteri`, `Google taglia intorno a ${String(DESCRIZIONE.max)}: la fine della frase si perde.`, { campo: 'seoDescrizione' });
    else if (n < DESCRIZIONE.min) add('ricerca', 'descrizione', 'avviso', `La descrizione per i motori è di ${String(n)} caratteri`, `Sotto i ${String(DESCRIZIONE.min)} Google spesso ne scrive una sua.`, { campo: 'seoDescrizione' });
    if (r.descrizioneAutomatica) add('ricerca', 'automatica', 'avviso', 'La descrizione per i motori è quella automatica', 'A parte nome e luogo è uguale per tutti i lavori. Una frase scritta per questo porta più clic.', { campo: 'seoDescrizione' });
    const chiave = r.parolaChiave && nudo(r.parolaChiave).trim();
    if (chiave) {
      const titoletti = p.pezzi.filter((x) => x.genere === 'h');
      const posti: [string, string, boolean, Dove][] = [
        ['titolo', 'nel titolo', nudo(`${r.nome} ${r.titolo}`).includes(chiave), r.campoNome ? { campo: r.campoNome } : { campo: 'seoTitolo' }],
        ['attacco', 'nel primo paragrafo', nudo(p.attacco?.testo ?? '').includes(chiave), p.attacco?.dove ?? {}],
        ['titoletto', 'in un titoletto', titoletti.some((h) => nudo(h.testo).includes(chiave)), titoletti[0]?.dove ?? {}],
        ['indirizzo', 'nell’indirizzo', nudo(r.slug).includes(chiave.replace(/\s+/g, '-')), {}],
      ];
      for (const [id, dove, trovata, punta] of posti) if (!trovata) add('ricerca', `chiave-${id}`, 'avviso', `La parola chiave non è ${dove}`, `"${r.parolaChiave!}"`, punta);
    }
    let prima = 1;
    for (const h of p.pezzi) {
      if (!h.livello) continue;
      if (h.livello > prima + 1) add('ricerca', 'titoletti', 'avviso', 'Un titoletto piccolo viene prima di uno grande', `"${h.testo.slice(0, 80)}". In ordine, la pagina si segue meglio e i motori ne capiscono la struttura.`, h.dove);
      prima = h.livello;
    }
  }

  // ── Risposte delle AI ──
  if (p.attacco) {
    guardati.add('ai');
    const n = parole(p.attacco.testo).length;
    if (!n) add('ai', 'attacco', 'avviso', 'La pagina non ha un paragrafo d’apertura', 'È il testo che le AI citano quando qualcuno chiede di questo.', p.attacco.dove);
    else if (n < ATTACCO.min || n > ATTACCO.max)
      add('ai', 'attacco', 'avviso', `L’apertura è di ${String(n)} parole`, `Le risposte delle AI citano passaggi interi e brevi, tra ${String(ATTACCO.min)} e ${String(ATTACCO.max)} parole: che cosa, dove e per chi, subito.`, p.attacco.dove);
  }

  // ── Stile ──
  out.push(...controlliStile(daLeggere));

  // ── Social ──
  if (p.haImmagineSocial !== null) {
    guardati.add('social');
    if (!p.haImmagineSocial) add('social', 'immagine', 'avviso', 'Condivisa sui social, la pagina non avrà la sua foto', 'Esce quella generica del sito: scegli una foto.', { campo: r?.campoNome === 'titolo' ? 'copertina' : 'foto' });
  }

  // ── Regole della casa ──
  const tutti = [
    ...p.pezzi,
    ...(r ? [{ testo: r.titolo, dove: { campo: 'seoTitolo' } }, { testo: r.descrizione, dove: { campo: 'seoDescrizione' } }] : []),
  ];
  const lungo = tutti.find((x) => x.testo.includes('\u2014'));
  if (lungo) add('casa', 'trattino', 'errore', 'C’è un trattino lungo', `"${intorno(lungo.testo, lungo.testo.indexOf('\u2014'))}". Sul sito non si usa: meglio una virgola, i due punti o due frasi.`, lungo.dove);
  for (const x of tutti) {
    const m = [...x.testo.matchAll(APOSTROFO)][0];
    if (!m) continue;
    const giusta = ACCENTI[m[1]!.toLowerCase().replace('’', "'")]!;
    add('casa', 'accento', 'errore', `"${m[0]}" si scrive con l’accento: "${giusta}"`, `"${intorno(x.testo, m.index)}"`, x.dove);
    break;
  }
  const trovate = new Map<string, Dove>();
  for (const x of tutti) for (const w of PAROLE_DA_EVITARE) if (!trovate.has(w) && nudo(x.testo).includes(nudo(w))) trovate.set(w, x.dove);
  for (const [w, dove] of [...trovate].slice(0, 4)) add('casa', 'parola', 'avviso', `"${w}" è tra le parole da evitare`, 'La usano tutti e non dice niente di questo lavoro: meglio un fatto, una misura o un nome.', dove);

  const pesi = { errore: 0, avviso: 1, ok: 2 } as const;
  const risultati = GRUPPI.filter((g) => guardati.has(g)).flatMap((g): Controllo[] => {
    const suoi = out.filter((c) => c.gruppo === g).sort((a, b) => pesi[a.livello] - pesi[b.livello]);
    if (suoi.length) return suoi;
    return [{ id: `${g}.ok`, gruppo: g, livello: 'ok', messaggio: g === 'link' && inAttesa ? 'Sto provando i link…' : 'Tutto a posto', dove: {} }];
  });
  return {
    risultati,
    errori: out.filter((c) => c.livello === 'errore').length,
    avvisi: out.filter((c) => c.livello === 'avviso').length,
    inAttesa,
  };
}

function intorno(testo: string, i: number): string {
  const da = Math.max(0, i - 40);
  return `${da > 0 ? '…' : ''}${testo.slice(da, i + 40).trim()}${i + 40 < testo.length ? '…' : ''}`;
}
