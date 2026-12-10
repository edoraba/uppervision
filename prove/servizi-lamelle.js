// A. Lamelle: cinque strisce di foto, la lamella aperta passa da un servizio
// all'altro con lo scorrimento. Idea dal video CodegridPro "Every Project
// Fights for More Space", riscritta: niente layout animato, solo clip-path.
import { SERVIZI, FOTO, wix, due, titolo, ridotto, telefono, cornice, motore, attendi } from './servizi-comune.js';

const sezione = document.querySelector('#servizi');
const lame = document.querySelector('[data-lame]');
cornice(sezione);

lame.innerHTML = SERVIZI.map((s, k) => `
  <a class="lama" href="#" data-k="${k}">
    <div class="lama-foto"><img src="${wix(FOTO[s.foto], 2000)}" alt="" /></div>
    <p class="lama-segno"><span class="num">${due(k + 1)}</span></p>
    <p class="lama-nome" aria-hidden="true">${s.titolo}</p>
    <div class="lama-testo">
      <p class="fam">${s.famiglia}</p>
      <h3>${titolo(s)}</h3>
      <p>${s.descrizione}</p>
      <ul>${s.voci.map((v) => `<li>${v}</li>`).join('')}</ul>
      <span class="vedi">Scopri il servizio <i class="freccia"></i></span>
    </div>
  </a>`).join('');

const voci = [...lame.children].map((el) => ({
  el,
  img: el.querySelector('img'),
  segno: el.querySelector('.lama-segno'),
  nome: el.querySelector('.lama-nome'),
  testo: el.querySelector('.lama-testo'),
}));

const N = voci.length;
const APERTA = 7; // quanto pesa la lamella aperta rispetto a una chiusa
const FESSURA = 6; // px tra una lamella e l'altra
const morbido = (t) => t * t * (3 - 2 * t);
let L = 0; // lato lungo del palco (larghezza o altezza)
let verticale = false;

function misura() {
  verticale = telefono();
  const r = lame.getBoundingClientRect();
  L = verticale ? r.height : r.width;
}

/** p va da 0 a N-1: la lamella aperta, anche a metà strada tra due. */
function disegna(p) {
  const pesi = voci.map((_, i) => 1 + APERTA * morbido(Math.max(0, 1 - Math.abs(p - i))));
  const tot = pesi.reduce((a, b) => a + b, 0);
  const utile = L - FESSURA * (N - 1);
  let da = 0;
  voci.forEach((v, i) => {
    const lungo = (pesi[i] / tot) * utile;
    const a = da + lungo;
    const fine = L - a;
    v.el.style.clipPath = verticale ? `inset(${da}px 0 ${fine}px 0)` : `inset(0 ${fine}px 0 ${da}px)`;
    // la foto resta ferma sotto la fessura, con un filo di parallasse
    const centro = da + lungo / 2 - L / 2;
    const sposta = -centro * 0.18;
    v.img.style.transform = verticale ? `translate3d(0, ${sposta}px, 0) scale(1.12)` : `translate3d(${sposta}px, 0, 0) scale(1.12)`;
    const xy = (n) => (verticale ? `translate3d(0, ${n}px, 0)` : `translate3d(${n}px, 0, 0)`);
    const aperta = morbido(Math.max(0, 1 - Math.abs(p - i)));
    v.segno.style.transform = xy(da);
    v.nome.style.transform = verticale ? `translate3d(0, ${da}px, 0)` : `translate3d(${da}px, 0, 0) rotate(180deg)`;
    v.nome.style.opacity = String(Math.max(0, 1 - aperta * 2.2));
    const t = Math.max(0, (aperta - 0.6) / 0.4);
    v.testo.style.opacity = String(t);
    v.testo.style.transform = verticale ? `translate3d(0, ${a - L + (1 - t) * 24}px, 0)` : `translate3d(${da}px, ${(1 - t) * 24}px, 0)`;
    v.testo.style.visibility = t > 0 ? 'visible' : 'hidden';
    v.el.tabIndex = t > 0.5 ? 0 : -1;
    da = a + FESSURA;
  });
}

await attendi();
const lenis = await motore();
const { gsap, ScrollTrigger } = window;

if (ridotto) {
  voci.forEach((v) => { v.el.style.clipPath = ''; v.testo.style.opacity = '1'; });
} else {
  misura();
  const stato = { p: 0 };
  disegna(0);
  const st = ScrollTrigger.create({
    trigger: '[data-palco]',
    start: 'top top',
    end: () => `+=${innerHeight * 3.2}`,
    pin: true,
    invalidateOnRefresh: true,
    snap: { snapTo: 1 / (N - 1), duration: { min: 0.3, max: 0.9 }, delay: 0.08, ease: 'power2.inOut' },
    onRefresh: () => { misura(); disegna(stato.p); },
    onUpdate: (s) => gsap.to(stato, { p: s.progress * (N - 1), duration: 0.6, ease: 'power3.out', overwrite: true, onUpdate: () => disegna(stato.p) }),
  });
  // un clic su una lamella chiusa porta lì
  voci.forEach((v, i) => v.el.addEventListener('click', (e) => {
    if (Math.abs(stato.p - i) < 0.3) return;
    e.preventDefault();
    const y = st.start + (st.end - st.start) * (i / (N - 1));
    lenis ? lenis.scrollTo(y, { duration: 1.2 }) : scrollTo(0, y);
  }));
}
