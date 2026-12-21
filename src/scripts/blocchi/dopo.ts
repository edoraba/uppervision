/**
 * Il prossimo lavoro, in fondo alla pagina di un lavoro. Idea da CodegridPro,
 * "Chandebootcamp": una soglia ferma, dal bordo basso salgono strati che si
 * allargano e dentro l'ultimo si scopre la sezione dopo. Riscritta con il
 * gesto del sito, inquadrare: gli strati sono cornici ad angoli vivi con le
 * proporzioni dello schermo, dal vuoto all'inchiostro, una dentro l'altra
 * come passe-partout; dentro l'ultima sale la foto del prossimo lavoro, che
 * si ferma con il titolo bianco dove stava quello scuro.
 *
 * Una variabile, il progresso del palco fermo, muove cornici, ritaglio e
 * foto. Conti come l'originale: la vista sotto la soglia parte a
 * `corsa - H` e arriva in cima quando il palco si libera, il palco non
 * aggiunge spazio (pinSpacing false). Senza movimento resta la vista: la foto
 * del prossimo lavoro con il titolo, un link.
 */
import { gsap, ScrollTrigger, $, $$, limita } from '../motore';

export function dopo(box: HTMLElement): () => void {
  const soglia = $('[data-dopo-soglia]', box);
  const vista = $('[data-dopo-vista]', box);
  const img = vista ? $('img', vista) : null;
  const strati = soglia ? $$('[data-dopo-strati] i', soglia) : [];
  if (!soglia || !vista || !img || !strati.length) return () => {};
  box.classList.add('vivo');

  // la foto è la cornice numero K, dentro l'ultima
  const K = strati.length;
  const larghi = strati.map((s) => gsap.quickSetter(s, 'scaleX'));
  const alti = strati.map((s) => gsap.quickSetter(s, 'scaleY'));
  // quickSetter non conosce 'scale': i due assi a parte
  const fuocoX = gsap.quickSetter(img, 'scaleX');
  const fuocoY = gsap.quickSetter(img, 'scaleY');
  const piano = gsap.parseEase('power2.out');

  let W = 1, H = 1, V = 1, passo = 0, f = 1, cima = 1, parte = 0, corsa = 1;
  const misura = () => {
    W = soglia.clientWidth || innerWidth;
    H = soglia.clientHeight || innerHeight;
    V = vista.offsetHeight || H;
    passo = Math.max(W * 0.06875, 48);
    // una cornice con le proporzioni dello schermo, centrata sul bordo basso:
    // mezza larghezza = mezza altezza * W / 2H. Sul telefono, stretto e alto,
    // a coprire per ultima è la larghezza, quindi si conta col lato peggiore.
    f = Math.max(1, (2 * H) / W);
    cima = H + K * passo * f + 2;
    parte = (K * passo * f) / cima; // da qui la foto comincia ad aprirsi
    corsa = (H * 0.9) / (1 - parte); // e la vista è già al 90% dello schermo
    vista.style.marginTop = `${corsa - H}px`;
  };

  const disegna = (p: number) => {
    const h = cima * p;
    const w = (h * W) / (2 * H);
    strati.forEach((_, k) => {
      larghi[k]!(Math.max(0, w - k * passo) / (W / 2));
      alti[k]!(Math.max(0, h - k * passo) / H);
    });
    const hk = h - K * passo;
    const wk = w - K * passo;
    if (hk <= 0 || wk <= 0) {
      vista.style.clipPath = 'inset(100% 0% 0% 0%)';
    } else {
      // la cornice della foto, riportata nel riquadro della vista, che sta
      // sotto la soglia di corsa * (1 - p)
      const t = corsa * (1 - p);
      const su = Math.max(0, H - hk - t);
      const giu = Math.max(0, V - (H + hk - t));
      const lati = Math.max(0, W / 2 - wk);
      vista.style.clipPath = `inset(${su}px ${lati}px ${giu}px ${lati}px)`;
    }
    const z = 1.18 - 0.18 * piano(limita((p - parte) / (1 - parte)));
    fuocoX(z);
    fuocoY(z);
  };

  ScrollTrigger.addEventListener('refreshInit', misura);
  misura();
  disegna(0);
  const st = ScrollTrigger.create({
    trigger: soglia,
    start: 'top top',
    end: () => `+=${corsa}`,
    pin: true,
    pinSpacing: false,
    invalidateOnRefresh: true,
    onRefresh: (s) => disegna(s.progress),
    onUpdate: (s) => disegna(s.progress),
  });

  return () => {
    ScrollTrigger.removeEventListener('refreshInit', misura);
    st.kill();
    box.classList.remove('vivo');
    vista.style.marginTop = '';
    vista.style.clipPath = '';
    gsap.set([img, ...strati], { clearProps: 'transform' });
  };
}
