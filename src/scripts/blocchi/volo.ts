/**
 * Il volo (blocco "volo" del testo di un lavoro): una giornata in tappe.
 *
 * Rifatto il 21-12-2026. La prima versione disegnava la traccia del drone a
 * zig zag tra le tappe (idea "Two26 timeline" di CodegridPro) e nascondeva i
 * testi già passati: troppo dispositivo, e non piaceva. Ora è tipografia:
 * l'elenco delle tappe a destra, a sinistra l'ora grande che resta ferma
 * mentre si scorre e gira cifra per cifra, come un contatore, quando una
 * tappa arriva a metà schermo. Sotto l'ora un filo segna quanta giornata è
 * passata, e la tappa corrente ha il quadratino ciano.
 *
 * Senza movimento l'ora cambia senza girare e il filo va a scatti, una tappa
 * alla volta. Su telefono l'ora grande non c'è: ogni tappa porta la sua.
 * Senza JavaScript resta l'elenco.
 */
import { gsap, ScrollTrigger, $, $$, due, ridotto } from '../motore';

export function volo(box: HTMLElement): () => void {
  const ora = $('.c-volo-ora', box);
  const conto = $('.c-volo-conto span', box);
  const filo = $('.c-volo-giorno i', box);
  const elenco = $('.c-volo-tappe', box);
  const tappe = $$('.c-volo-tappa', box);
  if (!ora || !filo || !elenco || tappe.length < 2) return () => {};
  const fermo = ridotto();
  const N = tappe.length;
  box.classList.add('vivo');

  // le ore, tutte lunghe uguali (allineate a destra) perché ogni colonna
  // di cifre giri per conto suo; una tappa senza ora prende il suo numero
  const scritte = tappe.map((t, k) => $('.c-volo-quando', t)?.textContent?.trim() || due(k + 1));
  const lungo = Math.max(...scritte.map((s) => s.length));
  const ore = scritte.map((s) => s.padStart(lungo, ' '));
  const vuoto = (c: string) => (c === ' ' ? '\u00a0' : c);

  ora.replaceChildren();
  const colonne = Array.from({ length: lungo }, (_, i) => {
    const col = document.createElement('span');
    col.className = 'c-volo-cifra';
    const c = document.createElement('span');
    c.textContent = vuoto(ore[0]![i]!);
    col.append(c);
    ora.append(col);
    return col;
  });

  let attuale = 0;
  const segna = (k: number) => {
    tappe.forEach((t, i) => t.classList.toggle('ora', i === k));
    if (conto) conto.textContent = due(k + 1);
    if (fermo) gsap.set(filo, { scaleX: (k + 1) / N });
  };

  /** L'ora della tappa k: ogni cifra che cambia sale (o scende, tornando indietro). */
  const mostra = (k: number) => {
    if (k === attuale) return;
    const verso = k > attuale ? 1 : -1;
    attuale = k;
    segna(k);
    colonne.forEach((col, i) => {
      // i resti di un giro interrotto: resta solo l'ultima cifra, al suo posto
      const dentro = [...col.children] as HTMLElement[];
      dentro.slice(0, -1).forEach((e) => { gsap.killTweensOf(e); e.remove(); });
      const prima = dentro.at(-1)!;
      gsap.killTweensOf(prima);
      gsap.set(prima, { yPercent: 0 });
      const c = vuoto(ore[k]![i]!);
      if (prima.textContent === c) return;
      if (fermo) { prima.textContent = c; return; }
      const dopo = document.createElement('span');
      dopo.textContent = c;
      col.append(dopo);
      const ritardo = i * 0.045;
      gsap.fromTo(dopo, { yPercent: 105 * verso }, { yPercent: 0, duration: 0.95, delay: ritardo, ease: 'expo.out' });
      gsap.to(prima, { yPercent: -105 * verso, duration: 0.95, delay: ritardo, ease: 'expo.out', onComplete: () => prima.remove() });
    });
  };

  segna(0);
  // la tappa corrente è quella che occupa la metà dello schermo
  const passi = tappe.map((t, k) =>
    ScrollTrigger.create({
      trigger: t,
      start: 'top 55%',
      end: 'bottom 55%',
      onToggle: (s) => { if (s.isActive) mostra(k); },
    })
  );
  const inizio = ScrollTrigger.create({
    trigger: elenco,
    start: 'top 55%',
    onLeaveBack: () => mostra(0),
  });

  // il filo della giornata, legato allo scorrimento; le tappe entrano una volta
  const extra: (gsap.core.Tween | gsap.core.Timeline)[] = [];
  if (!fermo) {
    extra.push(
      gsap.fromTo(filo, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: elenco, start: 'top 55%', end: 'bottom 55%', scrub: true } })
    );
    tappe.forEach((t) => {
      extra.push(
        gsap.timeline({ scrollTrigger: { trigger: t, start: 'top 85%', once: true } })
          .from($$('.c-volo-quando, h3, .c-volo-testo p', t), { autoAlpha: 0, y: 22, duration: 1.1, ease: 'expo.out', stagger: 0.06 })
      );
    });
  }

  return () => {
    passi.forEach((s) => s.kill());
    inizio.kill();
    extra.forEach((t) => { t.scrollTrigger?.kill(); t.kill(); });
    colonne.forEach((col) => gsap.killTweensOf([...col.children]));
    box.classList.remove('vivo');
    tappe.forEach((t) => {
      t.classList.remove('ora');
      gsap.set($$('.c-volo-quando, h3, .c-volo-testo p', t), { clearProps: 'all' });
    });
    gsap.set(filo, { clearProps: 'all' });
    ora.replaceChildren();
  };
}
