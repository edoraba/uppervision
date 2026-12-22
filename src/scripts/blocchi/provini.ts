/**
 * La galleria di un lavoro come striscia di provini. Idea da CodegridPro,
 * "Accordion frames": tante strisce strette, una aperta, una cornice che
 * corre su quella aperta. Qui la cornice è il mirino del sito e ogni striscia
 * mostra il centro della sua foto, come un provino a contatto tagliato.
 *
 * Si apre una foto puntandola, con il fuoco (frecce, Inizio, Fine) o con un
 * tocco; la foto aperta, cliccata o con Invio, va a tutto schermo nel
 * visore. Si muovono solo trasformazioni e clip-path: ogni striscia è larga
 * quanto la foto aperta e il clip ne lascia vedere una fetta. Nessun testo
 * d'istruzioni sotto la pista (tolto il 21-12-2026): il conto basta.
 *
 * Le foto possono essere quante si vuole: finché ci stanno si stringono le
 * strisce chiuse; oltre, se ne vede una finestra attorno a quella aperta e le
 * altre aspettano ai lati, larghe zero. Una pagina può avere più gallerie,
 * ognuna col suo visore.
 *
 * Senza JavaScript la galleria è un foglio di provini in griglia.
 */
import { gsap, ScrollTrigger, $, $$, due, blocca, sblocca, puntatore, ridotto, largo, ritaglio } from '../motore';

const SPAZIO = 4;

export function provini(box: HTMLElement): () => void {
  const pista = $('[data-provini-pista]', box);
  const strisce = $$<HTMLButtonElement>('.l-provino', box);
  const mirino = $('.l-provini-mirino', box);
  const ora = $('[data-provini-ora]', box);
  const N = strisce.length;
  if (!pista || !mirino || N < 2) return () => {};
  const visore = $<HTMLTemplateElement>('template[data-visore-modello]')?.content.querySelector('dialog')?.cloneNode(true) as HTMLDialogElement | undefined;
  if (visore) {
    $('[data-visore-quante]', visore)!.textContent = due(N);
    document.body.append(visore);
  }
  const fermo = ridotto();
  const via: (() => void)[] = [];
  const su = <K extends keyof HTMLElementEventMap>(el: EventTarget, tipo: K, fn: (e: HTMLElementEventMap[K]) => void) => {
    el.addEventListener(tipo, fn as EventListener);
    via.push(() => el.removeEventListener(tipo, fn as EventListener));
  };

  pista.classList.add('vivo');
  let aperta = 0;
  let L = 0; // larghezza della foto aperta
  let c = 0; // larghezza di una striscia chiusa
  let M = N; // quante strisce si vedono insieme
  // prima dell'arrivo le strisce sono chiuse (tutta la fetta nascosta)
  let entrata = fermo;

  const misura = () => {
    const W = pista.clientWidth;
    const H = pista.clientHeight;
    L = Math.round(Math.min(H * 1.5, W * (largo() ? 0.6 : 0.64)));
    // sotto questa larghezza una striscia non si legge e non si tocca bene
    const minima = largo() ? 34 : 14;
    M = Math.max(2, Math.min(N, 1 + Math.floor((W - L) / (minima + SPAZIO))));
    c = Math.min(largo() ? 110 : 26, (W - L - SPAZIO * (M - 1)) / (M - 1));
    pista.style.setProperty('--aperta', `${L}px`);
  };

  /** Dove sta ogni striscia con la foto k aperta: x della foto, mezza fetta nascosta, bordo sinistro visibile e larghezza. */
  const posizioni = (k: number) => {
    const tot = (M - 1) * (c + SPAZIO) + L;
    let x = (pista.clientWidth - tot) / 2;
    // la finestra delle strisce visibili: quella aperta al centro, tranne ai capi
    const da = Math.max(0, Math.min(N - M, k - Math.floor((M - 1) / 2)));
    return strisce.map((_, i) => {
      const fuori = i < da || i >= da + M;
      const w = i === k ? L : fuori ? 0 : c;
      const pos = { x: x - (L - w) / 2, taglio: (L - w) / 2, sx: x, w };
      if (!fuori) x += w + SPAZIO;
      return pos;
    });
  };

  // ogni striscia è una x e un taglio, animati come numeri: un clip-path
  // animato da stringa partirebbe dalla forma accorciata dal browser
  // (ritaglio in motore.ts) e le strisce si coprirebbero a vicenda
  const stati = strisce.map(() => ({ x: 0, t: 0 }));
  const scrivi = (i: number) => {
    const s = stati[i]!;
    const el = strisce[i]!;
    el.style.transform = `translate3d(${s.x}px, 0, 0)`;
    el.style.clipPath = `inset(0px ${s.t}px 0px ${s.t}px)`;
  };

  const disponi = (k: number, subito: boolean) => {
    const pos = posizioni(k);
    const d = subito || fermo ? 0 : 0.95;
    strisce.forEach((_, i) => {
      const p = pos[i]!;
      const t = entrata ? p.taglio : L / 2;
      if (d === 0) {
        gsap.killTweensOf(stati[i]!);
        Object.assign(stati[i]!, { x: p.x, t });
        scrivi(i);
      } else {
        gsap.to(stati[i]!, { x: p.x, t, duration: d, ease: 'expo.out', overwrite: true, onUpdate: () => scrivi(i) });
      }
    });
    gsap.to(mirino, { x: pos[k]!.sx, duration: d, ease: 'expo.out', overwrite: 'auto' });
  };

  const apri = (k: number, subito = false) => {
    k = (k + N) % N;
    if (k === aperta && !subito) return;
    aperta = k;
    strisce.forEach((s, i) => {
      s.tabIndex = i === k ? 0 : -1;
      if (i === k) s.setAttribute('aria-current', 'true');
      else s.removeAttribute('aria-current');
    });
    if (ora) ora.textContent = due(k + 1);
    disponi(k, subito);
  };

  misura();
  apri(0, true);
  // all'arrivo le strisce si aprono da chiuse, una dopo l'altra
  let arrivo: ScrollTrigger | null = null;
  if (!fermo) {
    gsap.set(mirino, { opacity: 0 });
    arrivo = ScrollTrigger.create({
      trigger: pista,
      start: 'top 82%',
      once: true,
      onEnter: () => {
        entrata = true;
        const pos = posizioni(aperta);
        strisce.forEach((_, i) => {
          gsap.to(stati[i]!, { t: pos[i]!.taglio, duration: 1.2, delay: i * 0.04, ease: 'expo.out', overwrite: true, onUpdate: () => scrivi(i) });
        });
        gsap.fromTo(mirino, { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 1, delay: 0.35, ease: 'expo.out' });
      },
    });
  }

  const ro = new ResizeObserver(() => { misura(); disponi(aperta, true); });
  ro.observe(pista);
  via.push(() => ro.disconnect());

  // puntare apre la striscia sotto il puntatore, cercata nella disposizione
  // d'arrivo e non nell'elemento che ci passa sotto: mentre le strisce
  // scorrono, quella sotto il puntatore cambia da sola e una apriva l'altra
  let attesa = 0;
  const sotto = (e: PointerEvent) => {
    const px = e.clientX - pista.getBoundingClientRect().left;
    const pos = posizioni(aperta);
    for (let i = N - 1; i >= 0; i--) if (pos[i]!.w && px >= pos[i]!.sx - SPAZIO / 2) return px <= pos[i]!.sx + pos[i]!.w + SPAZIO / 2 ? i : -1;
    return -1;
  };
  su(pista, 'pointermove', (e) => {
    if (!puntatore() || !entrata) return;
    const k = sotto(e);
    clearTimeout(attesa);
    if (k >= 0 && k !== aperta) attesa = window.setTimeout(() => apri(k), 60);
  });
  su(pista, 'pointerleave', () => clearTimeout(attesa));
  // il fuoco apre, il clic apre o porta al visore
  strisce.forEach((s, i) => {
    su(s, 'focus', () => apri(i));
    su(s, 'click', () => {
      clearTimeout(attesa);
      if (i === aperta) mostra(i);
      else apri(i);
    });
  });
  su(pista, 'keydown', (e) => {
    const tasti: Record<string, number> = { ArrowRight: aperta + 1, ArrowDown: aperta + 1, ArrowLeft: aperta - 1, ArrowUp: aperta - 1, Home: 0, End: N - 1 };
    const k = tasti[e.key];
    if (k === undefined) return;
    e.preventDefault();
    const dest = Math.max(0, Math.min(N - 1, k));
    strisce[dest]!.focus();
  });

  // ── il visore: la foto a tutto schermo, si apre dal centro ───────────────
  const figura = visore ? $('figure', visore) : null;
  const grande = visore ? $<HTMLImageElement>('[data-visore-img]', visore) : null;
  const vOra = visore ? $('[data-visore-ora]', visore) : null;
  let nelVisore = 0;

  // la foto grande si scarica a parte: intanto il visore mostra quella che
  // la striscia ha già, così non si apre mai sul vuoto
  const pronte = new Set<string>();
  const precarica = (k: number) => {
    const sorgente = strisce[(k + N) % N]!.dataset.grande;
    if (!sorgente || pronte.has(sorgente)) return Promise.resolve();
    const i = new Image();
    i.src = sorgente;
    return i.decode().then(() => { pronte.add(sorgente); }, () => {});
  };
  const carica = (k: number) => {
    if (!grande) return;
    const sorgente = strisce[k]!.dataset.grande ?? '';
    const img = $<HTMLImageElement>('img', strisce[k]!);
    grande.src = pronte.has(sorgente) ? sorgente : img?.currentSrc || sorgente;
    if (!pronte.has(sorgente)) {
      void precarica(k).then(() => { if (nelVisore === k && visore?.open) grande.src = sorgente; });
    }
    void precarica(k + 1);
    void precarica(k - 1);
    grande.alt = img?.alt ?? '';
    if (vOra) vOra.textContent = due(k + 1);
  };

  // il ritaglio della foto grande, a numeri come quello delle strisce; un
  // solo giro alla volta, così i clic veloci non si accavallano
  const cFigura = figura ? ritaglio(figura, [0, 0, 0, 0]) : null;
  let giro: gsap.core.Timeline | null = null;
  function mostra(k: number) {
    if (!visore || !figura || !grande || !cFigura) return;
    nelVisore = k;
    carica(k);
    visore.showModal();
    blocca('visore');
    giro?.kill();
    if (fermo) { cFigura.metti([0, 0, 0, 0]); return; }
    cFigura.metti([50, 50, 50, 50]);
    giro = gsap.timeline()
      .add(cFigura.a([0, 0, 0, 0], { duration: 1, ease: 'scatto' }), 0)
      .fromTo(grande, { scale: 1.25 }, { scale: 1, duration: 1.4, ease: 'expo.out' }, 0);
  }
  const cambia = (verso: 1 | -1) => {
    if (!figura || !grande || !cFigura) return;
    nelVisore = (nelVisore + verso + N) % N;
    giro?.kill();
    if (fermo) { carica(nelVisore); return; }
    giro = gsap.timeline()
      .add(cFigura.a(verso > 0 ? [0, 0, 0, 100] : [0, 100, 0, 0], { duration: 0.35, ease: 'power3.in' }))
      .add(() => { carica(nelVisore); cFigura.metti(verso > 0 ? [0, 100, 0, 0] : [0, 0, 0, 100]); })
      .add(cFigura.a([0, 0, 0, 0], { duration: 0.8, ease: 'scatto' }))
      .fromTo(grande, { scale: 1.12 }, { scale: 1, duration: 1.1, ease: 'expo.out' }, '<');
  };
  const chiudi = () => visore?.close();

  if (visore) {
    const prima = $('[data-visore-prima]', visore);
    const dopo = $('[data-visore-dopo]', visore);
    const x = $('[data-visore-chiudi]', visore);
    if (prima) su(prima, 'click', () => cambia(-1));
    if (dopo) su(dopo, 'click', () => cambia(1));
    if (x) su(x, 'click', chiudi);
    su(visore, 'keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); cambia(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); cambia(-1); }
    });
    // il clic sul fondo, fuori dalla foto e dai comandi, chiude
    su(visore, 'click', (e) => { if (e.target === visore || e.target === figura) chiudi(); });
    su(visore, 'close', () => {
      sblocca('visore');
      // si torna sulla foto vista per ultima, con il fuoco
      apri(nelVisore);
      strisce[nelVisore]!.focus({ preventScroll: true });
    });
  }

  return () => {
    clearTimeout(attesa);
    via.forEach((f) => f());
    if (visore?.open) visore.close();
    visore?.remove();
    sblocca('visore');
    arrivo?.kill();
    giro?.kill();
    gsap.killTweensOf(stati);
    if (figura) gsap.set(figura, { clearProps: 'clipPath' });
    pista.classList.remove('vivo');
    gsap.set([...strisce, mirino], { clearProps: 'all' });
  };
}
