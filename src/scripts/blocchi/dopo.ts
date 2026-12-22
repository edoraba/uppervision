/**
 * Il prossimo lavoro, in fondo alla pagina di un lavoro. Idea da CodegridPro,
 * "Chandebootcamp": strati uno dentro l'altro che si allargano e scoprono la
 * sezione dopo. Riscritta con il gesto del sito, inquadrare: gli strati sono
 * cornici ad angoli vivi con le proporzioni dello schermo, dal vuoto
 * all'inchiostro; dentro l'ultima si apre la foto del prossimo lavoro, con il
 * titolo bianco dove stava quello scuro.
 *
 * Dal 22-12-2026 niente palco fermo: la sezione sale con la pagina e le
 * cornici nascono dal suo centro. Una variabile, quanto della sezione è
 * entrato nello schermo, muove cornici, ritaglio e foto; quando la sezione
 * riempie lo schermo la foto è intera. Senza movimento resta la foto con il
 * titolo. Tutta la sezione è un link, anche mentre si apre.
 */
import { gsap, ScrollTrigger, $, $$, limita } from '../motore';

export function dopo(box: HTMLElement): () => void {
  const quadro = $('[data-dopo-quadro]', box);
  const img = quadro ? $('img', quadro) : null;
  const strati = $$('[data-dopo-strati] i', box);
  if (!quadro || !img || !strati.length) return () => {};
  box.classList.add('vivo');

  // la foto è la cornice numero K, dentro l'ultima
  const K = strati.length;
  // quickSetter non conosce 'scale': i due assi a parte
  const larghi = strati.map((s) => gsap.quickSetter(s, 'scaleX'));
  const alti = strati.map((s) => gsap.quickSetter(s, 'scaleY'));
  const fuocoX = gsap.quickSetter(img, 'scaleX');
  const fuocoY = gsap.quickSetter(img, 'scaleY');
  const piano = gsap.parseEase('power2.out');

  // mezza larghezza e mezza altezza della sezione, spessore di una cornice,
  // mezza altezza della prima cornice quando la foto ha riempito tutto
  let MW = 1, MH = 1, passo = 0, cima = 1;
  const misura = () => {
    MW = (box.clientWidth || innerWidth) / 2;
    MH = (box.clientHeight || innerHeight) / 2;
    passo = Math.max(MW * 0.085, 22);
    // le cornici crescono con le proporzioni della sezione ma hanno lo stesso
    // spessore sui due assi: si conta col lato che si copre per ultimo
    cima = MH + K * passo * Math.max(1, MH / MW) + 1;
  };

  const disegna = (p: number) => {
    const h = cima * p;
    const w = (h * MW) / MH;
    strati.forEach((_, k) => {
      larghi[k]!(limita((w - k * passo) / MW));
      alti[k]!(limita((h - k * passo) / MH));
    });
    const su = Math.max(0, MH - Math.max(0, h - K * passo));
    const lati = Math.max(0, MW - Math.max(0, w - K * passo));
    quadro.style.clipPath = `inset(${su}px ${lati}px ${su}px ${lati}px)`;
    const z = 1.18 - 0.18 * piano(p);
    fuocoX(z);
    fuocoY(z);
  };

  ScrollTrigger.addEventListener('refreshInit', misura);
  misura();
  disegna(0);
  const st = ScrollTrigger.create({
    trigger: box,
    // il centro della sezione entra quando la sua cima è a metà schermo:
    // si parte poco prima, così la prima cornice si vede nascere
    start: 'top 58%',
    end: 'top top',
    onRefresh: (s) => disegna(s.progress),
    onUpdate: (s) => disegna(s.progress),
  });

  return () => {
    ScrollTrigger.removeEventListener('refreshInit', misura);
    st.kill();
    box.classList.remove('vivo');
    quadro.style.clipPath = '';
    gsap.set([img, ...strati], { clearProps: 'transform' });
  };
}
