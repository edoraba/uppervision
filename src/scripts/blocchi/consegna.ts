/**
 * La consegna (blocco "consegna" del testo di un lavoro): che cosa ha
 * ricevuto il cliente, una riga per ogni cosa. Dal 22-12-2026 sta al posto
 * del volo con le ore, che raccontava la giornata di chi vola e non il
 * progetto.
 *
 * Da 821px, se almeno una voce ha la foto, a destra c'è una cornice ferma con
 * il mirino: la foto cambia sulla voce che passa a metà schermo e su quella
 * puntata. Una voce senza foto lascia nella cornice quella di prima. Senza
 * foto le righe prendono tutta la larghezza. Su telefono ogni voce ha la sua
 * foto sopra. Senza movimento e senza JavaScript resta quell'impaginato, con
 * la foto accanto alla voce.
 */
import { gsap, ScrollTrigger, SplitText, $, $$, largo, puntatore } from '../motore';
import { inCornice } from '../cornice';

export function consegna(box: HTMLElement): () => void {
  const campo = $('.c-con-campo', box);
  const voci = $$('.c-con-voce', box);
  if (!campo || !voci.length) return () => {};
  const via: (() => void)[] = [];

  // le righe entrano una volta: il filo si tira, il nome sale dalla sua riga
  for (const v of voci) {
    const nome = $('h3', v)!;
    const righe = SplitText.create(nome, { type: 'lines', mask: 'lines' });
    const resto = $$('.c-con-formato, .c-con-testo', v);
    const tl = gsap.timeline({ scrollTrigger: { trigger: v, start: 'top 88%', once: true }, onComplete: () => righe.revert() })
      .fromTo(v, { '--tirato': 0 }, { '--tirato': 1, duration: 1.4, ease: 'expo.out' }, 0)
      .from(righe.lines, { yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: 0.08 }, 0.08);
    if (resto.length) tl.from(resto, { autoAlpha: 0, y: 16, duration: 1.1, ease: 'expo.out', stagger: 0.07 }, 0.25);
    via.push(() => {
      tl.scrollTrigger?.kill();
      tl.kill();
      righe.revert();
      gsap.set([v, ...resto], { clearProps: 'all' });
    });
  }

  const foto = voci.map((v) => $<HTMLImageElement>('.c-con-foto img', v));
  if (largo() && foto.some(Boolean)) {
    const cornice = document.createElement('div');
    cornice.className = 'c-con-cornice';
    cornice.setAttribute('aria-hidden', 'true');
    cornice.innerHTML = '<div class="c-con-quadro"></div><div class="mirino"><i></i><i></i><i></i><i></i></div>';
    campo.append(cornice);
    box.classList.add('vivo');
    const quadro = $('.c-con-quadro', cornice)!;
    const tacche = $$('.mirino i', cornice);

    let attuale = -1;
    let mostrata: HTMLImageElement | null = null;
    const metti = (k: number) => {
      if (k === attuale) return;
      attuale = k;
      voci.forEach((v, j) => v.classList.toggle('ora', j === k));
      // la prima cornice non resta vuota anche se la prima voce è senza foto
      const f = foto[k] ?? (mostrata ? null : foto.find(Boolean));
      if (!f || f === mostrata) return;
      mostrata = f;
      inCornice(quadro, f.currentSrc || f.src, { tacche, largo: 14, fuoco: f.style.objectPosition });
    };

    // la prima foto si apre quando la cornice arriva sullo schermo
    const arrivo = ScrollTrigger.create({ trigger: campo, start: 'top 80%', once: true, onEnter: () => { if (attuale < 0) metti(0); } });
    const passi = voci.map((v, k) =>
      ScrollTrigger.create({ trigger: v, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => { if (s.isActive) metti(k); } })
    );
    const punta = voci.map((_, k) => () => metti(k));
    if (puntatore()) voci.forEach((v, k) => v.addEventListener('pointerenter', punta[k]!));

    via.push(() => {
      arrivo.kill();
      passi.forEach((s) => s.kill());
      voci.forEach((v, k) => { v.removeEventListener('pointerenter', punta[k]!); v.classList.remove('ora'); });
      gsap.killTweensOf([...$$('img', quadro), ...tacche]);
      cornice.remove();
      box.classList.remove('vivo');
    });
  }

  return () => via.reverse().forEach((f) => f());
}
