/**
 * Le richieste verso un indirizzo scritto da qualcuno: il controllo dei link
 * (./link.ts). Un indirizzo qualunque è una porta sulla rete del server (i
 * metadati della macchina, gli altri container), quindi il nome si risolve
 * qui, ogni indirizzo che ne esce si controlla e la connessione va proprio a
 * quello controllato: tra il controllo e la connessione il DNS non può
 * cambiare risposta. I rimandi si seguono a mano, ricontrollando ogni salto.
 *
 * Portato da `safe-fetch.ts` di redergo-hub, ridotto a quello che serve: solo
 * HEAD e GET, nessun corpo in uscita, la risposta si ferma allo stato.
 */
import { lookup } from 'node:dns/promises';
import { request as richiestaHttp } from 'node:http';
import { request as richiestaHttps } from 'node:https';
import { BlockList, isIP, type LookupFunction } from 'node:net';

export class IndirizzoVietato extends Error {}

const PRIVATI = new BlockList();
for (const [rete, prefisso] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24],
  ['192.0.2.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
] as const) PRIVATI.addSubnet(rete, prefisso, 'ipv4');

/**
 * Un indirizzo che non sta su internet. Per IPv6 si va al contrario: valgono
 * solo quelli pubblici (2000::/3), tolti i prefissi che nascondono un IPv4 o
 * sono di esempio.
 */
const PUBBLICI6 = new BlockList();
PUBBLICI6.addSubnet('2000::', 3, 'ipv6');
const VIETATI6 = new BlockList();
for (const [rete, prefisso] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]] as const) VIETATI6.addSubnet(rete, prefisso, 'ipv6');

export function indirizzoPrivato(ip: string): boolean {
  const famiglia = isIP(ip);
  if (famiglia === 4) return PRIVATI.check(ip, 'ipv4');
  if (famiglia !== 6) return true;
  return !PUBBLICI6.check(ip, 'ipv6') || VIETATI6.check(ip, 'ipv6');
}

interface Risolto {
  address: string;
  family: 4 | 6;
}

async function risolvi(host: string): Promise<Risolto> {
  const nudo = host.replace(/^\[|\]$/g, '');
  const famiglia = isIP(nudo);
  const indirizzi = famiglia ? [{ address: nudo, family: famiglia }] : await lookup(nudo, { all: true, verbatim: true });
  for (const { address } of indirizzi) if (indirizzoPrivato(address)) throw new IndirizzoVietato('Indirizzo di una rete privata');
  const primo = indirizzi.find((i) => i.family === 4) ?? indirizzi[0];
  if (!primo) throw new Error('Nome senza indirizzi');
  return { address: primo.address, family: primo.family === 6 ? 6 : 4 };
}

function unaRichiesta(url: URL, meta: Risolto, metodo: 'HEAD' | 'GET', scade: number): Promise<{ stato: number; altrove: string | null }> {
  const cerca = ((_host, opzioni, fine) => {
    if ((opzioni as { all?: boolean }).all) (fine as unknown as (e: null, l: Risolto[]) => void)(null, [meta]);
    else fine(null, meta.address, meta.family);
  }) as LookupFunction;
  return new Promise((risolto, rifiuta) => {
    const resta = scade - Date.now();
    if (resta <= 0) {
      rifiuta(new Error('tempo'));
      return;
    }
    const manda = url.protocol === 'https:' ? richiestaHttps : richiestaHttp;
    const r = manda(
      url,
      { method: metodo, lookup: cerca, headers: { 'user-agent': 'Mozilla/5.0 (compatible; ControlloLink/1.0)', accept: 'text/html,*/*;q=0.8' } },
      (risposta) => {
        risolto({ stato: risposta.statusCode ?? 0, altrove: risposta.headers.location ?? null });
        // basta lo stato: il corpo non si scarica
        risposta.destroy();
      }
    );
    // un tetto sul tempo intero, non sul silenzio: un server che manda un byte
    // ogni tanto terrebbe aperta la richiesta per sempre
    const tetto = setTimeout(() => r.destroy(new Error('tempo')), resta);
    r.on('close', () => clearTimeout(tetto));
    r.on('error', rifiuta);
    r.end();
  });
}

const RIMANDI = new Set([301, 302, 303, 307, 308]);

/** Lo stato HTTP a cui porta un indirizzo, dopo i rimandi. */
export async function statoDi(indirizzo: string, metodo: 'HEAD' | 'GET', tempo = 10_000, rimandi = 4): Promise<number> {
  const scade = Date.now() + tempo;
  let url = new URL(indirizzo);
  for (let salto = 0; ; salto++) {
    if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new IndirizzoVietato('Solo http e https');
    if (url.username || url.password) throw new IndirizzoVietato('Indirizzo con credenziali');
    const { stato, altrove } = await unaRichiesta(url, await risolvi(url.hostname), metodo, scade);
    if (!RIMANDI.has(stato) || !altrove) return stato;
    if (salto >= rimandi) throw new Error('troppi rimandi');
    url = new URL(altrove, url);
  }
}
