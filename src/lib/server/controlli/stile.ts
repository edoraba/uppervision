/**
 * Lo stile di scrittura: le formule che fanno sembrare un testo scritto in
 * automatico, contate ogni 1000 parole e confrontate con quante ne usano le
 * persone. Portato dal gruppo `style` di redergo-hub
 * (`modules/content/checks/ai-style.ts`), solo la parte italiana: pesi, soglie
 * e taratura sono quelli misurati là su articoli scritti a mano e testi
 * generati.
 *
 * Non è un rilevatore e non dice chi ha scritto un testo: indica le frasi da
 * rileggere. Sotto le 300 parole l'indice non è affidabile, e restano solo i
 * segni frase per frase.
 */
import type { Controllo, Dove } from '../../controlli';

/** Un pezzo di testo: paragrafo, voce di elenco, titolo, citazione (le citazioni non si giudicano). */
export interface Pezzo {
  testo: string;
  genere: 'p' | 'li' | 'h' | 'q';
  dove: Dove;
}

interface Segno {
  id: string;
  nome: string;
  peso: number;
  conto: number;
  per1000: number;
  /** quante ne usano le persone, ogni 1000 parole */
  umano: number;
  /** per l'uniformità delle frasi, che non è una densità: il rapporto già fatto */
  rapporto?: number;
  esempi: { dove: Dove; testo: string }[];
}

export const SOGLIA_STILE = 55;
export const PAROLE_MINIME = 300;
/** Sotto queste parole contano solo i segni più pesanti: due terne in sessanta parole sono un caso. */
const PAROLE_SEGNI = 150;

const LETTERA = '\\p{L}\\p{N}';
// in JavaScript `\b` conosce solo le lettere senza accento: "è" non farebbe confine
const CONFINE = `(?:(?<=[${LETTERA}])(?![${LETTERA}])|(?<![${LETTERA}])(?=[${LETTERA}]))`;
// nei testi del sito l'apostrofo è quello tipografico: vale come l'altro
const rx = (s: string) => new RegExp(s.replaceAll('\\b', CONFINE).replaceAll("'", "['’]"), 'giu');
const unaDi = (parole: string[]) => rx(`\\b(?:${parole.join('|')})\\b`);

export const parole = (t: string): string[] => t.match(/[\p{L}\p{N}'’]+/gu) ?? [];
const frasi = (t: string): string[] =>
  t
    .split(/(?<=[.!?…])\s+(?=[\p{Lu}«"“])/u)
    .map((s) => s.trim())
    .filter(Boolean);

interface Regola {
  id: string;
  nome: string;
  peso: number;
  umano: number;
  dove: 'prosa' | 'tutto';
  soloLunghe?: boolean;
  formula?: RegExp;
  frase?: (s: string) => boolean;
}

const REGOLE: Regola[] = [
  {
    id: 'contrasto',
    nome: 'Contrasti a formula ("non è X: è Y", "non solo X ma anche Y")',
    peso: 3,
    umano: 0.05,
    dove: 'tutto',
    formula: rx(
      "\\bnon (?:è|sono|era|erano|serve|basta|vuol dire|significa|si tratta di|c'è|conta|è solo|è soltanto)\\b[^.;!?]{0,90}?[:;,] (?:ma |è |sono |significa |vuol dire |conta |serve |basta |si tratta )" +
        '|\\bnon solo\\b[^.;!?]{0,90}\\bma anche\\b' +
        '|\\bnon è così\\.' +
        '|\\bnon (?:è|sono) (?:un|una|uno)\\b[^.;!?]{0,60}?[:,] (?:è|sono) (?:un|una|uno)\\b' +
        '|\\bpiù che\\b[^.;!?]{0,60}?, (?:è|sono)\\b'
    ),
  },
  {
    id: 'due-punti',
    nome: 'Frasi a effetto con i due punti ("X: Y")',
    peso: 1,
    umano: 3.6,
    dove: 'prosa',
    // almeno tre parole prima (non un'etichetta come "Orari:") e una proposizione dopo
    frase: (s) => {
      const i = s.search(/\p{L}: \p{Ll}/u);
      return i >= 0 && parole(s.slice(0, i + 1)).length >= 3 && parole(s).length >= 6;
    },
  },
  {
    id: 'battuta',
    nome: 'Frasi brevissime messe come battuta',
    peso: 1.5,
    umano: 0.55,
    dove: 'prosa',
    frase: (s) => {
      const n = parole(s).length;
      return n > 0 && n <= 4 && /[.!]$/.test(s) && !/^[«"“]/.test(s) && !/^\d/.test(s) && !/^(?:Sì|No)(?!\p{L})/u.test(s);
    },
  },
  {
    id: 'formule',
    nome: 'Frasi fatte ("vale la pena", "il punto è", "ecco perché")',
    peso: 3,
    umano: 0.25,
    dove: 'tutto',
    formula: unaDi([
      'vale la pena', 'il punto è', 'la verità è', 'ecco perché', 'ecco cosa', 'ecco come', 'in sintesi', 'in breve', 'in poche parole',
      'detto questo', 'va detto', 'è importante (?:sottolineare|ricordare|sapere|notare)', 'non è un caso', 'fa la differenza', 'in altre parole',
      'la buona notizia', 'la differenza è', 'la cosa (?:più )?importante', 'una cosa sola', 'due cose', 'tre cose', 'passo (?:per|dopo) passo',
      'a conti fatti', 'in definitiva', 'in conclusione', 'senza dubbio', 'il risultato\\?', 'il segreto', 'la chiave', 'il bello è',
      'il problema è', 'la domanda (?:vera|giusta) è',
    ]),
  },
  {
    id: 'rafforzativi',
    nome: 'Rafforzativi ("davvero", "assolutamente")',
    peso: 2,
    umano: 0.15,
    dove: 'tutto',
    formula: unaDi(['davvero', 'veramente', 'assolutamente', 'decisamente', 'profondamente', 'incredibilmente']),
  },
  {
    id: 'lessico',
    nome: 'Parole tipiche dei testi generati ("inoltre", "fondamentale", "sottolineare")',
    peso: 0.5,
    umano: 1.3,
    dove: 'tutto',
    formula: unaDi([
      'inoltre', 'tuttavia', 'determinazione', 'dedizione', 'mira(?:no)? a', 'importanza', 'crescente', 'coinvolgent[ei]', 'costruttiv[oaie]',
      'nel frattempo', 'esplorare', 'significativ[oaie]', 'fondamental[ei]', 'rigoros[oaie]', 'trasparenza', 'durat(?:uro|ura|uri|ure)',
      'approcci?o?', 'innovazione', 'sottolinea(?:re|no)?', 'evidenzia(?:re|no)?', 'garantire', 'valorizzare', 'autentic[oaie]', 'sostenibil[ei]',
      'sfid[ae]', 'panorama', 'crucial[ei]', 'resilienza', 'riveste un ruolo', 'in continua evoluzione', 'un altro aspetto da considerare',
      'va notato che', 'a 360 gradi', 'in un mondo in cui', 'di fondamentale importanza', 'ruolo chiave',
    ]),
  },
  {
    id: 'connettivi',
    nome: 'Frasi che cominciano con un connettivo ("Inoltre,", "Tuttavia,")',
    peso: 0.5,
    umano: 0.65,
    dove: 'prosa',
    frase: (s) =>
      /^(?:Inoltre|Tuttavia|Pertanto|In ogni caso|In conclusione|Di conseguenza|Nel frattempo|In questo modo|In particolare|Allo stesso modo|Infine|In sintesi|Ad esempio|Per questo motivo)(?!\p{L})/u.test(s),
  },
  {
    id: 'terne',
    nome: 'Terne ("A, B e C") una dopo l’altra',
    peso: 1,
    umano: 4,
    dove: 'prosa',
    soloLunghe: true,
    formula: rx("\\b[\\p{L}\\u0027\\u2019]+(?: [\\p{L}\\u0027\\u2019]+){0,2}, [\\p{L}\\u0027\\u2019]+(?: [\\p{L}\\u0027\\u2019]+){0,2},? (?:e|o|né) [\\p{L}\\u0027\\u2019]+"),
  },
  {
    id: 'domanda',
    nome: 'Domande retoriche con la risposta subito dopo ("Il risultato? ...")',
    peso: 1,
    umano: 0.05,
    dove: 'prosa',
    // senza `i`: la maiuscola dopo la domanda conta
    formula: /(?:^|[.!?] )\p{Lu}[\p{L}'’ ]{0,30}\? (?:\p{Lu}|Sì|No)/gu,
  },
];

const taglia = (testo: string, pezzo: string) => {
  if (testo.length <= 160) return testo;
  const da = Math.max(0, testo.indexOf(pezzo) - 40);
  return `${da > 0 ? '…' : ''}${testo.slice(da, da + 160)}${da + 160 < testo.length ? '…' : ''}`;
};

/** Quante volte più delle persone (al denominatore almeno 0,5: un segno che nessuno usa non esplode). */
const forza = (s: Pick<Segno, 'per1000' | 'umano' | 'rapporto'>) => s.rapporto ?? s.per1000 / Math.max(s.umano, 0.5);

export interface Referto {
  parole: number;
  /** 0-100: i testi scritti a mano stanno sui 15-30 */
  indice: number;
  segni: Segno[];
}

export function analizza(pezzi: readonly Pezzo[]): Referto {
  const letti = pezzi.filter((p) => p.genere !== 'q' && p.testo.trim());
  const prosa = letti.filter((p) => p.genere === 'p' || (p.genere === 'li' && parole(p.testo).length >= 8));
  const totale = letti.reduce((n, p) => n + parole(p.testo).length, 0);
  const segni = REGOLE.map((r): Segno => {
    const esempi: Segno['esempi'] = [];
    let conto = 0;
    const segna = (dove: Dove, testo: string) => {
      if (esempi.length < 3) esempi.push({ dove, testo });
    };
    for (const p of r.dove === 'prosa' ? prosa : letti) {
      if (r.soloLunghe && parole(p.testo).length < 12) continue;
      if (r.formula) {
        const trovati = p.testo.match(r.formula);
        if (!trovati) continue;
        conto += trovati.length;
        segna(p.dove, taglia(p.testo, trovati[0]));
      } else
        for (const f of frasi(p.testo)) {
          if (!r.frase!(f)) continue;
          conto += 1;
          segna(p.dove, taglia(f, f));
        }
    }
    return { id: r.id, nome: r.nome, peso: r.peso, conto, per1000: totale ? (conto / totale) * 1000 : 0, umano: r.umano, esempi };
  });
  // frasi tutte della stessa lunghezza: chi scrive a mano varia di più (12 parole
  // di deviazione contro 7-8). Solo da 15 frasi in su, sotto la misura balla
  const lunghezze = prosa.flatMap((p) => frasi(p.testo)).map((f) => parole(f).length).filter((n) => n > 0);
  if (lunghezze.length >= 15) {
    const media = lunghezze.reduce((a, b) => a + b, 0) / lunghezze.length;
    const scarto = Math.sqrt(lunghezze.reduce((a, n) => a + (n - media) ** 2, 0) / lunghezze.length);
    segni.push({
      id: 'uniformi', nome: 'Frasi quasi tutte della stessa lunghezza', peso: 1, conto: lunghezze.length, per1000: scarto, umano: 12,
      rapporto: Math.min((12 / Math.max(scarto, 1)) ** 2, 4), esempi: [],
    });
  }
  const pesi = segni.reduce((n, s) => n + s.peso, 0);
  const medio = segni.reduce((n, s) => n + s.peso * Math.min(forza(s), 4), 0) / pesi;
  return { parole: totale, indice: Math.round(Math.max(0, Math.min(100, (Math.log2(Math.max(medio, 0.25)) + 2) * 25))), segni };
}

const numero = (n: number) => n.toFixed(1).replace('.', ',');

/** I risultati del gruppo: l'avviso complessivo sui testi lunghi, e fino a quattro segni che spiccano. */
export function controlliStile(pezzi: readonly Pezzo[]): Controllo[] {
  const r = analizza(pezzi);
  const out: Controllo[] = [];
  const forti = [...r.segni].sort((a, b) => forza(b) - forza(a));
  if (r.parole >= PAROLE_MINIME && r.indice >= SOGLIA_STILE) {
    const cause = forti.filter((s) => s.conto > 0).slice(0, 3);
    out.push({
      id: 'stile.indice', gruppo: 'stile', livello: 'avviso',
      messaggio: `Molte formule comuni nei testi generati (${String(r.indice)} su 100)`,
      dettaglio: `I testi scritti a mano stanno tra 15 e 30. Pesano di più: ${cause.map((s) => `${s.nome}, ${String(s.conto)}`).join('; ')}. Chi legge se ne accorge: conviene riscrivere le frasi segnalate qui sotto.`,
      dove: cause.find((s) => s.esempi.length)?.esempi[0]?.dove ?? {},
    });
  }
  // un segno si indica da due volte in su, e se è almeno il doppio di quanto fanno le persone
  for (const s of forti.filter((x) => x.rapporto === undefined && x.conto >= 2 && (r.parole >= PAROLE_SEGNI || x.peso >= 2) && x.per1000 >= 2 * Math.max(x.umano, 0.5)).slice(0, 4)) {
    const e = s.esempi[0];
    out.push({
      id: `stile.${s.id}`, gruppo: 'stile', livello: 'avviso',
      messaggio: `${s.nome}: ${String(s.conto)}`,
      dettaglio: e && `Per esempio: "${e.testo}". Di solito ce ne sono ${numero(s.umano)} ogni 1000 parole, qui ${numero(s.per1000)}.`,
      dove: e?.dove ?? {},
    });
  }
  return out;
}
