/**
 * Testi legali: l'indice accende la sezione che passa a un terzo dello
 * schermo. Solo un attributo, nessun movimento: vale anche con reduced motion.
 */
import { ScrollTrigger, $, $$, onPage } from './motore';

onPage(() => {
  const box = $('[data-legale]');
  if (!box) return;
  const voci = $$<HTMLAnchorElement>('[data-voce-indice]', box);
  const accendi = (id: string) => voci.forEach((v) => v.setAttribute('aria-current', String(v.dataset.voceIndice === id)));
  $$('.p-testo h2', box).forEach((h, k, tutti) => {
    const dopo = tutti[k + 1];
    ScrollTrigger.create({
      trigger: h,
      start: 'top 33%',
      endTrigger: dopo ?? box,
      end: dopo ? 'top 33%' : 'bottom top',
      onToggle: (s) => { if (s.isActive) accendi(h.id); },
    });
  });
});
