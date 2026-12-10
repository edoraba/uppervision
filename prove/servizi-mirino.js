// B. Mirino: il quadro resta fermo, i nomi dei servizi gli scorrono dietro;
// dentro il quadro si vede la foto e il nome diventa bianco. Idea dal video
// CodegridPro "Peeking Through a Camera Lens" (Oryzo), riscritta.
import { SERVIZI, FOTO, wix, due, titolo, ridotto, cornice, motore, attendi } from './servizi-comune.js';

const sezione = document.querySelector('#servizi');
cornice(sezione);
const quadro = document.querySelector('[data-quadro]');
const lente = document.querySelector('[data-lente]');
const foto = document.querySelector('[data-foto]');
const binari = [...document.querySelectorAll('[data-binario]')];
const dida = document.querySelector('[data-dida]');
const N = SERVIZI.length;

binari.forEach((b) => { b.innerHTML = SERVIZI.map((s) => `<span>${titolo(s)}</span>`).join(''); });
foto.innerHTML = SERVIZI.map((s) => `<img src="${wix(FOTO[s.foto], 1600)}" alt="" />`).join('');
const imgs = [...foto.children];

dida.innerHTML = `
  <p class="num"><span class="cambia"><span data-c="num"></span></span><small class="cambia"><span data-c="fam"></span></small></p>
  <p class="desc cambia"><span data-c="desc"></span></p>
  <ul class="cambia"><li data-c="voci"></li></ul>
  <a class="vedi" href="#">Scopri il servizio <i class="freccia"></i></a>`;
const campi = Object.fromEntries([...dida.querySelectorAll('[data-c]')].map((el) => [el.dataset.c, el]));
function scrivi(k) {
  const s = SERVIZI[k];
  campi.num.innerHTML = `<b>${due(k + 1)}</b> <span>/ ${due(N)}</span>`;
  campi.fam.textContent = s.famiglia;
  campi.desc.textContent = s.descrizione;
  campi.voci.innerHTML = s.voci.join('<br />');
}

let centri = []; // dove sta il centro di ogni nome sul binario
let Q = null; // rettangolo del quadro
function misura() {
  const spans = [...binari[0].children];
  centri = spans.map((s) => s.offsetLeft + (s.offsetWidth - parseFloat(getComputedStyle(s).paddingRight)) / 2);
  Q = quadro.getBoundingClientRect();
  const P = quadro.parentElement.getBoundingClientRect();
  const q = { t: Q.top - P.top, l: Q.left - P.left, w: Q.width, h: Q.height };
  lente.style.clipPath = `inset(${q.t}px ${P.width - q.l - q.w}px ${P.height - q.t - q.h}px ${q.l}px)`;
  Object.assign(foto.style, { left: `${q.l}px`, top: `${q.t}px`, width: `${q.w}px`, height: `${q.h}px`, right: 'auto', bottom: 'auto' });
}

function disegna(p) {
  const i = Math.min(N - 2, Math.floor(p));
  const f = p - i;
  const c = centri[i] + (centri[i + 1] - centri[i]) * f;
  const x = Q.left + Q.width / 2 - c;
  binari.forEach((b) => { b.style.transform = `translate3d(${x}px, 0, 0)`; });
  // la foto k entra da destra mentre il suo nome arriva al centro
  imgs.forEach((im, k) => {
    const t = Math.min(1, Math.max(0, p - (k - 1)));
    im.style.clipPath = k === 0 ? 'none' : `inset(0 0 0 ${(1 - t) * 100}%)`;
    im.style.transform = `translate3d(${(1 - t) * 30}%, 0, 0) scale(1.15)`;
  });
}

await attendi();
const lenis = await motore();
const { gsap, ScrollTrigger } = window;
let attuale = -1;
function aggiorna(k) {
  if (k === attuale) return;
  const prima = attuale;
  attuale = k;
  if (prima < 0 || ridotto) { scrivi(k); return; }
  const su = k > prima ? -1 : 1;
  const pezzi = Object.values(campi);
  gsap.to(pezzi, { yPercent: su * 110, duration: 0.25, ease: 'power2.in', overwrite: true, onComplete: () => {
    scrivi(k);
    gsap.fromTo(pezzi, { yPercent: -su * 110 }, { yPercent: 0, duration: 0.6, ease: 'expo.out', stagger: 0.04 });
  } });
}

misura();
const stato = { p: 0 };
disegna(0);
aggiorna(0);
if (!ridotto) {
  ScrollTrigger.create({
    trigger: '[data-palco]',
    start: 'top top',
    end: () => `+=${innerHeight * 4}`,
    pin: true,
    invalidateOnRefresh: true,
    snap: { snapTo: 1 / (N - 1), duration: { min: 0.3, max: 0.9 }, delay: 0.08, ease: 'power2.inOut' },
    onRefresh: () => { misura(); disegna(stato.p); },
    onUpdate: (s) => gsap.to(stato, { p: s.progress * (N - 1), duration: 0.5, ease: 'power3.out', overwrite: true, onUpdate: () => { disegna(stato.p); aggiorna(Math.round(stato.p)); } }),
  });
}
void lenis;
