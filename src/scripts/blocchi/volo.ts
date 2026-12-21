/**
 * Il volo (blocco "volo" del testo di un lavoro). Idea da CodegridPro,
 * "Two26 timeline": una linea che si disegna scorrendo e accende le tappe
 * che tocca. Qui la linea è la traccia del drone: passa dai segni delle
 * tappe (misurati nella pagina, non disegnati a mano), avanza con la pagina e
 * porta in testa un quadratino ciano, il drone.
 *
 * Senza movimento la traccia è già tutta disegnata e le tappe sono accese.
 * Senza JavaScript restano le tappe in colonna.
 */
import { gsap, ScrollTrigger, $, $$, ridotto } from '../motore';

/**
 * La rotta, come una linea di metropolitana: scende dritta da ogni segno
 * finché il suo testo non finisce, curva solo nel vuoto tra due tappe (una
 * cubica a tangenti verticali) e cala dritta nel segno dopo. Così non passa
 * mai sopra un testo, e la y cresce sempre: serve a legarla allo scorrimento.
 */
function rotta(punti: [number, number][], cime: number[], fondi: number[], alto: number): string {
  const [x0, y0] = punti[0]!;
  let d = `M ${x0} 0 L ${x0} ${y0}`;
  for (let i = 0; i < punti.length - 1; i++) {
    const [xa] = punti[i]!;
    const [xb, yb] = punti[i + 1]!;
    let da = Math.max(fondi[i]! + 10, punti[i]![1]);
    let a = Math.min(cime[i + 1]! - 10, yb);
    if (a - da < 24) da = a = (da + a) / 2;
    const m = (da + a) / 2;
    d += ` L ${xa} ${da} C ${xa} ${m}, ${xb} ${m}, ${xb} ${a} L ${xb} ${yb}`;
  }
  const [xn] = punti.at(-1)!;
  return `${d} L ${xn} ${alto}`;
}

export function volo(box: HTMLElement): () => void {
  const campo = $('.c-volo-campo', box);
  const svg = $<SVGSVGElement>('.c-volo-svg', box);
  const traccia = $<SVGPathElement>('.c-volo-traccia', box);
  const fatto = $<SVGPathElement>('.c-volo-fatto', box);
  const drone = $<SVGRectElement>('.c-volo-drone', box);
  const tappe = $$('.c-volo-tappa', box);
  if (!campo || !svg || !traccia || !fatto || !drone || tappe.length < 2) return () => {};
  const segni = tappe.map((t) => $('.c-volo-segno', t)!);
  const testi = tappe.map((t) => $('.c-volo-testo', t)!);
  const fermo = ridotto();
  box.classList.add('vivo');

  // misure: i centri dei segni nel campo, la lunghezza della traccia per altezza
  let lunga = 0;
  let campioni: { l: number; y: number }[] = [];
  let quote: number[] = [];
  let alto = 1;
  const misura = () => {
    const c = campo.getBoundingClientRect();
    alto = c.height;
    svg.setAttribute('viewBox', `0 0 ${c.width} ${c.height}`);
    const punti = segni.map((s) => {
      const r = s.getBoundingClientRect();
      return [r.left - c.left + r.width / 2, r.top - c.top + r.height / 2] as [number, number];
    });
    quote = punti.map((p) => p[1]);
    const cime = tappe.map((t) => t.getBoundingClientRect().top - c.top);
    const fondi = tappe.map((t) => t.getBoundingClientRect().bottom - c.top);
    // la traccia entra dall'alto e esce in basso, come un volo che passa
    const d = rotta(punti, cime, fondi, c.height);
    traccia.setAttribute('d', d);
    fatto.setAttribute('d', d);
    lunga = fatto.getTotalLength();
    campioni = Array.from({ length: 401 }, (_, i) => {
      const l = (i / 400) * lunga;
      return { l, y: fatto.getPointAtLength(l).y };
    });
    fatto.style.strokeDasharray = `${lunga}`;
  };
  const lunghezzaA = (y: number) => {
    const k = campioni.findIndex((s) => s.y >= y);
    if (k < 0) return lunga;
    if (k === 0) return 0;
    const a = campioni[k - 1]!;
    const b = campioni[k]!;
    return a.l + (b.l - a.l) * ((y - a.y) / (b.y - a.y || 1));
  };

  const accese = tappe.map(() => false);
  const accendi = (k: number, si: boolean, subito = false) => {
    if (accese[k] === si) return;
    accese[k] = si;
    tappe[k]!.classList.toggle('accesa', si);
    // spente sono invisibili, non sbiadite: un testo a metà tono non si legge
    if (subito) gsap.set(testi[k]!, { autoAlpha: si ? 1 : 0, y: 0 });
    else gsap.to(testi[k]!, { autoAlpha: si ? 1 : 0, y: si ? 0 : 18, duration: si ? 0.9 : 0.35, ease: si ? 'expo.out' : 'power2.in', overwrite: true });
  };

  const disegna = (p: number) => {
    const y = p * alto;
    const l = lunghezzaA(y);
    fatto.style.strokeDashoffset = `${lunga - l}`;
    const q = fatto.getPointAtLength(l);
    drone.setAttribute('transform', `translate(${q.x} ${q.y})`);
    quote.forEach((qy, k) => accendi(k, y >= qy - 2));
  };

  if (fermo) {
    misura();
    tappe.forEach((_, k) => accendi(k, true, true));
    fatto.style.strokeDashoffset = '0';
    drone.style.display = 'none';
    const dopo = () => { misura(); fatto.style.strokeDashoffset = '0'; };
    ScrollTrigger.addEventListener('refresh', dopo);
    return () => {
      ScrollTrigger.removeEventListener('refresh', dopo);
      box.classList.remove('vivo');
    };
  }

  gsap.set(testi, { autoAlpha: 0, y: 18 });
  let ultimo = 0;
  const st = ScrollTrigger.create({
    trigger: campo,
    start: 'top 62%',
    end: 'bottom 62%',
    onRefresh: (s) => { misura(); disegna(s.progress); },
    onUpdate: (s) => { ultimo = s.progress; disegna(ultimo); },
  });
  misura();
  disegna(st.progress || ultimo);

  return () => {
    st.kill();
    box.classList.remove('vivo');
    gsap.set(testi, { clearProps: 'all' });
    tappe.forEach((t) => t.classList.remove('accesa'));
  };
}
