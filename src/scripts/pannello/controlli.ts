/**
 * La scheda "Controlli" (src/components/pannello/Banco.astro): manda il modulo
 * al server senza salvarlo (/admin/controlli.json) e mostra errori e avvisi per
 * gruppo. "Sistema" porta al campo, "Mostra" alla sezione dell'editor.
 * Finché ci sono link in prova si richiede l'esito ogni tanto.
 */
import { NOMI_GRUPPI, type Controllo, type Dove, type EsitoControlli } from '../../lib/controlli';

interface Opzioni {
  radice: HTMLElement;
  modulo: HTMLFormElement;
  /** porta al posto dove si corregge */
  vai: (d: Dove) => void;
  /** a ogni esito nuovo: numeri sulle linguette e conferma prima di pubblicare */
  arrivato: (e: EsitoControlli) => void;
}

const quanti = (n: number, uno: string, tanti: string) => `${String(n)} ${n === 1 ? uno : tanti}`;

export function creaControlli({ radice, modulo, vai, arrivato }: Opzioni) {
  const titolo = radice.querySelector<HTMLElement>('[data-controlli-titolo]')!;
  const elenco = radice.querySelector<HTMLElement>('[data-controlli]')!;
  const rifai = radice.querySelector<HTMLButtonElement>('[data-controlli-rifai]')!;
  let richiesta: AbortController | null = null;
  let attesa: ReturnType<typeof setTimeout> | undefined;
  let giri = 0;
  let firma = '';

  const icona = (l: Controllo['livello']) => document.querySelector<HTMLTemplateElement>(`template[data-icona-controllo="${l}"]`)?.content.cloneNode(true) ?? '';
  const el = (tag: string, classe: string, ...dentro: (string | Node)[]) => {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    e.append(...dentro);
    return e;
  };

  const riga = (c: Controllo) => {
    const testo = el('div', '', el('p', '', c.messaggio));
    if (c.dettaglio) testo.append(el('p', 'nota', c.dettaglio));
    const li = el('li', `controllo ${c.livello}`, icona(c.livello), testo);
    if (c.dove.href) {
      const a = el('a', 'link', 'Apri la foto') as HTMLAnchorElement;
      a.href = c.dove.href;
      a.target = '_blank';
      a.rel = 'noopener';
      li.append(a);
    } else if (c.dove.campo !== undefined || c.dove.blocco !== undefined) {
      const b = el('button', 'link', c.dove.campo !== undefined ? 'Sistema' : 'Mostra') as HTMLButtonElement;
      b.type = 'button';
      b.setAttribute('aria-label', `${b.textContent}: ${c.messaggio}`);
      b.addEventListener('click', () => vai(c.dove));
      li.append(b);
    }
    return li;
  };

  const disegna = (e: EsitoControlli) => {
    titolo.textContent =
      e.errori || e.avvisi
        ? [e.errori && quanti(e.errori, 'cosa da sistemare', 'cose da sistemare'), e.avvisi && quanti(e.avvisi, 'consiglio', 'consigli')].filter(Boolean).join(', ')
        : 'Tutto a posto';
    // si ridisegna solo se è cambiato qualcosa: chi sta leggendo non perde il segno
    const nuova = JSON.stringify(e.risultati);
    if (nuova === firma) return;
    firma = nuova;
    const gruppi = new Map<string, Controllo[]>();
    for (const c of e.risultati) gruppi.set(c.gruppo, [...(gruppi.get(c.gruppo) ?? []), c]);
    elenco.replaceChildren(
      ...[...gruppi].map(([g, lista]) => el('section', 'controlli-gruppo', el('h3', '', NOMI_GRUPPI[g as Controllo['gruppo']]), el('ul', '', ...lista.map(riga))))
    );
  };

  async function chiedi() {
    clearTimeout(attesa);
    richiesta?.abort();
    richiesta = new AbortController();
    rifai.classList.add('gira');
    const dati = new FormData(modulo);
    dati.set('_vivo', modulo.dataset.vivo ?? '');
    try {
      const r = await fetch('/admin/controlli.json', { method: 'POST', body: dati, signal: richiesta.signal });
      const esito = (await r.json()) as EsitoControlli | { errore: string };
      if ('errore' in esito) {
        titolo.textContent = esito.errore;
        return;
      }
      disegna(esito);
      arrivato(esito);
      if (esito.inAttesa && ++giri < 20) attesa = setTimeout(() => void chiedi(), 1500);
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      titolo.textContent = 'Controlli non aggiornati: riprova tra poco.';
    }
    rifai.classList.remove('gira');
  }

  const cambiato = (tra = 900) => {
    giri = 0;
    clearTimeout(attesa);
    attesa = setTimeout(() => void chiedi(), tra);
  };
  rifai.addEventListener('click', () => cambiato(0));
  // si torna qui dopo aver scritto il testo alternativo nella scheda di una foto
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) cambiato(0);
  });
  cambiato(0);
  return { cambiato: () => cambiato() };
}
