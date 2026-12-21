/**
 * Studio: due palchi, nell'ordine della pagina (ogni pin sposta i trigger
 * creati dopo di lui, quindi questo modulo si importa prima di lavoro.ts).
 *
 * La differenza, in quattro tempi. Idea da CodegridPro, "FameEstate": un
 * palco fermo, la foto di sfondo che si assesta, una fessura che si apre dal
 * centro, tre immagini in cascata, una frase che cresce e si divide in due
 * metà. Qui i tempi raccontano la frase: la ripresa spettacolare (i gommoni)
 * con "Un videomaker cerca la ripresa spettacolare."; la fessura di carta che
 * la chiude; lo stesso fiume letto tre volte (foto, ortofoto, disegno), che
 * si apre dal centro come le foto nelle cornici; "Un architetto cerca quella
 * che spiega il luogo." che si apre e si divide, e scopre le due colonne.
 *
 * I luoghi. Idea da CodegridPro, "Ingamana": righe di provini che si
 * allargano mentre salgono, come in un volo radente. L'originale cambia la
 * larghezza a ogni fotogramma; qui ogni riga ha una `scale` e una `y`
 * calcolate dall'alto in basso, così la riga sotto parte dove finisce quella
 * sopra, e il campo è alto quanto le righe tutte aperte.
 *
 * Senza movimento: frase, tre immagini in riga e colonne; una griglia dei
 * lavori, senza doppioni (src/styles/pagine.css).
 */
import { gsap, ScrollTrigger, $, $$, limita, onPage, ridotto } from './motore';

// ---------------------------------------------------------------- la differenza
onPage(() => {
  const box = $('[data-differenza]');
  if (!box || ridotto()) return;
  const palco = $('[data-dif-palco]', box);
  const spettacolo = $('.p-dif-spettacolo img', box);
  const f1 = $('[data-dif-f1]', box);
  const f2 = $('[data-dif-f2]', box);
  const fessura = $('[data-dif-fessura]', box);
  const tre = $('[data-dif-tre]', box);
  if (!palco || !spettacolo || !f1 || !f2 || !fessura || !tre) return;
  const riquadri = $$('.f', tre);
  const foto = $$('img', tre);
  const scritte = [$('.etichetta', tre)!, ...$$('figcaption', tre)];
  box.classList.add('vivo');

  // la seconda frase si divide: una copia per la metà destra, muta
  const destra = f2.cloneNode(true) as HTMLElement;
  destra.removeAttribute('data-dif-f2');
  destra.setAttribute('aria-hidden', 'true');
  f2.after(destra);

  // I ritagli non sono tween: si calcolano dall'avanzamento del palco e si
  // scrivono interi a ogni passo. Un tween su clipPath partirebbe dalla forma
  // che il browser accorcia (inset(50%) al posto di quattro valori) e
  // scapperebbe verso un angolo; uno su quattro numeri si sfasa quando lo
  // ScrollTrigger rilegge i valori di partenza a un refresh (21-12-2026).
  const inset = (el: HTMLElement, t: number, r: number, b: number, l: number) => {
    el.style.clipPath = `inset(${t}% ${r}% ${b}% ${l}%)`;
  };
  const tratto = (p: number, da: number, durata: number, ease: (v: number) => number) => ease(limita((p - da) / durata));
  const morbido = gsap.parseEase('power2.inOut');
  const deciso = gsap.parseEase('power3.inOut');
  const apre = gsap.parseEase('power3.out');
  const ritagli = (p: number) => {
    // 2. la fessura: una riga verticale al centro, poi tutta la carta
    const alta = tratto(p, 0.2, 0.07, morbido);
    const larga = tratto(p, 0.27, 0.13, deciso);
    const v = 50 * (1 - alta);
    const o = 49.8 * (1 - larga);
    inset(fessura, v, o, v, o);
    // 3. lo stesso fiume, tre volte: ogni immagine si apre dal suo centro
    riquadri.forEach((r, k) => {
      const q = 50 * (1 - tratto(p, 0.4 + k * 0.05, 0.12, apre));
      inset(r, q, q, q, q);
    });
    // 4. la seconda frase si apre dal centro, una metà per copia; le metà si
    // sovrappongono di un filo, perché su una larghezza dispari la giuntura
    // lascerebbe vedere una riga di quello che c'è sotto
    const q = 50 * (1 - tratto(p, 0.68, 0.12, deciso));
    inset(f2, q, 49.9, q, q);
    inset(destra, q, q, q, 49.9);
  };
  ritagli(0);
  gsap.set(foto, { scale: 1.25 });
  gsap.set(scritte, { autoAlpha: 0, y: 12 });

  const tl = gsap.timeline({ defaults: { ease: 'none' }, onUpdate: () => ritagli(tl.progress()) })
    // 1. la ripresa spettacolare si assesta sotto la prima frase
    .fromTo(spettacolo, { scale: 1.22 }, { scale: 1, duration: 0.3 }, 0)
    .to(f1, { y: -24, duration: 0.3 }, 0);
  // 3. le foto dentro i riquadri si posano mentre si aprono
  foto.forEach((im, k) => tl.to(im, { scale: 1, duration: 0.16, ease: 'power2.out' }, 0.4 + k * 0.05));
  tl.to(scritte, { autoAlpha: 1, y: 0, duration: 0.05, stagger: 0.015, ease: 'power2.out' }, 0.5)
    // sotto la frase ora c'è solo il fondo: le due colonne
    .set([spettacolo.parentElement!, f1, fessura, tre], { autoAlpha: 0 }, 0.82)
    // 4. la frase si divide
    .to(f2, { xPercent: -50, duration: 0.13, ease: 'power3.inOut' }, 0.84)
    .to(destra, { xPercent: 50, duration: 0.13, ease: 'power3.inOut' }, 0.84)
    .set({}, {}, 1);

  const st = ScrollTrigger.create({
    trigger: palco,
    start: 'top top',
    end: () => `+=${innerHeight * 4.5}`,
    pin: true,
    scrub: true,
    invalidateOnRefresh: true,
    animation: tl,
    onRefresh: (s) => ritagli(s.progress),
  });

  return () => {
    st.kill();
    tl.kill();
    destra.remove();
    box.classList.remove('vivo');
    gsap.set([spettacolo, spettacolo.parentElement!, f1, f2, fessura, tre, ...riquadri, ...foto, ...scritte], { clearProps: 'all' });
  };
});

// ---------------------------------------------------------------- i luoghi
onPage(() => {
  const box = $('[data-luoghi]');
  if (!box || ridotto()) return;
  const campo = $('[data-lg-campo]', box);
  const righe = $$('[data-lg-riga]', box);
  if (!campo || !righe.length) return;
  box.classList.add('vivo');

  const y = righe.map((r) => gsap.quickSetter(r, 'y', 'px'));
  // quickSetter non conosce 'scale': i due assi a parte
  const largo = righe.map((r) => gsap.quickSetter(r, 'scaleX'));
  const alto = righe.map((r) => gsap.quickSetter(r, 'scaleY'));
  let s0 = 1, s1 = 1;
  let alte: number[] = [];
  let altezza = 1;

  const misura = () => {
    const stile = getComputedStyle(box);
    s0 = parseFloat(stile.getPropertyValue('--s0')) || 1.15;
    s1 = parseFloat(stile.getPropertyValue('--s1')) || 3.2;
    // ogni riga senza scala (un titolo può andare a capo), più lo spazio verso
    // quella sotto, lo stesso che separa le foto nella riga
    const spazio = parseFloat(getComputedStyle(righe[0]!).columnGap) || 0;
    alte = righe.map((r) => r.offsetHeight + spazio);
    altezza = alte.reduce((a, h) => a + h * s1, 0);
    campo.style.height = `${altezza}px`;
  };

  // dall'alto in basso: una riga cresce da s0 a s1 mentre la sua cima va dal
  // fondo dello schermo alla cima, e la riga sotto parte dove lei finisce.
  // Il campo è alto quanto le righe tutte aperte: perché in fondo non resti
  // un vuoto, quando il suo bordo basso entra nello schermo sono già tutte
  // aperte (q, l'avanzamento del campo intero, fa da minimo).
  // la cima del campo sullo schermo viene dal trigger (parte con la cima del
  // campo sul fondo dello schermo): niente misure a ogni fotogramma
  const disegna = (t: ScrollTrigger) => {
    const vista = innerHeight;
    const sotto = t.start + vista - t.scroll();
    const q = limita((t.scroll() - t.start) / altezza);
    let quota = 0;
    righe.forEach((_, k) => {
      const p = Math.max(q, limita((vista - (sotto + quota)) / vista));
      const s = s0 + (s1 - s0) * p;
      y[k]!(quota);
      largo[k]!(s);
      alto[k]!(s);
      quota += alte[k]! * s;
    });
  };

  ScrollTrigger.addEventListener('refreshInit', misura);
  misura();
  const st = ScrollTrigger.create({
    trigger: campo,
    start: 'top bottom',
    end: 'bottom top',
    onRefresh: disegna,
    onUpdate: disegna,
  });
  disegna(st);

  return () => {
    ScrollTrigger.removeEventListener('refreshInit', misura);
    st.kill();
    box.classList.remove('vivo');
    campo.style.height = '';
    gsap.set(righe, { clearProps: 'transform' });
  };
});
