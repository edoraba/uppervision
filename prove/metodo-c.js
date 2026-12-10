// Metodo C, Rotta: le fasi lungo un orizzonte che scorre di lato sotto un cursore fermo.
import { FASI, CONSEGNE, FOTO, wix, due, ridotto, cornice, motore, attendi } from './sezioni-comune.js';

const sezione = document.querySelector('#metodo');
const palco = sezione.querySelector('[data-palco]');
const binario = sezione.querySelector('[data-binario]');
binario.innerHTML = FASI.map((f, k) => `
  <li class="mc-tappa" data-tappa>
    <div class="foto"><div><img src="${wix(FOTO[f.foto], 1200)}" alt="" /></div><span class="mirino"><i></i><i></i><i></i><i></i></span></div>
    <span class="segno" aria-hidden="true"></span>
    <div class="sotto"><span class="n num">${due(k + 1)}</span><h3>${f.titolo}</h3><p>${f.testo}</p></div>
  </li>`).join('') + `
  <li class="mc-tappa fine">
    <p class="etichetta">Cosa consegniamo</p>
    <div class="consegne">${CONSEGNE.map((c) => `<div><p><em>${c.per}</em></p><ul>${c.voci.map((v) => `<li>${v}</li>`).join('')}</ul></div>`).join('')}</div>
  </li>`;
cornice(sezione, 'metodo');

await attendi();
await motore();
const { gsap } = window;
const tappe = [...binario.querySelectorAll('[data-tappa]')];
const n = sezione.querySelector('[data-n]');
let attiva = -1;
const accendi = (k) => {
  if (k === attiva) return;
  attiva = k;
  n.textContent = due(k + 1);
  tappe.forEach((t, j) => t.classList.toggle('qui', j === k));
};
accendi(0);

if (!ridotto) {
  const corsa = () => binario.scrollWidth - innerWidth;
  // dove sta il cursore, in pixel dello schermo
  const cursore = () => sezione.querySelector('.mc-cursore').getBoundingClientRect().left;
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: palco, start: 'top top', end: () => `+=${corsa() * 1.1}`, pin: true, scrub: 1, invalidateOnRefresh: true,
      onUpdate: () => {
        const x = cursore();
        let k = 0;
        tappe.forEach((t, j) => { if (t.getBoundingClientRect().left <= x + 2) k = j; });
        accendi(k);
      },
    },
  });
  tl.to(binario, { x: () => -corsa(), duration: 1 }, 0)
    .to(sezione.querySelector('[data-filo]'), { scale: '1 1', duration: 1 }, 0);
  // le foto respirano dentro il mirino mentre passano
  tappe.forEach((t) => tl.fromTo(t.querySelector('img'), { xPercent: -6 }, { xPercent: 6, duration: 1 }, 0));
}
