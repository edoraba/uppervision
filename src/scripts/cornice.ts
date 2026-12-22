/**
 * Una foto che entra in cornice: si apre dal centro, arriva un poco
 * ingrandita e si posa; quella di prima si spegne sotto. È il gesto
 * "inquadrare" del sito, usato dal pannello e dalla cornice dei settori.
 * Idea dall'hover di CodegridPro (lacrapulestudio), riscritta.
 */
import { gsap, $$, ridotto } from './motore';

const CENTRO = 'polygon(50% 50%, 50% 50%, 50% 50%, 50% 50%)';
const PIENO = 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)';
const VERSI = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;

/** Mette `src` nella cornice. Le tacche del mirino, se ci sono, si stringono. */
export function inCornice(cornice: HTMLElement, src: string, { tacche = [] as HTMLElement[], largo = 12, fuoco = '' } = {}) {
  const im = new Image();
  im.src = src;
  im.alt = '';
  im.decoding = 'async';
  if (fuoco) im.style.objectPosition = fuoco;
  const vecchie = $$('img', cornice);
  cornice.append(im);
  if (ridotto()) {
    vecchie.forEach((x) => x.remove());
    return;
  }
  gsap.killTweensOf(vecchie);
  gsap.to(vecchie, { opacity: 0, duration: 0.5, delay: 0.25, ease: 'power1.out', onComplete: () => vecchie.forEach((x) => x.remove()) });
  gsap.set(im, { clipPath: CENTRO, scale: 1.25, opacity: 0 });
  gsap.to(im, { clipPath: PIENO, duration: 0.6, ease: 'scatto' });
  gsap.to(im, { opacity: 1, duration: 0.25, ease: 'power2.out' });
  gsap.to(im, { scale: 1, duration: 1.25, ease: 'scatto' });
  if (tacche.length) {
    gsap.fromTo(tacche, { x: (k) => VERSI[k]![0] * largo, y: (k) => VERSI[k]![1] * largo }, { x: 0, y: 0, duration: 1.1, ease: 'scatto', overwrite: 'auto' });
  }
}
