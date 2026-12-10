// Studio A, Frase: i fatti dentro una frase, che si scurisce parola per parola.
import { FOTO, CLIENTI, wix, ridotto, cornice, motore, attendi } from './sezioni-comune.js';

const sezione = document.querySelector('#studio-fatti');
const frase = sezione.querySelector('[data-frase]');
sezione.querySelector('[data-clienti]').innerHTML = CLIENTI.map((c) => `<li>${c}</li>`).join('');
frase.querySelectorAll('[data-foto]').forEach((f) => { f.innerHTML = `<span><img src="${wix(FOTO[f.dataset.foto], 600)}" alt="" /></span><span class="mirino" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`; });
// ogni parola in uno span, le foto restano come sono
for (const nodo of [...frase.childNodes]) {
  if (nodo.nodeType === 3) {
    const pezzi = nodo.textContent.split(/(\s+)/).map((w) => (w.trim() ? `<span class="p">${w}</span>` : w)).join('');
    nodo.replaceWith(document.createRange().createContextualFragment(pezzi));
  } else if (nodo.tagName === 'EM') nodo.classList.add('p');
}
cornice(sezione, 'studio');

await attendi();
await motore();
const { gsap } = window;
if (!ridotto) {
  const parole = [...frase.querySelectorAll('.p')];
  const foto = [...frase.querySelectorAll('.sa-foto')];
  gsap.set(foto.map((f) => f.firstElementChild), { clipPath: 'inset(0% 50% 0% 50%)' });
  gsap.set(foto.map((f) => f.querySelector('.mirino')), { opacity: 0 });
  gsap.set(foto.map((f) => f.querySelector('img')), { scale: 1.4 });
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: frase, start: 'top 82%', end: 'bottom 45%', scrub: 1 } });
  tl.to(parole, { color: '#141413', duration: 0.12, stagger: 0.88 / parole.length }, 0);
  foto.forEach((f, k) => {
    const t = (parole.indexOf(f.previousElementSibling) + 1) / parole.length * 0.88;
    tl.to(f.firstElementChild, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.12, ease: 'power2.out' }, t)
      .to(f.querySelector('.mirino'), { opacity: 1, duration: 0.06 }, t + 0.08)
      .to(f.querySelector('img'), { scale: 1, duration: 0.2, ease: 'power2.out' }, t);
  });
  gsap.from('.sa-clienti li', { opacity: 0, y: 12, duration: 1, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: '.sa-sotto', start: 'top 90%', once: true } });
}
