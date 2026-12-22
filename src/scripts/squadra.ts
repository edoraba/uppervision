/**
 * La squadra in Studio: puntando un nome (o portandoci il fuoco, o
 * scorrendo quando non c'è un puntatore) il suo ritratto si apre nel mirino
 * dal centro, come un otturatore, sopra quello di prima, e la riga si apre.
 * Sul telefono il mirino non c'è e le righe sono già aperte.
 */
import { gsap, ScrollTrigger, $, $$, largo, onPage, puntatore, ridotto } from './motore';

onPage(() => {
  const sezione = $('[data-squadra]');
  if (!sezione) return;
  const foto = $('[data-sq-foto]', sezione)!;
  const dida = $('[data-sq-dida]', sezione)!;
  const ritratti = [...foto.children] as HTMLElement[];
  const voci = $$('[data-sq-voce]', sezione);
  const nomi = voci.map((v) => $('h3', v)!.textContent!.trim());
  const ruoli = voci.map((v) => $('.sq-ruolo', v)!.textContent!.trim()).map((r) => r.charAt(0).toLowerCase() + r.slice(1));
  // di solito la prima; nell'anteprima della dashboard quella che si sta scrivendo
  let attiva = Math.max(0, voci.findIndex((v) => v.classList.contains('su')));
  let sopra = 1;

  // sul telefono le righe sono tutte aperte
  if (!largo()) voci.forEach((v) => $('button', v)!.setAttribute('aria-expanded', 'true'));

  const mostra = (k: number) => {
    const r = ritratti[k];
    if (k === attiva || !r) return;
    attiva = k;
    voci.forEach((v, j) => {
      v.classList.toggle('su', j === k);
      $('button', v)!.setAttribute('aria-expanded', String(j === k));
    });
    dida.textContent = `${nomi[k]}, ${ruoli[k]}`;
    gsap.killTweensOf([r, r.firstElementChild]);
    r.style.zIndex = String(++sopra);
    r.classList.add('su');
    if (ridotto()) {
      ritratti.forEach((x) => x !== r && x.classList.remove('su'));
      return;
    }
    gsap.fromTo(r, { clipPath: 'inset(50% 50% 50% 50%)' }, {
      clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'scatto',
      onComplete: () => ritratti.forEach((x) => x !== r && x.classList.remove('su')),
    });
    gsap.fromTo(r.firstElementChild, { scale: 1.25 }, { scale: 1, duration: 1.2, ease: 'scatto' });
  };

  const via: (() => void)[] = [];
  voci.forEach((v, k) => {
    const entra = () => largo() && puntatore() && mostra(k);
    const scegli = () => largo() && mostra(k);
    const bottone = $('button', v)!;
    v.addEventListener('pointerenter', entra);
    bottone.addEventListener('focus', scegli);
    bottone.addEventListener('click', scegli);
    via.push(() => {
      v.removeEventListener('pointerenter', entra);
      bottone.removeEventListener('focus', scegli);
      bottone.removeEventListener('click', scegli);
    });
  });
  // senza puntatore (tavoletta larga) la riga attiva è quella a metà schermo
  const trigger = voci.map((v, k) => ScrollTrigger.create({
    trigger: v, start: 'top 55%', end: 'bottom 55%',
    onToggle: (s) => s.isActive && largo() && !puntatore() && mostra(k),
  }));
  return () => {
    via.forEach((f) => f());
    trigger.forEach((t) => t.kill());
    gsap.killTweensOf(ritratti);
  };
});
