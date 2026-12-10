// Metodo A, Quaderno: foto ferma nel mirino, fasi che scorrono accanto.
import { FASI, CONSEGNE, FOTO, wix, due, ridotto, cornice, motore, attendi } from './sezioni-comune.js';

const sezione = document.querySelector('#metodo');
const fasi = sezione.querySelector('[data-fasi]');
const foto = sezione.querySelector('[data-foto]');
fasi.innerHTML = FASI.map((f, k) => `<li class="mt-fase" data-fase><span class="n num">${due(k + 1)}</span><h3>${f.titolo}</h3><p>${f.testo}</p><span class="dato">${f.dato}</span></li>`).join('');
foto.innerHTML = FASI.map((f) => `<img src="${wix(FOTO[f.foto], 1400)}" alt="" />`).join('');
sezione.querySelector('[data-consegne]').insertAdjacentHTML('beforeend', CONSEGNE.map((c) => `<div class="mt-gruppo"><p><em>${c.per}</em></p><ul>${c.voci.map((v) => `<li>${v}</li>`).join('')}</ul></div>`).join(''));
cornice(sezione, 'metodo');

await attendi();
await motore();
const { gsap, ScrollTrigger } = window;
const voci = [...fasi.children];
const immagini = [...foto.children];
const qui = sezione.querySelector('[data-qui]');
const dato = sezione.querySelector('[data-dato]');
let attiva = -1;

function vai(k) {
  if (k === attiva) return;
  const verso = k > attiva ? 1 : -1;
  const prima = immagini[attiva];
  attiva = k;
  voci.forEach((v, j) => v.classList.toggle('qui', j === k));
  qui.textContent = due(k + 1);
  dato.textContent = FASI[k].dato;
  if (ridotto) { immagini.forEach((im, j) => { im.style.clipPath = j === k ? 'none' : ''; }); return; }
  const nuova = immagini[k];
  gsap.set(nuova, { zIndex: 2 });
  if (prima) gsap.set(prima, { zIndex: 1 });
  gsap.fromTo(nuova,
    { clipPath: verso > 0 ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)', scale: 1.25 },
    { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.2, ease: 'scatto', overwrite: true,
      onComplete: () => immagini.forEach((im, j) => { if (j !== k) gsap.set(im, { clipPath: 'inset(100% 0% 0% 0%)', zIndex: 0 }); }) });
}

vai(0);
voci.forEach((v, k) => ScrollTrigger.create({ trigger: v, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => { if (s.isActive) vai(k); } }));
if (!ridotto) {
  gsap.to(sezione.querySelector('[data-filo]'), { scale: '1 1', ease: 'none', scrollTrigger: { trigger: fasi, start: 'top 55%', end: 'bottom 55%', scrub: true } });
  gsap.from('.mt-capo h2', { yPercent: 40, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.mt-capo', start: 'top 80%', once: true } });
  gsap.from('.mt-gruppo li', { opacity: 0, y: 12, duration: 1, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: '.mt-consegne', start: 'top 85%', once: true } });
}
