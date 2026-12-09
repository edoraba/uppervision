// Lab 3, Cornice. La cornice resta ferma e i lavori ci passano dentro mentre
// si scende; ai lati scorrono i provini già visti e i prossimi. Il marchio di
// Uppervision fa da obiettivo all'apertura. Idee portate dai sorgenti
// CodegridPro (slider a scorrimento, carte sovrapposte, menu a tende,
// otturatore tra le pagine), riscritte per questo lab.
// Un solo orologio: Lenis gira sul ticker di GSAP.
import { LAVORI, src } from './lavori.js';
import { marchioSVG, FORO } from './marchio.js';
import { creaOtturatore, collegaUscite } from './otturatore.js';

const { gsap, ScrollTrigger, SplitText, CustomEase, Flip } = window;
gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase, Flip);
CustomEase.create('cornice', 'M0,0 C0.62,0 0.12,1 1,1');

const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const puntatore = matchMedia('(hover: hover) and (pointer: fine)').matches;
const due = (n) => String(n).padStart(2, '0');
const limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const attesa = (ms) => new Promise((r) => setTimeout(r, ms));

// si torna da una pagina lavoro con cornice.html#lavori: niente apertura col marchio
const ritorno = location.hash === '#lavori';
history.scrollRestoration = 'manual';
if (!ritorno) scrollTo(0, 0);

const otturatore = creaOtturatore({ chiuso: ritorno });
collegaUscite(otturatore);

// ---------------------------------------------------------------- scorrimento
let lenis = null;
if (!ridotto) {
  const { default: Lenis } = await import('./vendor/lenis.mjs');
  lenis = new Lenis({ lerp: 0.085 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  if (!ritorno) lenis.stop();
}
function vai(id, subito = false) {
  const meta = id.length > 1 ? $(id) : 0;
  if (meta === null) return;
  lenis?.resize(); // dopo il pin la pagina è più alta di quanto Lenis ricordi
  if (lenis) lenis.scrollTo(meta || 0, subito ? { immediate: true, force: true } : { duration: 1.8 });
  else if (meta) meta.scrollIntoView();
  else scrollTo(0, 0);
}

// ---------------------------------------------------------------- contenuti

// tre lavori: apre la casa nel verde, chiude la residenza che si allarga a tutto schermo
const SALA_K = [1, 6, 3];
const SALA = SALA_K.map((k) => LAVORI[k]);
const N = SALA.length;
const lastre = SALA.map((l, k) => {
  const d = document.createElement('div');
  d.className = 'lastra';
  const im = new Image();
  im.alt = `${l.titolo}, ${l.luogo}`;
  im.decoding = 'async';
  im.dataset.src = src(l, 2400);
  if (k < 2) im.src = im.dataset.src;
  d.append(im);
  $('[data-lastre]').append(d);
  return d;
});
const caricaTutte = () => lastre.forEach((d) => { const im = d.firstChild; if (!im.getAttribute('src')) im.src = im.dataset.src; });

const passate = [];
const prossime = [];
SALA.forEach((l, k) => {
  for (const [box, lista] of [[$('[data-passate]'), passate], [$('[data-prossime]'), prossime]]) {
    const m = document.createElement('div');
    m.className = 'miniatura';
    m.innerHTML = `<img src="${src(l, 600)}" alt="" decoding="async" />`;
    m.addEventListener('click', () => vaiA(k));
    box.append(m);
    lista.push(m);
  }
});

const titolo = $('[data-titolo]');
const meta = $('[data-meta]');
const numero = $('[data-n]');
const barra = $('[data-barra]');
const vedi = $('[data-vedi]');
const tacche = $$('.mirino i');
const VERSI = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
$('[data-tot]').textContent = `/ ${due(N)}`;
titolo.textContent = SALA[0].titolo;
meta.textContent = `${SALA[0].servizio}, ${SALA[0].luogo}`;
vedi.href = `lavoro.html?k=${SALA_K[0]}`;

const provini = (() => {
  const ul = $('[data-provini]');
  ul.innerHTML = LAVORI.map((l, k) => `
    <li><a class="provino" href="lavoro.html?k=${k}" data-k="${k}" aria-label="${l.titolo}, apri">
      <div class="foto" data-flip-id="p${k}"><img src="${src(l, 900)}" alt="" loading="lazy" decoding="async" /></div>
      <p class="t">${l.titolo}<span>${due(k + 1)}</span></p>
      <p class="s">${l.servizio}, ${l.luogo}</p>
    </a></li>`).join('');
  return $$('.provino', ul);
})();

const CARTE = [
  { titolo: 'Riprese aeree <em>e video</em>', foto: 'laguna', desc: 'Film, spot e contenuti per marchi, eventi e territorio, dal cielo e da terra.', voci: ['Film e spot', 'Eventi', 'Territorio'] },
  { titolo: 'Fotografia <em>di architettura</em>', foto: 'villa', desc: 'Edifici, interni e paesaggio, con l’occhio di chi li progetta.', voci: ['Architettura', 'Immobiliare', 'Yachting'] },
  { titolo: 'Fotogrammetria <em>e topografia</em>', foto: 'fiumeOrto', desc: 'Ortofoto, modelli 3D e misure prese dalle immagini, pronte per il progetto.', voci: ['Ortofoto', 'Modelli 3D', 'Volumi'] },
  { titolo: 'Rilievi <em>laser scanner</em>', foto: 'cascina', desc: 'Nuvole di punti di edifici e impianti, con il Leica BLK360.', voci: ['Nuvole di punti', 'Piante e sezioni', 'Stato di fatto'] },
  { titolo: 'Ispezioni <em>e monitoraggio</em>', foto: 'capannoni', desc: 'Coperture, facciate e infrastrutture controllate da vicino, senza ponteggi.', voci: ['Coperture', 'Facciate', 'Impianti'] },
];
$('[data-mazzo]').innerHTML = CARTE.map((c, k) => `
  <article class="carta">
    <div class="faccia">
      <div class="foto"><img src="${src({ foto: c.foto }, 1600)}" alt="" loading="lazy" decoding="async" /></div>
      <div class="testo">
        <p class="num">${due(k + 1)}</p>
        <h3>${c.titolo}</h3>
        <p class="desc">${c.desc}</p>
        <ul>${c.voci.map((v) => `<li>${v}</li>`).join('')}</ul>
      </div>
    </div>
  </article>`).join('');

const VOCI = [
  ['Lavori', 'Dodici luoghi, dal cielo e da terra', '#lavori', 'landArt'],
  ['Servizi', 'Cinque modi di guardare un luogo', '#servizi', 'fiumeOrto'],
  ['Studio', 'Architetti e piloti, dal 2010', '#studio', 'villa'],
  ['Contatti', 'Raccontateci il luogo', '#contatti', 'laguna'],
];
$('[data-menu-voci]').innerHTML = VOCI.map(([t, s, h, f], k) => `
  <li class="menu-voce"><a class="griglia" href="${h}">
    <span class="n">${due(k + 1)}</span>
    <span class="media"><img src="${src({ foto: f }, 900)}" alt="" loading="lazy" decoding="async" /></span>
    <span class="copia"><small>${s}</small><b>${t}</b></span>
  </a></li>`).join('');

$('[data-disegno]').innerHTML = marchioSVG({ tratto: '#141413' });

// ---------------------------------------------------------------- didascalia
let splitTitolo = null;
let giro = 0;
function animaTitolo(verso = 1) {
  splitTitolo?.revert();
  splitTitolo = SplitText.create(titolo, { type: 'words,chars', mask: 'words' });
  return gsap.timeline()
    .from(splitTitolo.chars, { yPercent: 110 * verso, duration: 1.15, ease: 'expo.out', stagger: 0.016 }, 0)
    .fromTo(meta, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 1, ease: 'expo.out' }, 0.15);
}
function scrivi(l, verso) {
  const io = ++giro;
  const metti = () => {
    if (io !== giro) return;
    splitTitolo?.revert();
    splitTitolo = null;
    titolo.textContent = l.titolo;
    meta.textContent = `${l.servizio}, ${l.luogo}`;
    if (!ridotto) animaTitolo(verso);
  };
  if (ridotto || !splitTitolo) return metti();
  gsap.to(meta, { opacity: 0, duration: 0.3 });
  gsap.to(splitTitolo.chars, { yPercent: -110 * verso, duration: 0.4, ease: 'power3.in', stagger: 0.008, onComplete: metti });
}
function ruota(el, testo, verso) {
  const vecchio = el.lastElementChild;
  if (ridotto) { vecchio.textContent = testo; return; }
  const nuovo = document.createElement('b');
  nuovo.textContent = testo;
  el.append(nuovo);
  gsap.fromTo(nuovo, { yPercent: 100 * verso }, { yPercent: 0, duration: 1.1, ease: 'expo.out' });
  gsap.to(vecchio, { yPercent: -100 * verso, duration: 1.1, ease: 'expo.out', onComplete: () => vecchio.remove() });
}
function stringi() {
  if (ridotto) return;
  gsap.fromTo(tacche, { x: (k) => VERSI[k][0] * 16, y: (k) => VERSI[k][1] * 16 }, { x: 0, y: 0, duration: 1.3, ease: 'expo.out', overwrite: 'auto' });
}

// ---------------------------------------------------------------- la sala: misure e disegno
const sala = $('.sala');
const soglia = $('[data-soglia]');
const misura = $('[data-misura]');
const guida = $('[data-guida]');
let L = null;
function disponi() {
  const vw = document.documentElement.clientWidth;
  const alto = sala.clientHeight;
  const m = misura.offsetWidth;
  const sotto = misura.offsetHeight;
  const testa = misura.offsetTop;
  const H = alto - testa - sotto;
  const didascalia = $('[data-dida]').offsetHeight;
  const largo = vw > 820;
  let w = largo ? Math.min(vw * 0.54, H * 1.5) : vw - 2 * m;
  let h = largo ? Math.min(H, w / 1.5) : H;
  w = Math.round(w);
  h = Math.round(h);
  const x = Math.round((vw - w) / 2);
  // su schermo largo cornice e didascalia stanno al centro, insieme, sotto la testa
  const y = Math.round(largo ? testa + Math.max(0, (alto - testa - h - didascalia) / 2) : testa);
  const th = Math.round(h * 0.24);
  const tw = Math.round(th * 1.5);
  const gap = 12;
  const area = Math.max(0, x - 16) + gap;
  for (const [k, v] of Object.entries({ fx: x, fy: y, fw: w, fh: h, area, tw, th })) sala.style.setProperty(`--${k}`, `${v}px`);
  const vh = innerHeight;
  const muovi = vh * 0.75;
  const ferma = vh * 0.25;
  L = { largo, area, tw, spazio: tw + gap, muovi, ferma, passo: muovi + ferma, scorre: (N - 1) * (muovi + ferma), apri: vh * 1.6 };
  L.totale = L.scorre + L.apri;
}

// sp: posizione continua nella sequenza, 0 = primo lavoro, N - 1 = ultimo
let i = 0;
function mostraA(sp) {
  lastre.forEach((d, k) => {
    const off = k - sp;
    const vis = Math.abs(off) < 1;
    d.style.visibility = vis ? 'visible' : 'hidden';
    if (!vis) return;
    d.style.transform = `translate3d(${off * 100}%,0,0)`;
    const e = limita(off);
    d.firstChild.style.transform = ridotto ? '' : `scale(${1 + 0.2 * e}) rotate(${2.5 * e}deg)`;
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
    scrivi(SALA[i], verso);
    ruota(numero, due(i + 1), verso);
    vedi.href = `lavoro.html?k=${SALA_K[i]}`;
    stringi();
  }
}

// ---------------------------------------------------------------- la sala: scroll
const morbida = gsap.parseEase('power2.inOut');
let stSala = null;
let apertura = null;
const parole = ridotto ? [] : SplitText.create($('[data-frase]'), { type: 'words', mask: 'words' }).words;
const quadro = $('[data-quadro]');
const bordi = () => {
  const s = sala.getBoundingClientRect();
  const r = guida.getBoundingClientRect();
  return `inset(${r.top - s.top}px ${s.right - r.right}px ${s.bottom - r.bottom}px ${r.left - s.left}px)`;
};
// la cornice si apre: dalla foto incorniciata a tutto schermo, poi la frase
function costruisciApertura() {
  const p = apertura ? apertura.progress() : 0;
  apertura?.revert();
  apertura = gsap.timeline({ paused: true, defaults: { ease: 'none' } })
    .fromTo(quadro, { clipPath: bordi() }, { clipPath: 'inset(0px 0px 0px 0px)', duration: 1, ease: 'power2.inOut' }, 0)
    .fromTo('[data-vista]', { scale: 1.14 }, { scale: 1, duration: 1, ease: 'power2.inOut' }, 0)
    .fromTo(['.mirino', '[data-passate]', '[data-prossime]'], { opacity: 1 }, { opacity: 0, duration: 0.15 }, 0)
    .fromTo('[data-dida]', { opacity: 1, y: 0 }, { opacity: 0, y: 30, duration: 0.3 }, 0)
    .fromTo('[data-velo]', { opacity: 0 }, { opacity: 1, duration: 0.5 }, 0.45)
    .fromTo(parole, { yPercent: 110 }, { yPercent: 0, duration: 0.5, stagger: 0.04, ease: 'power3.out' }, 0.55)
    .to({}, { duration: 0.35 });
  apertura.progress(p);
}
function daScroll(s) {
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
}
function vaiA(k) {
  if (!stSala) {
    mostraA((k + N) % N);
    return;
  }
  const y = k >= N ? stSala.end : stSala.start + Math.max(0, k) * L.passo;
  if (lenis) lenis.scrollTo(y, { duration: 1.4 });
  else scrollTo(0, y);
}

disponi();
if (ridotto) {
  addEventListener('resize', () => { disponi(); mostraA(i); });
} else {
  ScrollTrigger.addEventListener('refreshInit', disponi);
  ScrollTrigger.addEventListener('refresh', () => {
    costruisciApertura();
    if (stSala) daScroll(Math.max(0, stSala.scroll() - stSala.start));
  });
  stSala = ScrollTrigger.create({
    trigger: sala,
    start: 'top top',
    end: () => `+=${L.totale}`,
    pin: true,
    invalidateOnRefresh: true,
    onUpdate: (st) => daScroll(Math.max(0, st.scroll() - st.start)),
  });
  costruisciApertura();
}
mostraA(0);

$('.guida .prec').addEventListener('click', () => vaiA(i - 1));
$('.guida .succ').addEventListener('click', () => vaiA(i + 1));
function diLato(el, fn) {
  let x0 = null;
  let y0 = 0;
  el.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    const dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) fn(dx < 0 ? 1 : -1);
  }, { passive: true });
}
diLato(guida, (v) => vaiA(i + v));

// cursore: solo con il mouse, solo sulla foto
const cursore = $('[data-cursore]');
let nascondiCursore = () => {};
if (puntatore && !ridotto) {
  document.documentElement.classList.add('ha-cursore');
  gsap.set(cursore, { scale: 0, opacity: 1 });
  const vx = gsap.quickTo(cursore, 'x', { duration: 0.55, ease: 'power3' });
  const vy = gsap.quickTo(cursore, 'y', { duration: 0.55, ease: 'power3' });
  addEventListener('pointermove', (e) => { vx(e.clientX); vy(e.clientY); });
  nascondiCursore = () => gsap.to(cursore, { scale: 0, duration: 0.4, ease: 'power3.out', overwrite: 'auto' });
  guida.addEventListener('pointerenter', () => gsap.to(cursore, { scale: 1, duration: 0.6, ease: 'expo.out', overwrite: 'auto' }));
  guida.addEventListener('pointerleave', nascondiCursore);
  $('.guida .prec').addEventListener('pointerenter', () => { cursore.textContent = 'Indietro'; });
  $('.guida .succ').addEventListener('pointerenter', () => { cursore.textContent = 'Avanti'; });
}

// ---------------------------------------------------------------- il visore
const visore = $('[data-visore]');
const vQuadro = $('[data-v-quadro]');
const vFondo = $('.visore .fondo');
const vBarra = $('.visore .barra');
const vDida = $('[data-v-dida]');
let vi = -1;
let ultimoFuoco = null;

function riempi(k) {
  const l = LAVORI[k];
  $('[data-v-titolo]').textContent = l.titolo;
  $('[data-v-meta]').textContent = `${l.servizio}, ${l.luogo}`;
  $('[data-v-conta]').textContent = `${due(k + 1)} / ${due(LAVORI.length)}`;
  $('[data-v-vedi]').href = `lavoro.html?k=${k}`;
}
function immagine(k, piccola) {
  const im = new Image();
  im.alt = LAVORI[k].titolo;
  const grande = src(LAVORI[k], 2400);
  im.src = piccola || grande;
  if (piccola) {
    const g = new Image();
    g.src = grande;
    g.decode().then(() => { im.src = grande; }).catch(() => {});
  }
  vQuadro.insertBefore(im, vQuadro.querySelector('button'));
  return im;
}
function apri(k) {
  const foto = $('.foto', provini[k]);
  const piccola = $('img', foto);
  ultimoFuoco = provini[k];
  vi = k;
  riempi(k);
  $$('img', vQuadro).forEach((x) => x.remove());
  immagine(k, piccola.currentSrc || piccola.src);
  lenis?.stop();
  const stato = Flip.getState(foto);
  visore.classList.add('aperto');
  $('[data-chiudi]').focus({ preventScroll: true });
  if (ridotto) { gsap.set([vFondo, vBarra, vDida], { opacity: 1 }); return; }
  vQuadro.dataset.flipId = foto.dataset.flipId;
  foto.style.visibility = 'hidden';
  Flip.from(stato, { targets: vQuadro, duration: 1.25, ease: 'cornice', absolute: true });
  gsap.to(vFondo, { opacity: 1, duration: 0.8, ease: 'power2.out' });
  gsap.fromTo([vBarra, vDida], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1, ease: 'expo.out', delay: 0.75, stagger: 0.08 });
}
function chiudi() {
  if (vi < 0) return;
  const foto = $('.foto', provini[vi]);
  const fine = () => {
    visore.classList.remove('aperto');
    foto.style.visibility = '';
    gsap.set(vQuadro, { clearProps: 'all' });
    gsap.set([vFondo, vBarra, vDida], { opacity: 0 });
    vi = -1;
    lenis?.start();
    ultimoFuoco?.focus({ preventScroll: true });
  };
  if (ridotto) return fine();
  const r = foto.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) {
    if (lenis) lenis.scrollTo(foto, { immediate: true, force: true, offset: -innerHeight * 0.3 });
    else foto.scrollIntoView({ block: 'center' });
  }
  gsap.to([vBarra, vDida], { opacity: 0, duration: 0.3 });
  gsap.to(vFondo, { opacity: 0, duration: 0.8, delay: 0.3, ease: 'power2.inOut' });
  Flip.fit(vQuadro, foto, { duration: 1.05, ease: 'cornice', absolute: true, onComplete: fine });
}
function sfoglia(verso) {
  $('.foto', provini[vi]).style.visibility = '';
  vi = (vi + verso + LAVORI.length) % LAVORI.length;
  ultimoFuoco = provini[vi];
  if (!ridotto) $('.foto', provini[vi]).style.visibility = 'hidden';
  riempi(vi);
  const vecchie = $$('img', vQuadro);
  const nuova = immagine(vi);
  if (ridotto) { vecchie.forEach((x) => x.remove()); return; }
  gsap.fromTo(nuova,
    { clipPath: verso > 0 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)', scale: 1.2, xPercent: 10 * verso },
    { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, xPercent: 0, duration: 1.3, ease: 'cornice', onComplete: () => vecchie.forEach((x) => x.remove()) });
}
provini.forEach((a, k) => a.addEventListener('click', (e) => { e.preventDefault(); apri(k); }));
$('[data-chiudi]').addEventListener('click', chiudi);
$('.v-quadro .prec').addEventListener('click', () => sfoglia(-1));
$('.v-quadro .succ').addEventListener('click', () => sfoglia(1));
diLato(vQuadro, sfoglia);

// ---------------------------------------------------------------- il menu: due tende dai lati
const menu = $('[data-menu]');
const bottoneMenu = $('[data-apri-menu]');
const voci = $$('.menu-voce', menu);
const pezziVoci = { media: voci.map((v) => $('.media', v)), testi: voci.flatMap((v) => [$('.n', v), $('.copia', v)]) };
const PIENO = 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)';
const DA_SINISTRA = 'polygon(0% 0%, 0% 100%, 100% 100%, 100% 0%)';
const CENTRO = 'polygon(50% 50%, 50% 50%, 50% 50%, 50% 50%)';
const SINISTRA_CHIUSO = 'polygon(0% 0%, 0% 100%, 0% 100%, 0% 0%)';
let menuAperto = false;
let menuChiude = false;
let dopoMenu = null;
const tlMenu = gsap.timeline({
  paused: true,
  onReverseComplete: () => {
    menu.classList.remove('aperto');
    document.documentElement.classList.remove('menu-aperto');
    $('.scorre', menu).scrollTop = 0;
    menuChiude = false;
    $('.testa').classList.toggle('piena', !ridotto && scrollY > innerHeight * 0.6);
    if (vi < 0) lenis?.start();
    dopoMenu?.();
    dopoMenu = null;
  },
})
  .to($$('.tenda-1 i', menu), { clipPath: PIENO, duration: 0.75, ease: 'power3.inOut' }, 0)
  .to($$('.tenda-2 i', menu), { clipPath: PIENO, duration: 0.75, ease: 'power3.inOut' }, 0.3);
const etichetta = (t) => $$('[data-etichetta-menu]').forEach((s) => { s.textContent = t; });

function apriMenu() {
  if (menuAperto || menuChiude || $('.carica')) return;
  menuAperto = true;
  menu.classList.add('aperto');
  document.documentElement.classList.add('menu-aperto');
  $('.testa').classList.remove('via');
  lenis?.stop();
  nascondiCursore();
  etichetta('Chiudi');
  bottoneMenu.setAttribute('aria-expanded', 'true');
  if (ridotto) {
    tlMenu.progress(1);
    gsap.set([...pezziVoci.media, ...pezziVoci.testi], { clipPath: PIENO });
    gsap.set('.piede-menu', { opacity: 1 });
    return;
  }
  tlMenu.timeScale(1).play();
  voci.forEach((v, k) => {
    const d = 0.75 + k * 0.1;
    gsap.to($('.media', v), { clipPath: PIENO, duration: 1.2, delay: d, ease: 'power3.inOut', overwrite: true });
    gsap.to([$('.n', v), $('.copia', v)], { clipPath: DA_SINISTRA, duration: 0.6, delay: d + 0.15, stagger: 0.05, ease: 'power3.inOut', overwrite: true });
  });
  gsap.to('.piede-menu', { opacity: 1, duration: 0.8, delay: 0.75 + voci.length * 0.1 + 0.3, overwrite: true });
}
function chiudiMenu(poi) {
  if (!menuAperto || menuChiude) return;
  menuAperto = false;
  menuChiude = true;
  dopoMenu = poi || null;
  etichetta('Menu');
  bottoneMenu.setAttribute('aria-expanded', 'false');
  if (ridotto) {
    gsap.set(pezziVoci.media, { clipPath: CENTRO });
    gsap.set(pezziVoci.testi, { clipPath: SINISTRA_CHIUSO });
    gsap.set('.piede-menu', { opacity: 0 });
    tlMenu.progress(0);
    tlMenu.eventCallback('onReverseComplete')();
    return;
  }
  gsap.to(pezziVoci.media, { clipPath: CENTRO, duration: 0.45, ease: 'power3.inOut', overwrite: true });
  gsap.to(pezziVoci.testi, { clipPath: SINISTRA_CHIUSO, duration: 0.45, ease: 'power3.inOut', overwrite: true });
  gsap.to('.piede-menu', { opacity: 0, duration: 0.3, overwrite: true });
  gsap.delayedCall(0.25, () => tlMenu.timeScale(1.3).reverse());
}
bottoneMenu.addEventListener('click', () => (menuAperto ? chiudiMenu(() => bottoneMenu.focus({ preventScroll: true })) : apriMenu()));

// i link interni: dal menu si salta sotto la tenda e la tenda si riapre sulla sezione
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  const id = a.getAttribute('href');
  if (menuAperto) {
    lenis?.start();
    vai(id, true);
    chiudiMenu();
  } else {
    vai(id);
  }
});

addEventListener('keydown', (e) => {
  if (menuAperto) {
    if (e.key === 'Escape') chiudiMenu(() => bottoneMenu.focus({ preventScroll: true }));
    return;
  }
  if (vi >= 0) {
    if (e.key === 'Escape') chiudi();
    if (e.key === 'ArrowLeft') sfoglia(-1);
    if (e.key === 'ArrowRight') sfoglia(1);
    return;
  }
  const inSala = stSala ? stSala.isActive || scrollY < 10 : scrollY < innerHeight * 0.5;
  if (!inSala) return;
  if (e.key === 'ArrowLeft') vaiA(i - 1);
  if (e.key === 'ArrowRight') vaiA(i + 1);
});

// ---------------------------------------------------------------- caratteri pronti
await Promise.race([
  Promise.all([document.fonts.load('300 40px Switzer'), document.fonts.load('italic 40px "Instrument Serif"')]),
  attesa(3000),
]);

// ---------------------------------------------------------------- movimento legato allo scroll
if (!ridotto) {
  // la testa sparisce quando si scende e torna quando si risale
  const testa = $('.testa');
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (st) => {
      if (menuAperto || menuChiude) return;
      testa.classList.toggle('via', st.scroll() > 80 && st.direction > 0);
      testa.classList.toggle('piena', st.scroll() > innerHeight * 0.6);
    },
  });

  // titoli che salgono riga per riga
  $$('[data-righe]').forEach((el) => {
    const s = SplitText.create(el, { type: 'lines', mask: 'lines' });
    gsap.from(s.lines, { yPercent: 105, duration: 1.4, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: el, start: 'top 86%', once: true } });
  });

  // provini: la foto sale dentro il suo riquadro
  const parti = (p) => [$('.t', p), $('.s', p)];
  gsap.set(provini.map((p) => $('.foto', p)), { clipPath: 'inset(100% 0% 0% 0%)' });
  gsap.set(provini.map((p) => $('img', p)), { scale: 1.3 });
  gsap.set(provini.flatMap(parti), { opacity: 0, y: 14 });
  ScrollTrigger.batch(provini, {
    start: 'top 90%',
    once: true,
    onEnter: (g) => {
      gsap.to(g.map((p) => $('.foto', p)), { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.out', stagger: 0.09, clearProps: 'clipPath' });
      gsap.to(g.map((p) => $('img', p)), { scale: 1, duration: 1.9, ease: 'expo.out', stagger: 0.09, clearProps: 'transform' });
      gsap.to(g.flatMap(parti), { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.04, delay: 0.25 });
    },
  });

  // servizi: un mazzo. Ogni carta si ferma in alto, quelle sotto si rimpiccioliscono e lasciano il bordo
  const carte = $$('.carta');
  const cima = () => getComputedStyle(carte[0]).top;
  carte.forEach((c, k) => {
    gsap.fromTo($('.foto img', c), { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: () => `top ${cima()}`, scrub: true, invalidateOnRefresh: true } });
    const prof = carte.length - 1 - k;
    if (!prof) return;
    const st = { trigger: c, start: () => `top ${cima()}`, endTrigger: carte.at(-1), end: () => `top ${cima()}`, scrub: true, invalidateOnRefresh: true };
    gsap.to(c, { scale: 1 - 0.06 * prof, y: -18 * prof, ease: 'none', scrollTrigger: { ...st } });
    gsap.to($('.faccia', c), { opacity: 0, ease: 'none', scrollTrigger: { ...st } });
  });

  // studio: le parole si accendono mentre si legge
  const pm = SplitText.create('[data-scrub]', { type: 'words' }).words;
  gsap.fromTo(pm, { opacity: 0.14 }, { opacity: 1, stagger: 0.08, ease: 'none', scrollTrigger: { trigger: '[data-scrub]', start: 'top 82%', end: 'bottom 48%', scrub: true } });
  gsap.from('.fatti > div', { opacity: 0, y: 24, duration: 1.2, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: '.fatti', start: 'top 88%', once: true } });

  // piede: il marchio disegnato mette a fuoco, gli anelli girano in versi opposti
  const dI = $$('[data-disegno] .interno');
  const dE = $$('[data-disegno] .esterno');
  gsap.set([...dI, ...dE], { svgOrigin: '0 0' });
  gsap.timeline({ scrollTrigger: { trigger: '.piede', start: 'top bottom', end: 'bottom bottom', scrub: 1 } })
    .fromTo(dI, { rotation: -150 }, { rotation: 0, ease: 'none' }, 0)
    .fromTo(dE, { rotation: 150 }, { rotation: 0, ease: 'none' }, 0);
}

// ---------------------------------------------------------------- apertura
const carica = $('.carica');
const obiettivo = $('[data-obiettivo]');
obiettivo.innerHTML = marchioSVG();
const pronto = Promise.race([lastre[0].firstChild.decode().catch(() => {}), attesa(5000)]);

function intro() {
  return gsap.timeline()
    .fromTo('[data-lastre]', { scale: 1.4 }, { scale: 1, duration: 2.4, ease: 'expo.out' }, 0)
    .from('.testa > *', { yPercent: -80, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.08 }, 0.3)
    .add(animaTitolo(1), 0.35)
    .from(['.dida .conta', '.dida .vedi'], { opacity: 0, y: 10, duration: 1, ease: 'expo.out', stagger: 0.1 }, 0.5)
    .fromTo(tacche, { x: (k) => VERSI[k][0] * 40, y: (k) => VERSI[k][1] * 40, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: 1.6, ease: 'expo.out' }, 0.3)
    .from('.dida .avanza', { scaleX: 0, transformOrigin: 'left center', duration: 1.6, ease: 'expo.out' }, 0.3)
    .from('.miniatura img', { yPercent: 105, duration: 1.4, ease: 'expo.out', stagger: 0.03 }, 0.55)
    .from('.soglia > *', { opacity: 0, y: 16, duration: 1.2, ease: 'expo.out', stagger: 0.12 }, 0.6)
    .add(() => gsap.fromTo('[data-scorri]', { yPercent: -100 }, { yPercent: 100, duration: 1.5, ease: 'power2.inOut', repeat: -1, repeatDelay: 0.5 }), 1.4)
    .add(caricaTutte, 1.3);
}

if (ritorno) {
  // dall'otturatore chiuso all'indice dei lavori, senza rifare l'apertura
  carica.remove();
  caricaTutte();
  ScrollTrigger.refresh();
  vai('#lavori', true);
  if (!lenis) $('#lavori').scrollIntoView();
  history.replaceState(null, '', location.pathname);
  await attesa(120);
  otturatore.apri();
} else if (ridotto) {
  await pronto;
  gsap.to(carica, { opacity: 0, duration: 0.4, onComplete: () => carica.remove() });
  caricaTutte();
} else {
  const pezzi = $$('.pezzo', obiettivo);
  const interni = $$('.pezzo.interno', obiettivo);
  const esterni = $$('.pezzo.esterno', obiettivo);
  const num = $('[data-num]');
  const conta = { v: 0 };
  const scriviNum = () => { num.textContent = Math.round(conta.v); };
  gsap.set(pezzi, { svgOrigin: '0 0' });

  // 1. i sei pezzi del marchio ruotano al loro posto
  const montaggio = gsap.timeline()
    .fromTo(pezzi, { opacity: 0, rotation: (k, el) => (el.classList.contains('interno') ? -90 : 90) },
      { opacity: 1, rotation: 0, duration: 1.5, ease: 'expo.out', stagger: 0.08 }, 0.1)
    .to(conta, { v: 84, duration: 1.7, ease: 'power2.out', onUpdate: scriviNum }, 0);
  await Promise.all([pronto, montaggio.then()]);

  // 2. il foro del marchio si apre sul primo lavoro, poi l'obiettivo passa oltre lo schermo
  const foroPx = obiettivo.offsetWidth * FORO;
  const oltre = (Math.hypot(innerWidth, innerHeight) / 2 + 80) / foroPx;
  const a = { f: 0, k: 1 };
  const aggiorna = () => {
    gsap.set(obiettivo, { scale: a.k });
    carica.style.setProperty('--foro', `${foroPx * a.f * a.k}px`);
  };
  gsap.timeline()
    .to(conta, { v: 100, duration: 0.6, ease: 'power2.out', onUpdate: scriviNum }, 0)
    .to(['[data-num]', '.carica .nota'], { opacity: 0, duration: 0.4 }, 0.55)
    .to(a, { f: 1, duration: 0.6, ease: 'power2.inOut', onUpdate: aggiorna }, 0.45)
    .to(interni, { rotation: 40, duration: 1.6, ease: 'expo.in' }, 1.05)
    .to(esterni, { rotation: -40, duration: 1.6, ease: 'expo.in' }, 1.05)
    .to(a, { k: oltre, duration: 1.6, ease: 'expo.in', onUpdate: aggiorna }, 1.05)
    .add(intro(), 2.15)
    .add(() => { carica.remove(); lenis?.start(); ScrollTrigger.refresh(); }, 2.65);
}
