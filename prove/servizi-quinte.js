// C. Quinte: una foto a tutto schermo per servizio, la successiva sale come
// un sipario. Idea dal video CodegridPro "Four Phases Inside One ScrollTrigger
// Pin", riscritta.
import { SERVIZI, FOTO, wix, due, titolo, ridotto, cornice, motore, attendi } from './servizi-comune.js';

const sezione = document.querySelector('#servizi');
cornice(sezione);
const scene = document.querySelector('[data-scene]');
const indice = document.querySelector('[data-indice]');
const N = SERVIZI.length;

scene.innerHTML = SERVIZI.map((s) => `<div class="scena"><img src="${wix(FOTO[s.foto], 2400)}" alt="" /></div>`).join('');
indice.innerHTML = SERVIZI.map((s, k) => `<li><i></i><span class="num">${due(k + 1)}</span><span>${s.titolo}</span></li>`).join('');
const quinte = [...scene.children].map((el) => ({ el, img: el.querySelector('img') }));
const voci = [...indice.children];
const campi = Object.fromEntries([...document.querySelectorAll('[data-c]')].map((el) => [el.dataset.c, el]));

function scrivi(k) {
  const s = SERVIZI[k];
  campi.fam.textContent = `${due(k + 1)}  ${s.famiglia}`;
  campi.titolo.innerHTML = titolo(s);
  campi.desc.textContent = s.descrizione;
  campi.voci.textContent = s.voci.join(' · ');
  voci.forEach((v, i) => v.classList.toggle('su', i === k));
}

function disegna(p) {
  quinte.forEach((q, k) => {
    const t = Math.min(1, Math.max(0, p - (k - 1))); // quanto è salita la quinta k
    const dopo = Math.min(1, Math.max(0, p - k)); // quanto è coperta dalla successiva
    q.el.style.clipPath = k === 0 ? 'none' : `inset(${(1 - t) * 100}% 0 0 0)`;
    q.img.style.transform = `translate3d(0, ${(1 - t) * 18 - dopo * 12}%, 0) scale(${1 + (1 - t) * 0.15})`;
  });
  voci.forEach((v, i) => { v.firstElementChild.style.scale = `${Math.min(1, Math.max(0, p - i + 1))} 1`; });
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
  gsap.to(pezzi, { yPercent: su * 110, duration: 0.3, ease: 'power2.in', stagger: 0.03, overwrite: true, onComplete: () => {
    scrivi(k);
    gsap.fromTo(pezzi, { yPercent: -su * 110 }, { yPercent: 0, duration: 0.8, ease: 'expo.out', stagger: 0.05 });
  } });
}

const stato = { p: 0 };
disegna(0);
aggiorna(0);
if (!ridotto) {
  const st = ScrollTrigger.create({
    trigger: '[data-palco]',
    start: 'top top',
    end: () => `+=${innerHeight * 4}`,
    pin: true,
    invalidateOnRefresh: true,
    snap: { snapTo: 1 / (N - 1), duration: { min: 0.3, max: 0.9 }, delay: 0.08, ease: 'power2.inOut' },
    onUpdate: (s) => gsap.to(stato, { p: s.progress * (N - 1), duration: 0.5, ease: 'power3.out', overwrite: true, onUpdate: () => { disegna(stato.p); aggiorna(Math.round(stato.p)); } }),
  });
  voci.forEach((v, i) => v.addEventListener('click', () => {
    const y = st.start + (st.end - st.start) * (i / (N - 1));
    lenis ? lenis.scrollTo(y, { duration: 1.4 }) : scrollTo(0, y);
  }));
}
