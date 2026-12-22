/**
 * L'anteprima dal vivo (src/components/pannello/Banco.astro): a ogni modifica
 * del modulo, dopo una breve pausa, i dati vanno al server senza salvarli
 * (/admin/anteprima/vivo.json) e il riquadro ricarica la pagina vera con quei
 * dati, alla stessa altezza di prima. La pagina nel riquadro è "quieta":
 * niente apertura né otturatore a ogni ricarica.
 *
 * I riquadri sono due, uno sopra l'altro: la versione nuova si carica in quello
 * nascosto e si scambiano quando è pronta, così non lampeggia mai.
 *
 * La pagina è larga come su un computer (1440 px, ridotta per starci), un
 * tablet (834) o un telefono (390); la misura si ricorda.
 *
 * Dove la pagina dice da quale campo viene un testo (`data-campo`,
 * src/lib/segna.ts) i due lati si parlano: un clic sul testo porta al campo
 * (`suTesto`), e `guarda` porta la pagina al testo che si sta scrivendo.
 *
 * Dalla scheda di una foto (`data-foto-vista` sul modulo, la base del suo file)
 * la pagina è quella in cui la foto è usata, e si apre dove la foto si vede.
 */
import type { Dove } from '../../lib/controlli';

const MISURE = { computer: 1440, tavoletta: 834, telefono: 390 } as const;
type Misura = keyof typeof MISURE;

export function creaVivo(radice: HTMLElement, modulo: HTMLFormElement, suTesto: (d: Dove) => void) {
  const schermo = radice.querySelector<HTMLElement>('[data-vivo-schermo]')!;
  const stato = radice.querySelector<HTMLElement>('[data-vivo-stato]')!;
  const manca = radice.querySelector<HTMLElement>('[data-vivo-manca]')!;
  const fuori = radice.querySelector<HTMLAnchorElement>('[data-vivo-fuori]')!;
  const misure = [...radice.querySelectorAll<HTMLButtonElement>('[data-vivo-misura]')];
  let [davanti, dietro] = [...radice.querySelectorAll<HTMLIFrameElement>('[data-vivo-iframe]')] as [HTMLIFrameElement, HTMLIFrameElement];
  const ricordata = localStorage.getItem('vivo-misura') ?? '';
  let misura: Misura = ricordata in MISURE ? (ricordata as Misura) : innerWidth < 760 ? 'telefono' : 'computer';
  let aperto = false;
  let vecchia = true;
  let attesa: ReturnType<typeof setTimeout> | undefined;
  let richiesta: AbortController | null = null;
  let altezza = 0;
  const fotoVista = modulo.dataset.fotoVista ?? '';
  let guardato: Dove | null = fotoVista ? { campo: 'foto' } : null;
  let pagina = '';

  const scrivi = (testo: string) => {
    stato.textContent = testo;
  };
  /** L'anteprima non si può fare (manca la copertina, un dato è sbagliato): lo dice al posto della pagina. */
  const nonSiPuo = (testo: string | null) => {
    manca.hidden = !testo;
    manca.textContent = testo ?? '';
    if (testo) scrivi('');
  };

  // la pagina larga quanto lo schermo scelto, ridotta per stare nel riquadro
  const adatta = () => {
    const largo = MISURE[misura];
    const scala = Math.min(1, schermo.clientWidth / largo);
    for (const f of [davanti, dietro]) {
      f.style.width = `${String(largo)}px`;
      f.style.height = `${String(schermo.clientHeight / scala)}px`;
      f.style.scale = String(scala);
      f.style.left = `${String(Math.max(0, (schermo.clientWidth - largo * scala) / 2))}px`;
    }
    for (const b of misure) b.setAttribute('aria-pressed', String(b.dataset.vivoMisura === misura));
  };
  new ResizeObserver(() => {
    if (aperto) adatta();
  }).observe(schermo);

  const testi = (doc: Document, campo: string) =>
    fotoVista
      ? [...doc.querySelectorAll('img')].filter((i) => `${i.src} ${i.srcset}`.includes(fotoVista))
      : [...doc.querySelectorAll<HTMLElement>(`[data-campo="${CSS.escape(campo)}"]`)];
  /** Accende nella pagina il testo del campo in cui si scrive; `porta` la fa scorrere fin lì. */
  const accendi = (w: Window, porta: boolean) => {
    for (const e of w.document.querySelectorAll('.qui-si-scrive')) e.classList.remove('qui-si-scrive');
    if (!guardato?.campo) return;
    const tutti = testi(w.document, guardato.campo);
    // uno stesso testo può esserci due volte, per lo schermo largo e per il telefono: vale quello che si vede
    const voluto = tutti[guardato.indice ?? 0] ?? tutti[0];
    const e = voluto?.getClientRects().length ? voluto : (tutti.find((x) => x.getClientRects().length) ?? voluto);
    if (!e) return;
    e.classList.add('qui-si-scrive');
    // nei provini una foto chiusa è una striscia: si apre, come quando ci arriva la tastiera
    if (fotoVista) e.closest('button')?.dispatchEvent(new FocusEvent('focus'));
    const piega = e.closest('details');
    if (piega) piega.open = true;
    const r = e.getBoundingClientRect();
    if (!porta || (r.top > 90 && r.bottom < w.innerHeight * 0.9)) return;
    w.scrollTo({ top: w.scrollY + r.top - w.innerHeight * 0.3, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  const caricata = (f: HTMLIFrameElement) => {
    const w = f.contentWindow;
    if (!w || f !== dietro || w.location.href === 'about:blank') return;
    // i link dell'anteprima non portano via: si sta guardando questa pagina
    w.document.addEventListener(
      'click',
      (e) => {
        const chi = e.target as Element | null;
        const testo = chi?.closest?.<HTMLElement>('[data-campo]');
        if (testo || chi?.closest?.('a[href]')) {
          e.preventDefault();
          e.stopPropagation();
        }
        if (testo) suTesto({ campo: testo.dataset.campo!, indice: testi(w.document, testo.dataset.campo!).indexOf(testo) });
      },
      true
    );
    // la scheda di una foto può cambiare pagina: in una nuova si va dove sta la foto
    const nuova = fotoVista !== '' && w.location.pathname !== pagina;
    pagina = w.location.pathname;
    accendi(w, nuova);
    if (!nuova) w.scrollTo(0, altezza);
    [davanti, dietro] = [dietro, davanti];
    for (const [x, si] of [[davanti, true], [dietro, false]] as const) {
      x.classList.toggle('davanti', si);
      x.toggleAttribute('aria-hidden', !si);
      if (!si) x.setAttribute('aria-hidden', 'true');
      x.tabIndex = si ? 0 : -1;
    }
    scrivi('Aggiornata');
  };
  for (const f of [davanti, dietro]) f.addEventListener('load', () => caricata(f));

  async function aggiorna() {
    clearTimeout(attesa);
    richiesta?.abort();
    richiesta = new AbortController();
    vecchia = false;
    const dati = new FormData(modulo);
    dati.set('_vivo', modulo.dataset.vivo ?? '');
    scrivi('Aggiorno…');
    try {
      const r = await fetch('/admin/anteprima/vivo.json', { method: 'POST', body: dati, signal: richiesta.signal });
      const esito = (await r.json()) as { href?: string; errore?: string };
      if (!esito.href) {
        nonSiPuo(esito.errore ?? 'L’anteprima non si è aggiornata.');
        return;
      }
      nonSiPuo(null);
      fuori.href = esito.href;
      fuori.hidden = false;
      altezza = davanti.classList.contains('davanti') ? (davanti.contentWindow?.scrollY ?? 0) : 0;
      // replace: le ricariche non finiscono nella cronologia del browser
      dietro.contentWindow?.location.replace(esito.href);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') scrivi('Non aggiornata: controlla la connessione');
    }
  }

  for (const b of misure) {
    b.addEventListener('click', () => {
      misura = b.dataset.vivoMisura as Misura;
      localStorage.setItem('vivo-misura', misura);
      davanti.contentWindow?.scrollTo(0, 0);
      adatta();
    });
  }

  return {
    /** il riquadro si vede o no: nascosto non chiede niente al server */
    mostra(si: boolean) {
      aperto = si;
      if (!si) return;
      adatta();
      if (vecchia) void aggiorna();
    },
    /** il campo in cui si scrive: la pagina ci va, se dice dov'è */
    guarda(d: Dove) {
      if (fotoVista) return;
      guardato = d;
      const w = davanti.contentWindow;
      if (aperto && w && davanti.classList.contains('davanti')) accendi(w, true);
    },
    cambiato() {
      vecchia = true;
      if (!aperto) return;
      clearTimeout(attesa);
      attesa = setTimeout(() => void aggiorna(), 600);
    },
  };
}
