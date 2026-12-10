import { D, FOTO, wix, contesto, motore, attendi, ridotto, righe, freccia, frecciaSu } from './piedi-comune.js';

contesto();
const $ = (s, r = document) => r.querySelector(s);
$('[data-img]').src = wix(FOTO.laguna, 2400);
$('[data-freccia]').outerHTML = freccia;
$('[data-freccia-su]').outerHTML = frecciaSu;

const lista = (voci) => `<ul>${voci.map((v) => `<li><a href="#">${v}</a></li>`).join('')}</ul>`;
$('[data-mappa]').innerHTML = `
  <div class="pa-col"><p class="etichetta">Uppervision</p>${lista(D.sito.map(([v]) => v))}</div>
  <div class="pa-col"><div class="gruppo"><p class="etichetta">Rilievo e misura</p>${lista(D.rilievo)}</div><div class="gruppo"><p class="etichetta">Immagine e racconto</p>${lista(D.immagine)}</div></div>
  <div class="pa-col"><p class="etichetta">Settori</p>${lista(D.settori)}</div>
  <address class="pa-col"><p class="etichetta">Dove siamo</p><p>${D.via}<br />${D.citta}</p><p>${D.telefoni.map(([, t]) => `<a href="#">${t}</a>`).join('<br />')}</p><p class="pa-social">${D.social.map((s) => `<a href="#">${s}</a>`).join('')}</p></address>`;

await attendi();
const lenis = await motore();
const { gsap } = window;
$('[data-su]').addEventListener('click', () => (lenis ? lenis.scrollTo(0, { duration: 1.6 }) : scrollTo(0, 0)));
await document.fonts.ready;
righe($('[data-invito]'), $('[data-quadro]'), { start: 'top 30%' });

if (!ridotto) {
  // il mirino si apre: dalla cornice di una foto del sito a tutta larghezza
  const quadro = $('[data-quadro]');
  const foto = $('[data-foto]');
  const tacche = [...quadro.querySelectorAll('.mirino i')];
  const tl = gsap.timeline({ scrollTrigger: { trigger: quadro, start: 'top 85%', end: 'top 10%', scrub: 1 }, defaults: { ease: 'none' } });
  tl.fromTo(foto, { clipPath: 'inset(16% 22% 16% 22%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.inOut' }, 0)
    .fromTo('[data-img]', { scale: 1.35 }, { scale: 1, ease: 'power2.inOut' }, 0)
    .fromTo('[data-dida]', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 0.8);
  tacche.forEach((t, k) => {
    tl.fromTo(t, { xPercent: 0, x: () => (k % 2 ? -1 : 1) * quadro.offsetWidth * 0.22, y: () => (k < 2 ? 1 : -1) * quadro.offsetHeight * 0.16 }, { x: 0, y: 0, ease: 'power2.inOut' }, 0);
  });
  gsap.from('.pa-azioni > *', { y: 16, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: quadro, start: 'top 25%', once: true } });
  gsap.from('.pa-col', { y: 20, autoAlpha: 0, duration: 1.1, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: '[data-mappa]', start: 'top 90%', once: true } });
}
