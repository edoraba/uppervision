/**
 * Il luogo (blocco "luogo" del testo di un lavoro). Idea da CodegridPro,
 * "Inversa": la foto a tutto schermo, una maschera che le si stringe attorno,
 * la griglia e i punti che compaiono, il testo che scorre a lato. Riscritta
 * con il gesto del sito, inquadrare: la maschera è il passe-partout color
 * carta, con il mirino agli angoli, che si chiude attorno all'inquadratura e
 * alla fine si riapre.
 *
 * Una variabile sola, il progresso del palco fermo, muove tutto. Senza
 * movimento resta l'impaginato statico di src/styles/lavoro.css: la foto
 * intera con griglia e punti, le fasi sotto.
 */
import { gsap, ScrollTrigger, $, $$ } from '../motore';

export function luogo(box: HTMLElement): () => void {
  const foto = $('.c-luogo-foto', box);
  const pp = $('.c-luogo-pp', box);
  const titolo = $('.c-luogo-titolo', box);
  const griglia = $('.c-luogo-griglia', box);
  const legenda = $('.c-luogo-legenda', box);
  const punti = $$('.c-luogo-punto', box);
  const fasi = $$('.c-luogo-fase', box);
  if (!foto || !pp || !fasi.length) return () => {};
  box.classList.add('vivo');

  const n = fasi.length;
  const segni = [titolo, griglia, legenda].filter((e): e is HTMLElement => e !== null);
  gsap.set([...segni, ...punti], { autoAlpha: 0 });
  gsap.set(fasi, { autoAlpha: 0, y: 28 });

  // quanto ingrandire la finestra, attorno al suo centro, perché copra tutto
  // lo schermo; si rilegge a ogni refresh (valori funzione e invalidateOnRefresh)
  const copre = (): number => {
    const w = pp.offsetWidth || 1;
    const h = pp.offsetHeight || 1;
    const cx = pp.offsetLeft + w / 2;
    const cy = pp.offsetTop + h / 2;
    const W = box.clientWidth;
    const H = box.clientHeight;
    return Math.max((2 * cx) / w, (2 * (W - cx)) / w, (2 * cy) / h, (2 * (H - cy)) / h) * 1.02;
  };

  const tl = gsap.timeline({ defaults: { ease: 'none' } });
  // si chiude: inquadrare. La foto scende un poco più lenta della finestra,
  // che a metà strada la taglia, e alla fine le combacia.
  tl.fromTo(pp, { scale: copre }, { scale: 1, duration: 0.2, ease: 'power2.inOut' }, 0.02)
    .fromTo(foto, { scale: () => copre() * 1.12 }, { scale: 1, duration: 0.2, ease: 'power2.inOut' }, 0.02)
    .to(segni, { autoAlpha: 1, duration: 0.05, stagger: 0.02 }, 0.17);
  if (titolo) tl.fromTo(titolo, { y: 24 }, { y: 0, duration: 0.07, ease: 'power2.out' }, 0.17);
  // il punto tiene in CSS il translate che lo centra sul segno: si scalano i
  // figli, perché GSAP, toccando le trasformazioni, azzera il translate
  punti.forEach((p, k) => {
    const a = 0.22 + k * 0.025;
    tl.to(p, { autoAlpha: 1, duration: 0.03 }, a)
      .fromTo(p.children, { scale: 0.6 }, { scale: 1, duration: 0.05, ease: 'back.out(2)' }, a);
  });
  // le fasi una dopo l'altra, nello spazio tra 0.24 e 0.84
  const passo = 0.6 / n;
  fasi.forEach((f, k) => {
    const a = 0.24 + k * passo;
    tl.to(f, { autoAlpha: 1, y: 0, duration: passo * 0.3, ease: 'power2.out' }, a);
    if (k < n - 1) tl.to(f, { autoAlpha: 0, y: -28, duration: passo * 0.25, ease: 'power2.in' }, a + passo * 0.75);
  });
  // si riapre: la foto torna intera prima di lasciare il palco
  tl.to([...segni, ...punti, fasi[n - 1]!], { autoAlpha: 0, duration: 0.05 }, 0.86)
    .to(pp, { scale: copre, duration: 0.12, ease: 'power2.inOut' }, 0.87)
    .to(foto, { scale: () => copre() * 1.12, duration: 0.12, ease: 'power2.inOut' }, 0.87)
    .set({}, {}, 1);

  const st = ScrollTrigger.create({
    trigger: box,
    start: 'top top',
    end: () => `+=${innerHeight * (n + 2.2) * 0.8}`,
    pin: true,
    scrub: true,
    invalidateOnRefresh: true,
    animation: tl,
  });

  return () => {
    st.kill();
    tl.kill();
    box.classList.remove('vivo');
    gsap.set([foto, pp, ...segni, ...punti, ...fasi, ...punti.flatMap((p) => [...p.children])], { clearProps: 'all' });
  };
}
