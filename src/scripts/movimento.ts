import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

/**
 * Impianto del movimento, senza coreografia: quella arriva con il concept
 * (vedi .claude/skills/awwwards/references/engine.md e motion.md).
 *
 * Regole che valgono gia' da ora:
 * - un solo orologio: Lenis gira sul ticker di GSAP, nessun requestAnimationFrame
 *   nostro e nessun listener di scroll;
 * - con prefers-reduced-motion niente scroll morbido e niente scrub;
 * - tutto quello che una pagina accende si spegne in fermaMovimento(), che il
 *   layout chiama prima di ogni scambio di pagina.
 */

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;
let contesto: gsap.Context | null = null;
const avanza = (tempo: number) => lenis?.raf(tempo * 1000);

const ridotto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function avviaMovimento() {
  if (!ridotto() && !lenis) {
    lenis = new Lenis({ autoRaf: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(avanza);
    gsap.ticker.lagSmoothing(0);
  }

  contesto = gsap.context(() => {
    // Qui le animazioni della pagina, registrate per attributo data-*.
  });

  ScrollTrigger.refresh();
}

export function fermaMovimento() {
  contesto?.revert();
  contesto = null;
  ScrollTrigger.getAll().forEach((t) => t.kill());
}
