/**
 * La galleria di un lavoro come striscia di provini. Idea da CodegridPro,
 * "Accordion frames": tante strisce strette, una aperta, una cornice che
 * corre su quella aperta. Qui la cornice è il mirino del sito e ogni striscia
 * mostra il centro della sua foto, come un provino a contatto tagliato.
 *
 * Si apre una foto puntandola, con il fuoco (frecce, Inizio, Fine) o con un
 * tocco; la foto aperta, cliccata o con Invio, va a tutto schermo nel
 * visore. Si muovono solo trasformazioni e clip-path: ogni striscia è larga
 * quanto la foto aperta e il clip ne lascia vedere una fetta.
 *
 * Senza JavaScript la galleria è un foglio di provini in griglia.
 */
import { gsap, $, $$, due, blocca, sblocca, puntatore, ridotto, largo } from '../motore';

const SPAZIO = 4;

export function provini(box: HTMLElement): () => void {
  const pista = $('[data-provini-pista]', box);
  const strisce = $$<HTMLButtonElement>('.l-provino', box);
  const mirino = $('.l-provini-mirino', box);
  const ora = $('[data-provini-ora]', box);
  const dida = $('[data-provini-dida]', box);
  const visore = $<HTMLDialogElement>('[data-visore]');
  const N = strisce.length;
  if (!pista || !mirino || N < 2) return () => {};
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

  const misura = () => {
    const W = pista.clientWidth;
    const H = pista.clientHeight;
    L = Math.round(Math.min(H * 1.5, W * (largo() ? 0.6 : 0.64)));
    c = Math.max(6, Math.min(largo() ? 110 : 26, (W - L - SPAZIO * (N - 1)) / (N - 1)));
    pista.style.setProperty('--aperta', `${L}px`);
  };

  /** Dove sta ogni striscia con la foto k aperta: x della foto e mezza fetta nascosta. */
  const posizioni = (k: number) => {
    const tot = (N - 1) * (c + SPAZIO) + L;
    let x = (pista.clientWidth - tot) / 2;
    return strisce.map((_, i) => {
      const w = i === k ? L : c;
      const pos = { x: x - (L - w) / 2, taglio: (L - w) / 2, sx: x };
      x += w + SPAZIO;
      return pos;
    });
  };

  const disponi = (k: number, subito: boolean) => {
    const pos = posizioni(k);
    const d = subito || fermo ? 0 : 0.95;
    strisce.forEach((s, i) => {
      const p = pos[i]!;
      gsap.to(s, { x: p.x, clipPath: `inset(0px ${p.taglio}px 0px ${p.taglio}px)`, duration: d, ease: 'expo.out', overwrite: 'auto' });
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
    if (dida) dida.textContent = $<HTMLImageElement>('img', strisce[k]!)?.alt ?? '';
    disponi(k, subito);
  };

  misura();
  apri(0, true);
  // all'arrivo le strisce si aprono da chiuse, una dopo l'altra
  if (!fermo) {
    gsap.timeline({ scrollTrigger: { trigger: pista, start: 'top 82%', once: true } })
      .from(strisce, { clipPath: `inset(0px ${L / 2}px 0px ${L / 2}px)`, duration: 1.2, ease: 'expo.out', stagger: 0.04 }, 0)
      .from(mirino, { opacity: 0, scale: 1.08, duration: 1, ease: 'expo.out' }, 0.35);
  }

  const ro = new ResizeObserver(() => { misura(); disponi(aperta, true); });
  ro.observe(pista);
  via.push(() => ro.disconnect());

  // puntare apre (con un attimo di intenzione), il fuoco apre, il clic apre o porta al visore
  let attesa = 0;
  strisce.forEach((s, i) => {
    su(s, 'pointerenter', () => {
      if (!puntatore()) return;
      clearTimeout(attesa);
      attesa = window.setTimeout(() => apri(i), 70);
    });
    su(s, 'pointerleave', () => clearTimeout(attesa));
    su(s, 'focus', () => apri(i));
    su(s, 'click', () => {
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
  const vDida = visore ? $('[data-visore-dida]', visore) : null;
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
    if (vDida) vDida.textContent = img?.alt ?? '';
    if (vOra) vOra.textContent = due(k + 1);
  };

  function mostra(k: number) {
    if (!visore || !figura || !grande) return;
    nelVisore = k;
    carica(k);
    visore.showModal();
    blocca('visore');
    if (!fermo) {
      gsap.fromTo(figura, { clipPath: 'inset(50% 50% 50% 50%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'scatto' });
      gsap.fromTo(grande, { scale: 1.25 }, { scale: 1, duration: 1.4, ease: 'expo.out' });
    }
  }
  const cambia = (verso: 1 | -1) => {
    if (!figura || !grande) return;
    nelVisore = (nelVisore + verso + N) % N;
    if (fermo) { carica(nelVisore); return; }
    gsap.timeline()
      .to(figura, { clipPath: verso > 0 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)', duration: 0.35, ease: 'power3.in' })
      .add(() => carica(nelVisore))
      .fromTo(figura, { clipPath: verso > 0 ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.8, ease: 'scatto' })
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
    sblocca('visore');
    pista.classList.remove('vivo');
    gsap.set([...strisce, mirino], { clearProps: 'all' });
  };
}
