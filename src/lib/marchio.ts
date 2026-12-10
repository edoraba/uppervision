/**
 * Il marchio di Uppervision ricostruito in SVG dal PNG del sito attuale
 * (1595x840). Misure prese sui pixel: anello interno 133-212, anello esterno
 * 245-324, fessura di 9 px su entrambi gli assi. Sei pezzi, come nel logo.
 * Serve all'apertura (il marchio come obiettivo) e al disegno del piede.
 */
export const CIANO = '#26b4e9';
export const AZZURRO = '#8acbf1';

const R = { interno: [133, 212], esterno: [245, 324] } as const;
const MEZZA = 4.5;

type Quadrante = 'ad' | 'as' | 'bs' | 'bd';
const Q: Record<Quadrante, { a: [number, number]; d: [number, number] }> = {
  ad: { a: [270, 360], d: [1, -1] },
  as: { a: [180, 270], d: [-1, -1] },
  bs: { a: [90, 180], d: [-1, 1] },
  bd: { a: [0, 90], d: [1, 1] },
};

const PEZZI: { anello: keyof typeof R; q: Quadrante; colore: string }[] = [
  { anello: 'interno', q: 'as', colore: AZZURRO },
  { anello: 'interno', q: 'ad', colore: CIANO },
  { anello: 'interno', q: 'bs', colore: CIANO },
  { anello: 'esterno', q: 'ad', colore: CIANO },
  { anello: 'esterno', q: 'bs', colore: CIANO },
  { anello: 'esterno', q: 'bd', colore: AZZURRO },
];

const punto = (r: number, gradi: number) => {
  const t = (gradi * Math.PI) / 180;
  return `${(r * Math.cos(t)).toFixed(2)} ${(r * Math.sin(t)).toFixed(2)}`;
};
const settore = ([r1, r2]: readonly [number, number], [a0, a1]: [number, number]) =>
  `M${punto(r2, a0)} A${r2} ${r2} 0 0 1 ${punto(r2, a1)} L${punto(r1, a1)} A${r1} ${r1} 0 0 0 ${punto(r1, a0)} Z`;

/** SVG del marchio. `tratto`: solo contorno (disegni grandi), altrimenti pieno a colori. */
export function marchioSVG({ classe = '', tratto = '' }: { classe?: string; tratto?: string } = {}) {
  const pezzi = PEZZI.map((p) => {
    const { a, d } = Q[p.q];
    const stile = tratto
      ? `fill="none" stroke="${tratto}" stroke-width="1" vector-effect="non-scaling-stroke"`
      : `fill="${p.colore}"`;
    return `<g class="pezzo ${p.anello}" transform="translate(${d[0] * MEZZA} ${d[1] * MEZZA})"><path d="${settore(R[p.anello], a)}" ${stile}/></g>`;
  }).join('');
  return `<svg class="${classe}" viewBox="-332 -332 664 664" aria-hidden="true" focusable="false">${pezzi}</svg>`;
}

/**
 * Il marchio come maschera CSS: i sei pezzi più il foro pieno (la lente), in
 * data URI. Il foro lascia la fessura attorno, come nel logo.
 */
export function marchioMaschera() {
  const pezzi = PEZZI.map((p) => {
    const { a, d } = Q[p.q];
    return `<path transform="translate(${d[0] * MEZZA} ${d[1] * MEZZA})" d="${settore(R[p.anello], a)}"/>`;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-332 -332 664 664">${pezzi}<circle r="${R.interno[0] - 2 * MEZZA}"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** Raggio del foro pieno della maschera, in frazione del lato del viewBox. */
export const LENTE = (R.interno[0] - 2 * MEZZA) / 664;

/** Raggio del foro centrale, in frazione del lato del viewBox. */
export const FORO = R.interno[0] / 664;
