import type { APIRoute } from 'astro';
import { SERVIZI, SETTORI } from '../../dati/catalogo';

/**
 * Riceve la richiesta di preventivo da /contatti/ (fetch JSON dallo script,
 * oppure il POST classico del modulo senza JS) e la manda per email.
 *
 * Consegna: Resend, solo se l'ambiente ha RESEND_API_KEY e PREVENTIVI_A
 * (PREVENTIVI_DA facoltativa, dominio da verificare su Resend). Senza, la
 * route risponde 503 e il modulo ripiega su una email già compilata: il sito
 * non perde mai una richiesta e la build non ha bisogno di segreti.
 *
 * Difese: honeypot, limiti di lunghezza, controllo dei valori ammessi, un
 * tetto di richieste per IP e uno per tutto il sito (in memoria, basta per
 * un solo container). L'IP viene da cf-connecting-ip: vale finché l'origine
 * risponde solo a Cloudflare.
 */
export const prerender = false;

const LIMITI = { nome: 120, email: 160, telefono: 40, luogo: 160, periodo: 80, descrizione: 4000 } as const;
const SLUG_SERVIZI = new Set(SERVIZI.map((s) => s.slug));
const SLUG_SETTORI = new Set(SETTORI.map((s) => s.slug));
const FINESTRA = 10 * 60 * 1000;
const MASSIMO = 5;
/**
 * Tetto per tutto il sito sulle email davvero spedite (contato solo dopo la
 * validazione). Quando è pieno la route risponde 503 e il modulo propone
 * l'email già compilata: lo spam non chiude la porta a chi scrive davvero.
 */
const MASSIMO_TOTALE = 30;
const VOCI_MASSIME = 5000;
const visti = new Map<string, number[]>();
let inviate: number[] = [];

type Campi = Record<string, string | string[]>;

function troppe(ip: string) {
  const ora = Date.now();
  if (visti.size >= VOCI_MASSIME) {
    // prima le voci scadute, poi le più vecchie: la mappa non supera mai il tetto
    for (const [k, t] of visti) if (t.every((x) => ora - x >= FINESTRA)) visti.delete(k);
    for (const k of visti.keys()) {
      if (visti.size < VOCI_MASSIME) break;
      visti.delete(k);
    }
  }
  const tempi = (visti.get(ip) ?? []).filter((t) => ora - t < FINESTRA);
  tempi.push(ora);
  visti.delete(ip);
  visti.set(ip, tempi);
  return tempi.length > MASSIMO;
}

function sitoPieno() {
  const ora = Date.now();
  inviate = inviate.filter((t) => ora - t < FINESTRA);
  if (inviate.length >= MASSIMO_TOTALE) return true;
  inviate.push(ora);
  return false;
}

async function leggi(request: Request): Promise<{ campi: Campi; json: boolean }> {
  const tipo = request.headers.get('content-type') ?? '';
  if (tipo.includes('application/json')) {
    const corpo = (await request.json()) as Record<string, unknown>;
    const campi: Campi = {};
    for (const [k, v] of Object.entries(corpo)) {
      if (typeof v === 'string') campi[k] = v;
      else if (Array.isArray(v)) campi[k] = v.filter((x): x is string => typeof x === 'string');
    }
    return { campi, json: true };
  }
  const form = await request.formData();
  const campi: Campi = {};
  for (const k of new Set(form.keys())) {
    const tutti = form.getAll(k).filter((x): x is string => typeof x === 'string');
    campi[k] = k === 'servizi' ? tutti : (tutti[0] ?? '');
  }
  return { campi, json: false };
}

const testo = (c: Campi, k: keyof typeof LIMITI) => {
  const v = c[k];
  return (typeof v === 'string' ? v : '').trim().slice(0, LIMITI[k]);
};

function risposta(json: boolean, stato: number, esito: 'ok' | 'errore' | 'non-disponibile', errori: string[] = []) {
  if (json) {
    return new Response(JSON.stringify({ esito, errori }), {
      status: stato,
      headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
    });
  }
  // senza JS: torna alla pagina, con l'esito nell'indirizzo
  const dove = esito === 'ok' ? '/contatti/grazie/' : `/contatti/?esito=${esito}`;
  return new Response(null, { status: 303, headers: { location: dove, 'cache-control': 'no-store' } });
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const ip = request.headers.get('cf-connecting-ip') ?? clientAddress ?? 'ignoto';
  let letti: { campi: Campi; json: boolean };
  try {
    letti = await leggi(request);
  } catch {
    return risposta(true, 400, 'errore', ['modulo']);
  }
  const { campi, json } = letti;

  // honeypot: un umano non lo vede e non lo riempie. Si finge un successo.
  if (typeof campi.sito === 'string' && campi.sito.trim() !== '') return risposta(json, 200, 'ok');
  if (troppe(ip)) return risposta(json, 429, 'errore', ['troppe']);

  const nome = testo(campi, 'nome');
  const email = testo(campi, 'email');
  const telefono = testo(campi, 'telefono');
  const luogo = testo(campi, 'luogo');
  const periodo = testo(campi, 'periodo');
  const descrizione = testo(campi, 'descrizione');
  const servizi = (Array.isArray(campi.servizi) ? campi.servizi : [campi.servizi ?? ''])
    .filter((s) => s === 'non-so' || SLUG_SERVIZI.has(s));
  const settore = typeof campi.settore === 'string' && SLUG_SETTORI.has(campi.settore) ? campi.settore : '';
  const privacy = campi.privacy === 'si' || campi.privacy === 'on';

  const errori: string[] = [];
  if (!nome) errori.push('nome');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errori.push('email');
  if (!descrizione) errori.push('descrizione');
  if (!privacy) errori.push('privacy');
  if (errori.length) return risposta(json, 422, 'errore', errori);

  const chiave = process.env.RESEND_API_KEY;
  const a = process.env.PREVENTIVI_A;
  if (!chiave || !a || sitoPieno()) return risposta(json, 503, 'non-disponibile');

  const nomiServizi = servizi.map((s) => (s === 'non-so' ? 'Non lo so ancora' : SERVIZI.find((x) => x.slug === s)?.titolo ?? s));
  const corpo = [
    `Nome: ${nome}`,
    `Email: ${email}`,
    telefono && `Telefono: ${telefono}`,
    nomiServizi.length > 0 && `Servizi: ${nomiServizi.join(', ')}`,
    settore && `Settore: ${SETTORI.find((x) => x.slug === settore)?.titolo ?? settore}`,
    luogo && `Luogo: ${luogo}`,
    periodo && `Periodo: ${periodo}`,
  ].filter(Boolean).join('\n') + `\n\n${descrizione}`;

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${chiave}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: process.env.PREVENTIVI_DA ?? 'Uppervision <preventivi@uppervision.it>',
        to: a.split(',').map((x) => x.trim()),
        reply_to: email,
        subject: `Preventivo: ${nomiServizi[0] ?? 'nuova richiesta'}, ${nome}`,
        text: corpo,
      }),
    });
    if (!r.ok) return risposta(json, 502, 'non-disponibile');
  } catch {
    return risposta(json, 502, 'non-disponibile');
  }
  return risposta(json, 200, 'ok');
};
