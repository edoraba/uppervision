/**
 * Pagina di un lavoro e pagine interne: il titolo sale lettera per lettera
 * mentre l'otturatore si riapre, la foto si scopre dal basso e rallenta
 * mentre la pagina sale.
 */
import { gsap, SplitText, $, $$, daNavigazione, onPage, quandoEntra, ridotto } from './motore';

onPage(() => {
  const titolo = $('[data-l-titolo]');
  if (!titolo || ridotto()) return;
  const foto = $('[data-l-foto]');
  const img = foto ? $('img', foto) : null;
  const lettere = SplitText.create(titolo, { type: 'words,chars', mask: 'words' });
  const tl = gsap.timeline({ paused: true })
    .from(lettere.chars, { yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: 0.02 }, 0.1)
    .from($$('[data-l-entra]'), { opacity: 0, y: 14, duration: 1.1, ease: 'expo.out', stagger: 0.07 }, 0.25);
  if (foto && img) {
    tl.from(foto, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut' }, 0.2)
      .from(img, { scale: 1.35, duration: 2.2, ease: 'expo.out' }, 0.5);
    gsap.to(img, { yPercent: 10, ease: 'none', scrollTrigger: { trigger: foto, start: 'top top', end: 'bottom top', scrub: true } });
  }
  $$('.l-galleria figure, .l-prossimo .f, .arrivo figure, [data-scopri]').forEach((f) => {
    if (f === foto) return;
    gsap.timeline({ scrollTrigger: { trigger: f, start: 'top 88%', once: true } })
      .from(f, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.4, ease: 'expo.out' }, 0)
      .from($('img', f), { scale: 1.3, duration: 1.9, ease: 'expo.out' }, 0);
  });
  // primo arrivo: parte subito; da un'altra pagina: con l'otturatore che si apre
  const via = daNavigazione() ? quandoEntra(() => tl.play()) : (tl.play(), undefined);
  return () => { via?.(); lettere.revert(); };
});
