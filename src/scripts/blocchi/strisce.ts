/**
 * Foto a strisce: le foto larghe e da bordo a bordo del testo si scoprono a
 * colonne. Idea da CodegridPro, "Doordennis image reveal": tante fette della
 * stessa foto che si aprono una dopo l'altra mentre l'immagine si allontana.
 * Qui le fette sono strisce color carta che si ritirano verso destra sopra la
 * foto (solo trasformazioni, una foto sola da decodificare), legate allo
 * scorrimento.
 */
import { gsap } from '../motore';

const STRISCE = 12;

export function strisce(dentro: HTMLElement): () => void {
  const img = dentro.querySelector('img');
  if (!img || dentro.querySelectorAll('img').length !== 1) return () => {};
  const velo = document.createElement('div');
  velo.className = 'c-strisce';
  velo.setAttribute('aria-hidden', 'true');
  velo.append(...Array.from({ length: STRISCE }, () => document.createElement('i')));
  dentro.classList.add('con-strisce');
  dentro.append(velo);

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: dentro, start: 'top bottom', end: 'top 25%', scrub: true },
  });
  [...velo.children].forEach((s, i) => tl.fromTo(s, { scaleX: 1 }, { scaleX: 0, duration: 1 }, i * 0.09));
  tl.fromTo(img, { scale: 1.45 }, { scale: 1, duration: tl.duration() }, 0);

  return () => {
    tl.scrollTrigger?.kill();
    tl.kill();
    velo.remove();
    dentro.classList.remove('con-strisce');
    gsap.set(img, { clearProps: 'scale,transform' });
  };
}
