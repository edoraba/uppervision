/**
 * Il controllo dei link verso altri siti: una HEAD (poi una GET dove la HEAD
 * non è ammessa), una richiesta al secondo per sito, risultati tenuti un
 * giorno. In memoria: il sito gira in un container solo, e un riavvio che
 * ricontrolla va bene. La pagina chiede, qui si mette in coda, e la risposta
 * arriva al giro dopo (`inAttesa` dei controlli).
 */
import { IndirizzoVietato, statoDi } from './indirizzo';

export interface StatoLink {
  stato: number | null;
  errore?: 'tempo' | 'vietato' | 'rete';
  il: number;
}

const GIORNO = 24 * 60 * 60 * 1000;
/** Un sito che non risponde si riprova prima: può essere un momento. */
const RIPROVA = 10 * 60 * 1000;
const PER_SITO = 1000;
const MASSIMO = 2000;

const esiti = new Map<string, StatoLink>();
const code = new Map<string, string[]>();
const ultimo = new Map<string, number>();
let orologio: ReturnType<typeof setInterval> | null = null;
let inGiro = false;

const vale = (e: StatoLink, ora: number) => ora - e.il < (e.errore === 'tempo' || e.errore === 'rete' || (e.stato ?? 0) >= 500 ? RIPROVA : GIORNO);

async function prova(url: string): Promise<Omit<StatoLink, 'il'>> {
  try {
    let stato = await statoDi(url, 'HEAD');
    // qualche server risponde alla HEAD con un errore e alla GET no
    if (stato >= 400 && stato !== 429) stato = await statoDi(url, 'GET');
    return { stato };
  } catch (e) {
    if (e instanceof IndirizzoVietato) return { stato: null, errore: 'vietato' };
    return { stato: null, errore: e instanceof Error && e.message === 'tempo' ? 'tempo' : 'rete' };
  }
}

async function giro() {
  if (inGiro) return;
  inGiro = true;
  try {
    const ora = Date.now();
    await Promise.all(
      [...code].map(async ([sito, coda]) => {
        if (ora - (ultimo.get(sito) ?? 0) < PER_SITO) return;
        const url = coda[0];
        if (url) {
          ultimo.set(sito, ora);
          esiti.set(url, { ...(await prova(url)), il: Date.now() });
          coda.shift();
        }
        if (!coda.length) code.delete(sito);
      })
    );
    while (esiti.size > MASSIMO) esiti.delete(esiti.keys().next().value!);
    if (ultimo.size > MASSIMO) ultimo.clear();
  } finally {
    inGiro = false;
    if (!code.size && orologio) {
      clearInterval(orologio);
      orologio = null;
    }
  }
}

/** Lo stato già noto di un link, o undefined se è da provare. */
export function statoLink(url: string): StatoLink | undefined {
  const e = esiti.get(url);
  return e && vale(e, Date.now()) ? e : undefined;
}

/** Mette in coda i link di cui non si sa ancora niente. */
export function provaLink(urls: string[]): void {
  for (const url of new Set(urls)) {
    if (statoLink(url)) continue;
    let sito: string;
    try {
      sito = new URL(url).host;
    } catch {
      continue;
    }
    const coda = code.get(sito) ?? [];
    if (!coda.includes(url)) coda.push(url);
    code.set(sito, coda);
  }
  if (code.size && !orologio) {
    orologio = setInterval(() => void giro(), 300);
    orologio.unref();
    void giro();
  }
}
