/**
 * La sala della home: tre lavori passano nella cornice mentre si scende, i
 * provini ai lati scorrono con loro, poi la cornice si apre a tutto schermo e
 * sale la frase. Idea portata dallo slider a scorrimento di CodegridPro
 * (oryzo), riscritta: un pin solo, misure ricalcolate al refresh, percorso
 * ridotto senza pin.
 */
import { gsap, ScrollTrigger, SplitText, $, $$, due, limita, onPage, puntatore, ridotto, scorrimento } from '../motore';

interface Voce { titolo: string; meta: string; href: string }
const VERSI = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;

/** L'apertura della home chiede alla sala la sua entrata. */
export let entrataSala: () => gsap.core.Timeline = () => gsap.timeline();

onPage(() => {
  const sala = $('[data-sala]');
  if (!sala) return;
  const lavori: Voce[] = JSON.parse(sala.dataset.voci ?? '[]');
  const N = lavori.length;
  const lastre = $$('.lastra', sala);
  const passate = $$('[data-lato="passate"] .miniatura', sala);
  const prossime = $$('[data-lato="prossime"] .miniatura', sala);
  const titolo = $('[data-titolo]', sala)!;
  const meta = $('[data-meta]', sala)!;
  const numero = $('[data-n]', sala)!;
  const barra = $('[data-barra]', sala)!;
  const vedi = $<HTMLAnchorElement>('[data-vedi]', sala)!;
  const soglia = $('[data-soglia]', sala)!;
  const misura = $('[data-misura]', sala)!;
  const guida = $('[data-guida]', sala)!;
  const quadro = $('[data-quadro]', sala)!;
  const tacche = $$('.mirino i', sala);
  const piano = ridotto();
  const pulisci: (() => void)[] = [];

  // ------------------------------------------------ didascalia
  let split: SplitText | null = null;
  let giro = 0;
  const animaTitolo = (verso = 1) => {
    split?.revert();
    split = SplitText.create(titolo, { type: 'words,chars', mask: 'words' });
    return gsap.timeline()
      .from(split.chars, { yPercent: 110 * verso, duration: 1.15, ease: 'expo.out', stagger: 0.016 }, 0)
      .fromTo(meta, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 1, ease: 'expo.out' }, 0.15);
  };
  const scrivi = (l: Voce, verso: number) => {
    const io = ++giro;
    const metti = () => {
      if (io !== giro) return;
      split?.revert();
      split = null;
      titolo.textContent = l.titolo;
      meta.textContent = l.meta;
      if (!piano) animaTitolo(verso);
    };
    if (piano || !split) return metti();
    gsap.to(meta, { opacity: 0, duration: 0.3 });
    gsap.to(split.chars, { yPercent: -110 * verso, duration: 0.4, ease: 'power3.in', stagger: 0.008, onComplete: metti });
  };
  const ruota = (testo: string, verso: number) => {
    const vecchio = numero.lastElementChild as HTMLElement;
    if (piano) { vecchio.textContent = testo; return; }
    const nuovo = document.createElement('b');
    nuovo.textContent = testo;
    numero.append(nuovo);
    gsap.fromTo(nuovo, { yPercent: 100 * verso }, { yPercent: 0, duration: 1.1, ease: 'expo.out' });
    gsap.to(vecchio, { yPercent: -100 * verso, duration: 1.1, ease: 'expo.out', onComplete: () => vecchio.remove() });
  };
  const stringi = () => {
    if (piano) return;
    gsap.fromTo(tacche, { x: (k) => VERSI[k]![0] * 16, y: (k) => VERSI[k]![1] * 16 }, { x: 0, y: 0, duration: 1.3, ease: 'expo.out', overwrite: 'auto' });
  };

  // ------------------------------------------------ misure
  let L = { largo: true, area: 0, tw: 0, spazio: 0, muovi: 0, ferma: 0, passo: 1, scorre: 0, apri: 0, totale: 0 };
  const disponi = () => {
    const vw = document.documentElement.clientWidth;
    const alto = sala.clientHeight;
    const m = misura.offsetWidth;
    const sotto = misura.offsetHeight;
    const testa = misura.offsetTop;
    const H = alto - testa - sotto;
    const didascalia = $('[data-dida]', sala)!.offsetHeight;
    const largo = vw > 820;
    let w = largo ? Math.min(vw * 0.54, H * 1.5) : vw - 2 * m;
    let h = largo ? Math.min(H, w / 1.5) : H;
    w = Math.round(w);
    h = Math.round(h);
    const x = Math.round((vw - w) / 2);
    const y = Math.round(largo ? testa + Math.max(0, (alto - testa - h - didascalia) / 2) : testa);
    const th = Math.round(h * 0.24);
    const tw = Math.round(th * 1.5);
    const gap = 12;
    const area = Math.max(0, x - 16) + gap;
    for (const [k, v] of Object.entries({ fx: x, fy: y, fw: w, fh: h, area, tw, th })) sala.style.setProperty(`--${k}`, `${v}px`);
    const vh = innerHeight;
    const muovi = vh * 0.75;
    const ferma = vh * 0.25;
    L = { largo, area, tw, spazio: tw + gap, muovi, ferma, passo: muovi + ferma, scorre: (N - 1) * (muovi + ferma), apri: vh * 1.6, totale: 0 };
    L.totale = L.scorre + L.apri;
  };

  // sp: posizione continua, 0 = primo lavoro, N - 1 = ultimo
  let i = 0;
  const mostraA = (sp: number) => {
    lastre.forEach((d, k) => {
      const off = k - sp;
      const vis = Math.abs(off) < 1;
      d.style.visibility = vis ? 'visible' : 'hidden';
      if (!vis) return;
      d.style.transform = `translate3d(${off * 100}%,0,0)`;
      const e = limita(off);
      (d.firstElementChild as HTMLElement).style.transform = piano ? '' : `scale(${1 + 0.2 * e}) rotate(${2.5 * e}deg)`;
    });
    if (L.largo) {
      passate.forEach((t, k) => { t.style.transform = `translate3d(${L.area + (k - sp) * L.spazio}px,-50%,0)`; });
      prossime.forEach((t, k) => { t.style.transform = `translate3d(${(k - sp) * L.spazio - L.tw}px,-50%,0)`; });
    }
    barra.style.transform = `scaleX(${(sp + 1) / N})`;
    const via = limita(sp * 1.6);
    soglia.style.opacity = String(1 - via);
    soglia.style.transform = `translate3d(${-28 * via}px,0,0)`;
    soglia.style.visibility = sp > 0.62 ? 'hidden' : '';
    const k = Math.round(sp);
    if (k !== i) {
      const verso = k > i ? 1 : -1;
      i = k;
      scrivi(lavori[i]!, verso);
      ruota(due(i + 1), verso);
      // in vetrina (solo la home) i lavori non hanno pagina: il link resta inerte
      if (lavori[i]!.href) vedi.href = lavori[i]!.href; else vedi.removeAttribute('href');
      stringi();
    }
  };

  const cursore = $('[data-cursore]');
  let nascondiCursore = () => {};

  // ------------------------------------------------ scroll
  const morbida = gsap.parseEase('power2.inOut');
  let st: ScrollTrigger | null = null;
  let apertura: gsap.core.Timeline | null = null;
  const parole = piano ? [] : SplitText.create($('[data-frase]', sala)!, { type: 'words', mask: 'words' }).words;
  const bordi = () => {
    const s = sala.getBoundingClientRect();
    const r = guida.getBoundingClientRect();
    return `inset(${r.top - s.top}px ${s.right - r.right}px ${s.bottom - r.bottom}px ${r.left - s.left}px)`;
  };
  // di quanto ogni tacca (alto-sx, alto-dx, basso-sx, basso-dx) deve correre per arrivare all'angolo dello schermo
  const verso = (k: number) => {
    const s = sala.getBoundingClientRect();
    const r = guida.getBoundingClientRect();
    const m = 16;
    return {
      x: k % 2 ? s.right - m - r.right : s.left + m - r.left,
      y: k < 2 ? s.top + m - r.top : s.bottom - m - r.bottom,
    };
  };
  const costruisciApertura = () => {
    const p = apertura ? apertura.progress() : 0;
    apertura?.revert();
    apertura = gsap.timeline({ paused: true, defaults: { ease: 'none' } })
      .fromTo(quadro, { clipPath: bordi() }, { clipPath: 'inset(0px 0px 0px 0px)', duration: 1, ease: 'power2.inOut' }, 0)
      .fromTo($('[data-vista]', sala), { scale: 1.14 }, { scale: 1, duration: 1, ease: 'power2.inOut' }, 0)
      .fromTo($$('[data-lato]', sala), { opacity: 1 }, { opacity: 0, duration: 0.15 }, 0)
      // il mirino si allarga con la cornice fino agli angoli dello schermo: ci si passa attraverso
      // (idea dalla finestra di CodegridPro, jeskojets)
      .fromTo(tacche, { x: 0, y: 0 }, { x: (k) => verso(k).x, y: (k) => verso(k).y, duration: 1, ease: 'power2.inOut' }, 0)
      .fromTo($('.mirino', sala), { opacity: 1 }, { opacity: 0, duration: 0.25 }, 0.75)
      .fromTo($('[data-dida]', sala), { opacity: 1, y: 0 }, { opacity: 0, y: 30, duration: 0.3 }, 0)
      .fromTo($('[data-velo]', sala), { opacity: 0 }, { opacity: 1, duration: 0.5 }, 0.45)
      .fromTo(parole, { yPercent: 110 }, { yPercent: 0, duration: 0.5, stagger: 0.04, ease: 'power3.out' }, 0.55)
      .to({}, { duration: 0.35 });
    apertura.progress(p);
  };
  const daScroll = (s: number) => {
    const k = Math.floor(s / L.passo);
    const sp = Math.min(k + morbida(limita((s - k * L.passo) / L.muovi)), N - 1);
    mostraA(Math.max(0, sp));
    const e = limita((s - L.scorre) / L.apri);
    apertura?.progress(e);
    const aperta = e > 0.01;
    if (aperta !== sala.classList.contains('aperta')) {
      sala.classList.toggle('aperta', aperta);
      if (aperta) nascondiCursore();
    }
  };
  const vaiA = (k: number) => {
    if (!st) { mostraA((k + N) % N); return; }
    const y = k >= N ? st.end : st.start + Math.max(0, k) * L.passo;
    const lenis = scorrimento();
    if (lenis) lenis.scrollTo(y, { duration: 1.4 });
    else scrollTo(0, y);
  };

  disponi();
  if (piano) {
    const ridimensiona = () => { disponi(); mostraA(i); };
    addEventListener('resize', ridimensiona);
    pulisci.push(() => removeEventListener('resize', ridimensiona));
  } else {
    const prima = () => disponi();
    const dopo = () => { costruisciApertura(); if (st) daScroll(Math.max(0, st.scroll() - st.start)); };
    ScrollTrigger.addEventListener('refreshInit', prima);
    ScrollTrigger.addEventListener('refresh', dopo);
    pulisci.push(() => { ScrollTrigger.removeEventListener('refreshInit', prima); ScrollTrigger.removeEventListener('refresh', dopo); });
    st = ScrollTrigger.create({
      trigger: sala,
      start: 'top top',
      end: () => `+=${L.totale}`,
      pin: true,
      invalidateOnRefresh: true,
      onUpdate: (s) => daScroll(Math.max(0, s.scroll() - s.start)),
    });
    costruisciApertura();
  }
  mostraA(0);

  $('.guida .prec', sala)!.addEventListener('click', () => vaiA(i - 1));
  $('.guida .succ', sala)!.addEventListener('click', () => vaiA(i + 1));
  $$<HTMLElement>('[data-vai]', sala).forEach((b) => b.addEventListener('click', () => vaiA(Number(b.dataset.vai))));

  // a dito: un gesto orizzontale sfoglia
  let x0: number | null = null;
  let y0 = 0;
  guida.addEventListener('touchstart', (e) => { x0 = e.touches[0]!.clientX; y0 = e.touches[0]!.clientY; }, { passive: true });
  guida.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0]!.clientX - x0;
    const dy = e.changedTouches[0]!.clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) vaiA(i + (dx < 0 ? 1 : -1));
  }, { passive: true });

  // da tastiera, finché la sala è a schermo
  const tasti = (e: KeyboardEvent) => {
    if (document.documentElement.classList.contains('bloccato')) return;
    const dentro = st ? st.isActive || scrollY < 10 : scrollY < innerHeight * 0.5;
    if (!dentro) return;
    if (e.key === 'ArrowLeft') vaiA(i - 1);
    if (e.key === 'ArrowRight') vaiA(i + 1);
  };
  addEventListener('keydown', tasti);
  pulisci.push(() => removeEventListener('keydown', tasti));

  // etichetta che segue il puntatore sulla foto: si aggiunge al cursore, non lo sostituisce
  if (cursore && puntatore() && !piano) {
    gsap.set(cursore, { scale: 0, opacity: 1 });
    const vx = gsap.quickTo(cursore, 'x', { duration: 0.55, ease: 'power3' });
    const vy = gsap.quickTo(cursore, 'y', { duration: 0.55, ease: 'power3' });
    const segui = (e: PointerEvent) => { vx(e.clientX); vy(e.clientY); };
    addEventListener('pointermove', segui);
    pulisci.push(() => removeEventListener('pointermove', segui));
    nascondiCursore = () => { gsap.to(cursore, { scale: 0, duration: 0.4, ease: 'power3.out', overwrite: 'auto' }); };
    guida.addEventListener('pointerenter', () => { gsap.to(cursore, { scale: 1, duration: 0.6, ease: 'expo.out', overwrite: 'auto' }); });
    guida.addEventListener('pointerleave', nascondiCursore);
    $('.guida .prec', sala)!.addEventListener('pointerenter', () => { cursore.textContent = 'Indietro'; });
    $('.guida .succ', sala)!.addEventListener('pointerenter', () => { cursore.textContent = 'Avanti'; });
  }

  // entrata, chiamata dall'apertura col marchio o dall'otturatore
  entrataSala = () => gsap.timeline()
    .fromTo('[data-lastre]', { scale: 1.4 }, { scale: 1, duration: 2.4, ease: 'expo.out' }, 0)
    .add(animaTitolo(1), 0.35)
    .from(['.dida .conta', '.dida .vedi'], { opacity: 0, y: 10, duration: 1, ease: 'expo.out', stagger: 0.1 }, 0.5)
    .fromTo(tacche, { x: (k) => VERSI[k]![0] * 40, y: (k) => VERSI[k]![1] * 40, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: 1.6, ease: 'expo.out' }, 0.3)
    .from('.dida .avanza', { scaleX: 0, transformOrigin: 'left center', duration: 1.6, ease: 'expo.out' }, 0.3)
    .from('.miniatura img', { yPercent: 105, duration: 1.4, ease: 'expo.out', stagger: 0.03 }, 0.55)
    .from('.soglia > *', { opacity: 0, y: 16, duration: 1.2, ease: 'expo.out', stagger: 0.12 }, 0.6)
    .add(() => { gsap.fromTo('[data-scorri]', { yPercent: -100 }, { yPercent: 100, duration: 1.5, ease: 'power2.inOut', repeat: -1, repeatDelay: 0.5 }); }, 1.4);

  return () => {
    pulisci.forEach((f) => f());
    split?.revert();
    entrataSala = () => gsap.timeline();
  };
});
