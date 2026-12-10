/**
 * L'anteprima dal vivo (src/components/pannello/Vivo.astro): a ogni modifica
 * del modulo, dopo una breve pausa, i dati vanno al server senza salvarli
 * (/admin/anteprima/vivo.json) e il riquadro ricarica la pagina vera con
 * quei dati, alla stessa altezza di prima. La pagina nel riquadro è
 * "quieta": niente apertura né otturatore a ogni ricarica.
 *
 * Il riquadro mostra la pagina larga come su un computer (1440 px, ridotta per
 * starci) o come su un telefono (390 px). Aperto o chiuso, e lo schermo, si
 * ricordano tra una scheda e l'altra.
 */
const modulo = document.querySelector<HTMLFormElement>('form[data-vivo]');
const riquadro = document.querySelector<HTMLElement>('[data-vivo-riquadro]');
const apri = document.querySelector<HTMLButtonElement>('[data-vivo-apri]');

if (modulo && riquadro && apri) {
  const iframe = riquadro.querySelector<HTMLIFrameElement>('[data-vivo-iframe]')!;
  const schermo = riquadro.querySelector<HTMLElement>('[data-vivo-schermo]')!;
  const stato = riquadro.querySelector<HTMLElement>('[data-vivo-stato]')!;
  const misure = [...riquadro.querySelectorAll<HTMLButtonElement>('[data-vivo-misura]')];
  const MISURE = { computer: 1440, telefono: 390 } as const;
  type Misura = keyof typeof MISURE;
  let misura: Misura = localStorage.getItem('vivo-misura') === 'telefono' ? 'telefono' : 'computer';
  let aperto = false;
  let attesa: ReturnType<typeof setTimeout> | undefined;
  let richiesta: AbortController | null = null;
  let altezza = 0;

  const scrivi = (testo: string, errore = false) => {
    stato.textContent = testo;
    stato.classList.toggle('errore', errore);
  };

  // la pagina larga quanto lo schermo scelto, ridotta per stare nel riquadro
  const adatta = () => {
    const largo = MISURE[misura];
    const scala = Math.min(1, schermo.clientWidth / largo);
    iframe.style.width = `${String(largo)}px`;
    iframe.style.height = `${String(schermo.clientHeight / scala)}px`;
    iframe.style.scale = String(scala);
    iframe.style.left = `${String(Math.max(0, (schermo.clientWidth - largo * scala) / 2))}px`;
    for (const b of misure) b.setAttribute('aria-pressed', String(b.dataset.vivoMisura === misura));
  };
  new ResizeObserver(() => {
    if (aperto) adatta();
  }).observe(schermo);

  iframe.addEventListener('load', () => {
    if (!iframe.contentWindow || iframe.contentWindow.location.href === 'about:blank') return;
    iframe.contentWindow.scrollTo(0, altezza);
  });

  async function aggiorna() {
    richiesta?.abort();
    richiesta = new AbortController();
    const dati = new FormData(modulo!);
    dati.set('_vivo', modulo!.dataset.vivo ?? '');
    scrivi('Aggiorno…');
    try {
      const r = await fetch('/admin/anteprima/vivo.json', { method: 'POST', body: dati, signal: richiesta.signal });
      const esito = (await r.json()) as { href?: string; errore?: string };
      if (!esito.href) {
        scrivi(esito.errore ?? 'L’anteprima non si è aggiornata.', true);
        return;
      }
      try {
        altezza = iframe.contentWindow?.scrollY ?? 0;
      } catch {
        altezza = 0;
      }
      // replace: le ricariche non finiscono nella cronologia del browser
      iframe.contentWindow?.location.replace(esito.href);
      scrivi('Aggiornata, non ancora salvata');
    } catch (e) {
      if ((e as Error).name !== 'AbortError') scrivi('L’anteprima non si è aggiornata: controlla la connessione.', true);
    }
  }

  const presto = () => {
    if (!aperto) return;
    clearTimeout(attesa);
    attesa = setTimeout(() => void aggiorna(), 600);
  };

  const imposta = (si: boolean) => {
    aperto = si;
    riquadro.hidden = !si;
    document.body.classList.toggle('con-vivo', si);
    apri.setAttribute('aria-expanded', String(si));
    localStorage.setItem('vivo-aperto', si ? '1' : '0');
    if (si) {
      adatta();
      void aggiorna();
    } else {
      richiesta?.abort();
      apri.focus();
    }
  };

  apri.addEventListener('click', () => imposta(!aperto));
  riquadro.querySelector('[data-vivo-chiudi]')?.addEventListener('click', () => imposta(false));
  for (const b of misure) {
    b.addEventListener('click', () => {
      misura = b.dataset.vivoMisura === 'telefono' ? 'telefono' : 'computer';
      localStorage.setItem('vivo-misura', misura);
      altezza = 0;
      adatta();
    });
  }
  // `cambiato` lo mandano editor, foto e righe, che non fanno nascere un input
  for (const tipo of ['input', 'change', 'cambiato']) modulo.addEventListener(tipo, presto);

  // il riquadro si apre solo dove c'è posto (lo dice il CSS, nascondendo il bottone)
  if (localStorage.getItem('vivo-aperto') === '1' && getComputedStyle(apri).display !== 'none') imposta(true);
}
