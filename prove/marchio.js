// Il marchio di Uppervision ricostruito in SVG dal PNG del sito attuale
// (adfa9a_2ee78a97d7b940f4adac8ea6c9b897e3~mv2.png, 1595x840).
// Misure prese sui pixel: centro (390, 412), anello interno 133-212,
// anello esterno 245-324, fessura di 9 px su entrambi gli assi.

export const LOGO_PNG = 'https://static.wixstatic.com/media/adfa9a_2ee78a97d7b940f4adac8ea6c9b897e3~mv2.png';
export const CIANO = '#26b4e9';
export const AZZURRO = '#8acbf1';

const R = { interno: [133, 212], esterno: [245, 324] };
const MEZZA = 4.5;

// quadranti in coordinate SVG (y in basso): angoli di inizio e fine, verso dello spostamento
const Q = {
  ad: { a: [270, 360], d: [1, -1] }, // alto destra
  as: { a: [180, 270], d: [-1, -1] }, // alto sinistra
  bs: { a: [90, 180], d: [-1, 1] }, // basso sinistra
  bd: { a: [0, 90], d: [1, 1] }, // basso destra
};

// i sei pezzi del marchio, come nel logo
export const PEZZI = [
  { anello: 'interno', q: 'as', colore: AZZURRO },
  { anello: 'interno', q: 'ad', colore: CIANO },
  { anello: 'interno', q: 'bs', colore: CIANO },
  { anello: 'esterno', q: 'ad', colore: CIANO },
  { anello: 'esterno', q: 'bs', colore: CIANO },
  { anello: 'esterno', q: 'bd', colore: AZZURRO },
];

const punto = (r, gradi) => {
  const t = (gradi * Math.PI) / 180;
  return `${(r * Math.cos(t)).toFixed(2)} ${(r * Math.sin(t)).toFixed(2)}`;
};

function settore([r1, r2], [a0, a1]) {
  return `M${punto(r2, a0)} A${r2} ${r2} 0 0 1 ${punto(r2, a1)} L${punto(r1, a1)} A${r1} ${r1} 0 0 0 ${punto(r1, a0)} Z`;
}

/** SVG del marchio. `tratto` = solo contorno (per i disegni grandi), altrimenti pieno a colori. */
export function marchioSVG({ classe = '', tratto = null } = {}) {
  const pezzi = PEZZI.map((p) => {
    const { a, d } = Q[p.q];
    const stile = tratto
      ? `fill="none" stroke="${tratto}" stroke-width="1" vector-effect="non-scaling-stroke"`
      : `fill="${p.colore}"`;
    return `<g class="pezzo ${p.anello}" transform="translate(${d[0] * MEZZA} ${d[1] * MEZZA})"><path d="${settore(R[p.anello], a)}" ${stile}/></g>`;
  }).join('');
  return `<svg class="${classe}" viewBox="-332 -332 664 664" aria-hidden="true">${pezzi}</svg>`;
}

/** Raggio del foro centrale, in frazione del lato del viewBox. */
export const FORO = R.interno[0] / 664;
