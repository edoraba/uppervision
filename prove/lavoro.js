// Lab 3, Cornice: pagina di un lavoro. Si arriva con l'otturatore chiuso,
// le lamelle si riaprono sul titolo e sulla foto; si esce richiudendole.
import { LAVORI, src } from './lavori.js';
import { creaOtturatore, collegaUscite } from './otturatore.js';

const { gsap, ScrollTrigger, SplitText } = window;
gsap.registerPlugin(ScrollTrigger, SplitText);

const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const due = (n) => String(n).padStart(2, '0');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const attesa = (ms) => new Promise((r) => setTimeout(r, ms));

history.scrollRestoration = 'manual';
scrollTo(0, 0);

const otturatore = creaOtturatore({ chiuso: true });
$('[data-copri]').remove();

let lenis = null;
if (!ridotto) {
  const { default: Lenis } = await import('./vendor/lenis.mjs');
  lenis = new Lenis({ lerp: 0.085 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
collegaUscite(otturatore, () => lenis?.stop());

// ---------------------------------------------------------------- contenuti
const n = LAVORI.length;
const k = Math.min(n - 1, Math.max(0, Number(new URLSearchParams(location.search).get('k')) || 0));
const l = LAVORI[k];
const dopo = LAVORI[(k + 1) % n];
document.title = `${l.titolo} | Uppervision`;
$('[data-l-num]').textContent = `Lavoro ${due(k + 1)} / ${due(n)}`;
$('[data-l-titolo]').textContent = l.titolo;
$('[data-l-servizio]').textContent = l.servizio;
$('[data-l-luogo]').textContent = l.luogo;
$('[data-l-corpo]').textContent = `${l.titolo}, ${l.luogo}. Testo di prova: qui il cliente racconta il lavoro dal pannello, cioè il luogo, la quota scelta, la luce e che cosa abbiamo consegnato.`;
const foto = $('[data-l-foto] img');
foto.src = src(l, 2400);
foto.alt = `${l.titolo}, ${l.luogo}`;
$$('[data-l-taglio]').forEach((im) => { im.src = src(l, 1600); });
const prossimo = $('[data-l-prossimo]');
prossimo.href = `lavoro.html?k=${(k + 1) % n}`;
$('[data-l-p-titolo]').textContent = dopo.titolo;
$('.f img', prossimo).src = src(dopo, 1200);

await Promise.race([
  Promise.all([document.fonts.load('300 40px Switzer'), foto.decode().catch(() => {})]),
  attesa(3000),
]);

// ---------------------------------------------------------------- entrata
if (ridotto) {
  otturatore.apri();
} else {
  const lettere = SplitText.create('[data-l-titolo]', { type: 'words,chars', mask: 'words' }).chars;
  otturatore.apri();
  gsap.timeline()
    .from(lettere, { yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: 0.02 }, 0.35)
    .from(['[data-l-num]', '.l-dati > div', '.testa > *'], { opacity: 0, y: 14, duration: 1.1, ease: 'expo.out', stagger: 0.07 }, 0.5)
    .from('[data-l-foto]', { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut' }, 0.45)
    .from(foto, { scale: 1.35, duration: 2.2, ease: 'expo.out' }, 0.75);

  // la foto rallenta mentre la pagina sale
  gsap.to(foto, { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '[data-l-foto]', start: 'top top', end: 'bottom top', scrub: true } });

  $$('[data-righe]').forEach((el) => {
    const s = SplitText.create(el, { type: 'lines', mask: 'lines' });
    gsap.from(s.lines, { yPercent: 105, duration: 1.4, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: el, start: 'top 86%', once: true } });
  });
  $$('.l-galleria figure, .l-prossimo .f').forEach((f) => {
    gsap.timeline({ scrollTrigger: { trigger: f, start: 'top 88%', once: true } })
      .from(f, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.4, ease: 'expo.out' }, 0)
      .from($('img', f), { scale: 1.3, duration: 1.9, ease: 'expo.out' }, 0);
  });
}
