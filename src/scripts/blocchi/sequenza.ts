/**
 * La sequenza (blocco "sequenza" del testo di un lavoro). Idea da
 * CodegridPro, "Prototype Studio": il palco si ferma, una colonna di foto sale
 * al centro, il numero e i nomi cambiano con lei. Qui il centro è il mirino
 * del sito, fermo: le foto ci passano dentro una alla volta (lo stesso gesto
 * della sala in home, in verticale), e lo scorrimento si aggancia a una foto
 * alla volta.
 *
 * Una variabile, p da 0 a N-1, muove colonna, opacità, numero e nomi. Senza
 * movimento resta la colonna di foto con le didascalie.
 */
import { gsap, ScrollTrigger, $, $$, due, limita, largo } from '../motore';

export function sequenza(box: HTMLElement): () => void {
  const colonna = $('.c-seq-foto', box);
  const ora = $('.c-seq-ora', box);
  const voci = colonna ? ([...colonna.children] as HTMLElement[]) : [];
  const nomi = $$('.c-seq-nomi li', box);
  const N = voci.length;
  if (!colonna || N < 2) return () => {};
  box.classList.add('vivo');
  // le foto vicine restano a vista ma tenui; sul telefono passano sotto il
  // titolo e il nome, quindi più tenui ancora
  const minimo = largo() ? 0.28 : 0.1;

  let centri: number[] = [];
  let mezzo = 0;
  const misura = () => {
    centri = voci.map((v) => v.offsetTop + v.offsetHeight / 2);
    mezzo = box.clientHeight / 2;
  };

  let attuale = -1;
  const disegna = (p: number) => {
    const i = Math.min(N - 2, Math.floor(p));
    const c = centri[i]! + (centri[i + 1]! - centri[i]!) * (p - i);
    gsap.set(colonna, { y: mezzo - c });
    voci.forEach((v, k) => gsap.set(v, { opacity: minimo + (1 - minimo) * limita(1 - Math.abs(p - k)) }));
    const k = Math.round(p);
    if (k === attuale) return;
    attuale = k;
    nomi.forEach((n, j) => n.classList.toggle('attivo', j === k));
    if (ora) ora.textContent = due(k + 1);
  };

  const stato = { p: 0 };
  const segui = gsap.quickTo(stato, 'p', { duration: 0.5, ease: 'power3.out', onUpdate: () => disegna(stato.p) });
  misura();
  disegna(0);
  const st = ScrollTrigger.create({
    trigger: box,
    start: 'top top',
    end: () => `+=${innerHeight * (N - 1) * 0.8}`,
    pin: true,
    invalidateOnRefresh: true,
    snap: { snapTo: 1 / (N - 1), duration: { min: 0.3, max: 0.8 }, delay: 0.08, ease: 'power2.inOut' },
    onRefresh: () => { misura(); disegna(stato.p); },
    onUpdate: (s) => segui(s.progress * (N - 1)),
  });

  return () => {
    st.kill();
    box.classList.remove('vivo');
    gsap.set([colonna, ...voci], { clearProps: 'all' });
    nomi.forEach((n) => n.classList.remove('attivo'));
  };
}
