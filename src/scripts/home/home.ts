/**
 * La home oltre la sala: apertura col marchio, lavori con i filtri, mazzo dei
 * servizi, cornice dei settori, filo del metodo, manifesto dello studio.
 */
import { gsap, ScrollTrigger, SplitText, Flip, $, $$, attesa, blocca, onPage, quandoEntra, ridotto, sblocca } from '../motore';
import { FORO, LENTE } from '../../lib/marchio';
import { entrataSala } from './sala';
import { inCornice } from '../cornice';


// ---------------------------------------------------------------- apertura: il marchio come obiettivo
onPage(() => {
  if (!$('[data-sala]')) return;
  const carica = $('#carica');
  const testa = $$('.testa-riga > *');
  const intro = () => gsap.timeline()
    .add(entrataSala(), 0)
    .from(testa, { yPercent: -80, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.08 }, 0.3);

  // arrivo da un'altra pagina: l'otturatore si apre sulla sala
  if (!carica) {
    if (ridotto()) return;
    return quandoEntra(() => { gsap.timeline().add(entrataSala(), 0); });
  }

  let annulla = false;
  (async () => {
    blocca('carica');
    const prima = $<HTMLImageElement>('.lastra img');
    const pronto = Promise.race([prima?.decode().catch(() => {}) ?? Promise.resolve(), attesa(4000)]);
    const caratteri = Promise.race([Promise.all([document.fonts.load('300 40px Switzer'), document.fonts.load('italic 40px "Instrument Serif"')]), attesa(2500)]);
    if (ridotto()) {
      await Promise.all([pronto, caratteri]);
      gsap.to(carica, { opacity: 0, duration: 0.4, onComplete: () => { carica.remove(); sblocca('carica'); } });
      return;
    }
    const obiettivo = $('[data-obiettivo]', carica)!;
    const pezzi = $$('.pezzo', obiettivo);
    const interni = $$('.pezzo.interno', obiettivo);
    const esterni = $$('.pezzo.esterno', obiettivo);
    const num = $('[data-num]', carica)!;
    const conta = { v: 0 };
    const scriviNum = () => { num.textContent = String(Math.round(conta.v)); };
    gsap.set(pezzi, { svgOrigin: '0 0' });

    // 1. i sei pezzi ruotano al loro posto mentre arrivano foto e caratteri
    const montaggio = gsap.timeline()
      .fromTo(pezzi, { opacity: 0, rotation: (_k: number, el: Element) => (el.classList.contains('interno') ? -90 : 90) },
        { opacity: 1, rotation: 0, duration: 1.3, ease: 'expo.out', stagger: 0.07 }, 0.05)
      .to(conta, { v: 84, duration: 1.4, ease: 'power2.out', onUpdate: scriviNum }, 0);
    await Promise.all([pronto, caratteri, montaggio.then()]);
    if (annulla) return;

    // 2. il foro si apre sul primo lavoro, poi l'obiettivo passa oltre lo schermo
    const foroPx = obiettivo.offsetWidth * FORO;
    const oltre = (Math.hypot(innerWidth, innerHeight) / 2 + 80) / foroPx;
    const a = { f: 0, k: 1 };
    const aggiorna = () => {
      gsap.set(obiettivo, { scale: a.k });
      carica.style.setProperty('--foro', `${foroPx * a.f * a.k}px`);
    };
    gsap.timeline()
      .to(conta, { v: 100, duration: 0.5, ease: 'power2.out', onUpdate: scriviNum }, 0)
      .to([num, $('.nota', carica)], { opacity: 0, duration: 0.35 }, 0.45)
      .to(a, { f: 1, duration: 0.55, ease: 'power2.inOut', onUpdate: aggiorna }, 0.35)
      .to(interni, { rotation: 40, duration: 1.4, ease: 'expo.in' }, 0.9)
      .to(esterni, { rotation: -40, duration: 1.4, ease: 'expo.in' }, 0.9)
      .to(a, { k: oltre, duration: 1.4, ease: 'expo.in', onUpdate: aggiorna }, 0.9)
      .add(intro(), 1.85)
      .add(() => { carica.remove(); sblocca('carica'); ScrollTrigger.refresh(); }, 2.3);
  })();
  return () => { annulla = true; sblocca('carica'); };
});

// ---------------------------------------------------------------- lavori: provini e filtri
onPage(() => {
  const box = $('[data-lavori]');
  if (!box) return;
  const ul = $('[data-provini]', box)!;
  const voci = $$('li', ul);
  const filtri = $$<HTMLButtonElement>('[data-filtro]', box);
  const conto = $('[data-conto]', box)!;
  const piano = ridotto();

  const filtra = (chi: string) => {
    filtri.forEach((f) => f.setAttribute('aria-pressed', String(f.dataset.filtro === chi)));
    const stato = piano ? null : Flip.getState(voci);
    let n = 0;
    voci.forEach((li) => {
      const si = chi === 'tutti' || li.dataset.famiglia === chi;
      li.hidden = !si;
      if (si) n++;
    });
    conto.textContent = `${n} ${n === 1 ? 'lavoro' : 'lavori'}`;
    if (stato) {
      Flip.from(stato, {
        duration: 0.9, ease: 'expo.inOut', absolute: true, scale: false,
        onEnter: (el) => gsap.fromTo(el, { opacity: 0, clipPath: 'inset(100% 0% 0% 0%)' }, { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'expo.out', clearProps: 'clipPath' }),
        onLeave: (el) => gsap.to(el, { opacity: 0, duration: 0.35 }),
        onComplete: () => ScrollTrigger.refresh(),
      });
    } else {
      ScrollTrigger.refresh();
    }
  };
  const clic = (e: Event) => filtra((e.currentTarget as HTMLButtonElement).dataset.filtro!);
  filtri.forEach((f) => f.addEventListener('click', clic));
  const fine = () => filtri.forEach((f) => f.removeEventListener('click', clic));
  if (piano) return fine;

  // la foto sale dentro il suo riquadro
  const provini = $$('.provino', ul);
  const parti = (p: HTMLElement) => [$('.t', p)!, $('.s', p)!];
  gsap.set(provini.map((p) => $('.foto', p)), { clipPath: 'inset(100% 0% 0% 0%)' });
  gsap.set(provini.map((p) => $('img', p)), { scale: 1.3 });
  gsap.set(provini.flatMap(parti), { opacity: 0, y: 14 });
  ScrollTrigger.batch(provini, {
    start: 'top 92%',
    once: true,
    onEnter: (g) => {
      const els = g as HTMLElement[];
      gsap.to(els.map((p) => $('.foto', p)), { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.out', stagger: 0.09, clearProps: 'clipPath' });
      gsap.to(els.map((p) => $('img', p)), { scale: 1, duration: 1.9, ease: 'expo.out', stagger: 0.09, clearProps: 'transform' });
      gsap.to(els.flatMap(parti), { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.04, delay: 0.25 });
    },
  });
  gsap.from(filtri, { opacity: 0, y: 12, duration: 1, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: box, start: 'top 75%', once: true } });
  return fine;
});

// ---------------------------------------------------------------- servizi: il mazzo
onPage(() => {
  const carte = $$('.carta');
  if (!carte.length || ridotto()) return;
  const cima = () => getComputedStyle(carte[0]!).top;
  carte.forEach((c, k) => {
    gsap.fromTo($('.foto img', c), { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: () => `top ${cima()}`, scrub: true, invalidateOnRefresh: true } });
    const prof = carte.length - 1 - k;
    if (!prof) return;
    const st = { trigger: c, start: () => `top ${cima()}`, endTrigger: carte.at(-1)!, end: () => `top ${cima()}`, scrub: true, invalidateOnRefresh: true };
    // le carte sotto si posano storte di poco, come stampe sul tavolo (idea dalle sticky cards di CodegridPro)
    gsap.to(c, { scale: 1 - 0.06 * prof, y: -18 * prof, rotation: (k % 2 ? -1 : 1) * 1.6, ease: 'none', scrollTrigger: { ...st } });
    gsap.to($('.faccia', c), { opacity: 0, ease: 'none', scrollTrigger: { ...st } });
  });
});

// ---------------------------------------------------------------- settori: la cornice resta, i luoghi passano
onPage(() => {
  const box = $('[data-settori]');
  if (!box) return;
  const voci = $$<HTMLAnchorElement>('.settore', box);
  const cornice = $('[data-foto-settore]', box)!;
  const dida = $('[data-dida-settore]', box)!;
  const tacche = $$('.mirino i', box);
  let attuale = 0;

  const metti = (k: number) => {
    if (k === attuale) return;
    attuale = k;
    const a = voci[k]!;
    voci.forEach((v, j) => v.classList.toggle('su', j === k));
    dida.textContent = a.dataset.dida ?? '';
    inCornice(cornice, a.dataset.foto ?? '', { tacche, largo: 14 });
  };
  voci[0]?.classList.add('su');
  const offs: (() => void)[] = [];
  voci.forEach((a, k) => {
    const f = () => metti(k);
    a.addEventListener('pointerenter', f);
    a.addEventListener('focus', f);
    offs.push(() => { a.removeEventListener('pointerenter', f); a.removeEventListener('focus', f); });
    // scorrendo: la voce che passa al centro dello schermo
    ScrollTrigger.create({ trigger: a, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => { if (s.isActive) metti(k); } });
  });
  return () => offs.forEach((f) => f());
});

// ---------------------------------------------------------------- metodo: il filo corre sulle fasi
onPage(() => {
  const box = $('[data-metodo]');
  if (!box || ridotto()) return;
  const fasi = $$('[data-fase]', box);
  const filo = $('[data-filo-metodo]', box)!;
  gsap.set(filo, { scaleX: 0, transformOrigin: 'left center' });
  gsap.from(fasi, { opacity: 0, y: 24, duration: 1.2, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: box, start: 'top 70%', once: true } });
  ScrollTrigger.create({
    trigger: $('.fasi', box), start: 'top 80%', end: 'bottom 45%', scrub: true,
    onUpdate: (s) => {
      gsap.set(filo, { scaleX: s.progress });
      fasi.forEach((f, k) => f.classList.toggle('raggiunta', s.progress >= k / fasi.length + 0.02));
    },
  });
  gsap.from($$('.gruppo-consegne li', box), { opacity: 0, y: 10, duration: 1, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: $('.consegne', box), start: 'top 85%', once: true } });
});

// ---------------------------------------------------------------- studio: i provini passano, il marchio si apre come una lente
onPage(() => {
  const faro = $('[data-faro]');
  if (!faro || ridotto()) return;
  const provini = $('[data-faro-provini]', faro)!;
  const lente = $('[data-faro-lente]', faro)!;
  const foto = $('[data-faro-foto]', faro)!;
  const titolo = $('.faro-titolo', faro)!;
  const parole = SplitText.create($('[data-faro-parole]', faro)!, { type: 'words' });
  // la foto serve presto: il pin la porta in vista prima del suo lazy load
  (foto as HTMLImageElement).loading = 'eager';

  // la lente è piena quando il foro (la parte piena più interna) copre tutto lo schermo
  const finale = () => (Math.hypot(faro.clientWidth, faro.clientHeight) / 2 / LENTE) * 1.05;
  const maschera = (px: number) => {
    lente.style.setProperty('-webkit-mask-size', `${px}px`);
    lente.style.setProperty('mask-size', `${px}px`);
  };
  const stato = { lente: 0 };
  maschera(0);

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: faro, start: 'top top', end: () => `+=${innerHeight * 3.4}`, pin: true, scrub: 1, invalidateOnRefresh: true },
  })
    // 1. i provini salgono davanti al titolo, dal basso fino a uscire in alto
    .fromTo(provini, { y: () => faro.clientHeight * 1.05 }, { y: () => -provini.offsetHeight, duration: 0.55 }, 0)
    .to(titolo, { opacity: 0.15, duration: 0.2 }, 0.3)
    // 2. il marchio si apre come una lente fino a riempire lo schermo
    .fromTo(stato, { lente: 0 }, { lente: () => finale(), duration: 0.45, ease: 'power2.in', onUpdate: () => maschera(stato.lente) }, 0.28)
    .fromTo(foto, { scale: 1.5 }, { scale: 1, duration: 0.45, ease: 'power2.out' }, 0.28)
    // 3. il manifesto si accende parola per parola
    .fromTo(parole.words, { opacity: 0 }, { opacity: 1, duration: 0.08, stagger: 0.14 / parole.words.length }, 0.72)
    .to({}, { duration: 0.06 });

  gsap.from('.fatti > div', { opacity: 0, y: 24, duration: 1.2, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: '.fatti', start: 'top 88%', once: true } });
  gsap.from('.clienti li', { opacity: 0, y: 12, duration: 1, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: '.clienti', start: 'top 90%', once: true } });
  return () => { tl.scrollTrigger?.kill(); parole.revert(); lente.style.removeProperty('-webkit-mask-size'); lente.style.removeProperty('mask-size'); };
});
