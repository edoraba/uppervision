// Metodo B, Dalla foto al rilievo: un solo luogo che diventa rilievo in quattro tempi.
// Coordinate nello spazio della foto della cascina (2500 x 1658).
import { FASI, FOTO, wix, due, ridotto, telefono, cornice, motore, attendi } from './sezioni-comune.js';

const sezione = document.querySelector('#metodo');
const palco = sezione.querySelector('[data-palco]');
const finestra = sezione.querySelector('[data-finestra]');
const cambia = sezione.querySelector('[data-cambia]');
const indice = sezione.querySelector('[data-indice]');

// 1. sopralluogo: quello che si guarda prima di decidere il volo
const NOTE = [
  { x: 2010, y: 925, t: 'Accesso dalla strada', d: 1 },
  { x: 960, y: 1400, t: 'Parcheggio, partenza', d: -1 },
  { x: 430, y: 420, t: 'Alberi alti', d: 1 },
  { x: 1500, y: 150, t: 'Luce da sud-est', d: -1 },
];
// 2. rotta: strisciate parallele sopra la corte, come un piano di fotogrammetria
const X0 = 700, X1 = 2050, Y0 = 180, Y1 = 1560, PASSI = 8;
const punti = [];
for (let k = 0; k <= PASSI; k++) {
  const x = X0 + ((X1 - X0) * k) / PASSI;
  punti.push(k % 2 ? [[x, Y1], [x, Y0]] : [[x, Y0], [x, Y1]]);
}
const rotta = 'M' + punti.flat().map(([x, y]) => `${x.toFixed(0)},${y}`).join(' L');
// 3. scatti: ogni 140 unità lungo le strisciate
const scatti = [];
punti.forEach(([[x, ya], [, yb]]) => { const n = Math.round(Math.abs(yb - ya) / 140); for (let i = 0; i <= n; i++) scatti.push([x, ya + ((yb - ya) * i) / n]); });
// 4. disegno: la corte in pianta, contorno esterno, corte interna, manica centrale
const DISEGNO = [
  'M1270,260 L1900,550 L1480,1520 L790,1240 Z',
  'M1310,470 L1720,640 L1430,1290 L1020,1110 Z',
  'M1250,770 L1470,800 L1300,1250 L1180,1230 Z',
];

const svg = (dentro) => `<svg viewBox="0 0 2500 1658" preserveAspectRatio="xMidYMid slice">${dentro}</svg>`;
finestra.innerHTML = `
  <img src="${wix(FOTO.cascina, 2000)}" alt="" />
  <img class="mb-grigia" src="${wix(FOTO.cascina, 2000)}" alt="" data-grigia />
  <div class="mb-carta" data-carta></div>
  ${svg(`
    <g class="mb-reticolo" data-reticolo>${[...Array(9)].map((_, k) => `<line x1="${k * 312.5}" y1="0" x2="${k * 312.5}" y2="1658"/>`).join('')}${[...Array(6)].map((_, k) => `<line x1="0" y1="${k * 331.6}" x2="2500" y2="${k * 331.6}"/>`).join('')}
      ${[...Array(8)].map((_, k) => `<text x="${k * 312.5 + 12}" y="34">${'ABCDEFGH'[k]}</text>`).join('')}${[...Array(5)].map((_, k) => `<text x="12" y="${k * 331.6 + 70}">${k + 1}</text>`).join('')}</g>
    <g class="mb-disegno" data-disegno>${DISEGNO.map((d) => `<path d="${d}" pathLength="1"/>`).join('')}</g>
    <g class="mb-note" data-note>${NOTE.map((n) => `<g><circle cx="${n.x}" cy="${n.y}" r="22"/><line x1="${n.x + 22 * n.d}" y1="${n.y}" x2="${n.x + 90 * n.d}" y2="${n.y}"/><text x="${n.x + 104 * n.d}" y="${n.y + 10}" text-anchor="${n.d > 0 ? 'start' : 'end'}">${n.t}</text></g>`).join('')}</g>
    <path class="mb-rotta" d="${rotta}" pathLength="1" data-rotta/>
    <g class="mb-scatti" data-scatti>${scatti.map(([x, y]) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="9"/>`).join('')}</g>
  `)}`;
const DIDA = ['Quello che si guarda prima', `Rotta in ${PASSI + 1} strisciate`, `${scatti.length} punti di scatto`, 'Ortofoto e pianta'];
cambia.innerHTML = FASI.map((f, k) => `<div data-voce><h3>${f.titolo}</h3><p>${f.testo}</p></div>`).join('');
indice.innerHTML = FASI.map((f, k) => `<li><span class="num">${due(k + 1)}</span><span>${f.titolo}</span></li>`).join('');
cornice(sezione, 'metodo');

await attendi();
await motore();
const { gsap } = window;
const voci = [...cambia.children];
const righe = [...indice.children];
const n = sezione.querySelector('[data-n]');
const dida = sezione.querySelector('[data-dida]');
const q = (s) => sezione.querySelector(s);
let attiva = -1;
function fase(k) {
  if (k === attiva) return;
  const verso = k > attiva ? 1 : -1;
  const prima = voci[attiva];
  attiva = k;
  n.textContent = due(k + 1);
  dida.textContent = DIDA[k];
  righe.forEach((r, j) => r.classList.toggle('qui', j === k));
  if (ridotto) { voci.forEach((v, j) => (v.style.visibility = j === k ? 'visible' : 'hidden')); return; }
  if (prima) gsap.to(prima.children, { yPercent: -60 * verso, autoAlpha: 0, duration: 0.5, ease: 'power2.in', stagger: 0.04, overwrite: true });
  gsap.fromTo(voci[k].children, { yPercent: 60 * verso, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.9, ease: 'expo.out', stagger: 0.06, delay: 0.2, overwrite: true });
}
gsap.set(voci.flatMap((v) => [...v.children]), { autoAlpha: 0 });
const note = [...q('[data-note]').children];
const disegno = [...q('[data-disegno]').children];
const pallini = [...q('[data-scatti]').children];

if (ridotto) {
  // senza movimento: lo stato finale, tutto insieme, e le fasi in elenco
  gsap.set(note, { opacity: 0 });
  gsap.set(q('[data-rotta]'), { strokeDasharray: 1, strokeDashoffset: 0, opacity: 0.5 });
  gsap.set(q('[data-grigia]'), { opacity: 1 });
  gsap.set(disegno, { strokeDasharray: 1, strokeDashoffset: 0 });
  voci.forEach((v) => gsap.set(v.children, { autoAlpha: 1 }));
  fase(3);
} else {
  gsap.set(note, { opacity: 0, scale: 0.6, transformOrigin: 'center' });
  gsap.set([q('[data-rotta]'), ...disegno], { strokeDasharray: 1, strokeDashoffset: 1 });
  gsap.set(pallini, { scale: 0, transformOrigin: 'center', transformBox: 'fill-box' });
  gsap.set(q('[data-reticolo]'), { opacity: 0 });
  fase(0);
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: palco, start: 'top top', end: () => `+=${innerHeight * (telefono() ? 3.2 : 3.6)}`, pin: true, scrub: 1, invalidateOnRefresh: true,
      onUpdate: (s) => fase(Math.min(3, Math.floor(s.progress * 4.0001))),
    },
  });
  tl.to(q('[data-filo]'), { scale: '1 1', duration: 4 }, 0)
    // 1. le note del sopralluogo
    .to(note, { opacity: 1, scale: 1, duration: 0.25, stagger: 0.12, ease: 'back.out(2)' }, 0.1)
    .to(note, { opacity: 0, duration: 0.2, stagger: 0.03 }, 0.95)
    // 2. la rotta si disegna
    .to(q('[data-rotta]'), { strokeDashoffset: 0, duration: 0.8, ease: 'power1.inOut' }, 1.1)
    // 3. gli scatti lungo la rotta
    .to(pallini, { scale: 1, duration: 0.08, stagger: 0.7 / pallini.length, ease: 'back.out(3)' }, 2.1)
    // 4. la foto si fa disegno
    .to([q('[data-rotta]'), q('[data-scatti]')], { opacity: 0.18, duration: 0.3 }, 3.0)
    .to(q('[data-grigia]'), { opacity: 1, duration: 0.3 }, 3.0)
    .to(q('[data-carta]'), { opacity: 0.55, duration: 0.4 }, 3.15)
    .to(disegno, { strokeDashoffset: 0, duration: 0.45, stagger: 0.12, ease: 'power2.inOut' }, 3.1)
    .to(q('[data-reticolo]'), { opacity: 1, duration: 0.3 }, 3.3)
    .to({}, { duration: 0.2 }, 3.8);
}
