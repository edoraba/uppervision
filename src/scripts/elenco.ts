/**
 * Elenco con cornice (src/components/Elenco.astro): la cornice resta, i luoghi
 * passano. La foto cambia sulla voce puntata e, scorrendo, su quella che
 * attraversa il centro dello schermo. Con reduced motion il cambio è secco
 * (lo decide inCornice).
 */
import { ScrollTrigger, $, $$, onPage } from './motore';
import { inCornice } from './cornice';

onPage(() => {
  const offs: (() => void)[] = [];
  $$('[data-elenco]').forEach((box) => {
    const voci = $$<HTMLAnchorElement>('.voce-elenco', box);
    const cornice = $('[data-foto-elenco]', box);
    const dida = $('[data-dida-elenco]', box);
    if (!voci.length || !cornice || !dida) return;
    const tacche = $$('.mirino i', box);
    let attuale = 0;
    const metti = (k: number) => {
      if (k === attuale) return;
      attuale = k;
      const a = voci[k]!;
      voci.forEach((v, j) => v.classList.toggle('su', j === k));
      dida.textContent = a.dataset.dida ?? '';
      inCornice(cornice, a.dataset.foto ?? '', { tacche, largo: 14 });
    };
    voci[0]!.classList.add('su');
    voci.forEach((a, k) => {
      const f = () => metti(k);
      a.addEventListener('pointerenter', f);
      a.addEventListener('focus', f);
      offs.push(() => { a.removeEventListener('pointerenter', f); a.removeEventListener('focus', f); });
      ScrollTrigger.create({ trigger: a, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => { if (s.isActive) metti(k); } });
    });
  });
  return () => offs.forEach((f) => f());
});
