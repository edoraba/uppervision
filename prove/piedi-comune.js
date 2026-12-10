// Lab, sesto giro: tre piedi per il sito. Codice usa e getta: quello scelto
// si riscrive in src/components/telaio/Piede.astro.
import { FOTO, wix, LOGO, motore, attendi, ridotto } from './sezioni-comune.js';
export { FOTO, wix, motore, attendi, ridotto };

// gli stessi dati di src/dati/studio.ts e del piede di oggi
export const D = {
  email: 'info@uppervision.it',
  telefoni: [['Ufficio', '+39 011 4368611'], ['Mobile', '+39 329 3983635']],
  via: 'Strada alla Villa d’Agliè',
  citta: 'Torino, Piemonte',
  piva: '11123700012',
  social: ['Instagram', 'YouTube', 'Facebook'],
  sito: [['Home', 0], ['Lavori', 12], ['Studio', 0], ['Contatti', 0]],
  rilievo: ['Fotogrammetria e topografia', 'Rilievi laser scanner', 'Ispezioni e monitoraggio'],
  immagine: ['Riprese aeree e video', 'Fotografia di architettura'],
  settori: ['Yachting', 'Immobiliare', 'Industria', 'Architettura e cantieri', 'Territorio e turismo', 'Beni culturali'],
};

export const freccia = '<svg class="icona" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const frecciaSu = '<svg class="icona" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 7-7 7 7M12 19V5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// il marchio vero, ricostruito come in src/lib/marchio.ts
const R = { interno: [133, 212], esterno: [245, 324] };
const Q = { ad: { a: [270, 360], d: [1, -1] }, as: { a: [180, 270], d: [-1, -1] }, bs: { a: [90, 180], d: [-1, 1] }, bd: { a: [0, 90], d: [1, 1] } };
const PEZZI = [['interno', 'as', '#8acbf1'], ['interno', 'ad', '#26b4e9'], ['interno', 'bs', '#26b4e9'], ['esterno', 'ad', '#26b4e9'], ['esterno', 'bs', '#26b4e9'], ['esterno', 'bd', '#8acbf1']];
const punto = (r, g) => { const t = (g * Math.PI) / 180; return `${(r * Math.cos(t)).toFixed(2)} ${(r * Math.sin(t)).toFixed(2)}`; };
const settore = ([r1, r2], [a0, a1]) => `M${punto(r2, a0)} A${r2} ${r2} 0 0 1 ${punto(r2, a1)} L${punto(r1, a1)} A${r1} ${r1} 0 0 0 ${punto(r1, a0)} Z`;
export const marchio = (classe = '') => `<svg class="${classe}" viewBox="-332 -332 664 664" aria-hidden="true">${PEZZI.map(([an, q, c]) => `<g class="pezzo ${an}" transform="translate(${Q[q].d[0] * 4.5} ${Q[q].d[1] * 4.5})"><path d="${settore(R[an], Q[q].a)}" fill="${c}"/></g>`).join('')}</svg>`;

export const PROVE = [['piede-a.html', 'A. Inquadratura'], ['piede-b.html', 'B. Indice'], ['piede-c.html', 'C. Firma']];

/** Testata finta, la fine di una pagina prima del piede, barra del lab. */
export function contesto() {
  const qui = location.pathname.split('/').pop();
  document.body.insertAdjacentHTML('afterbegin', `
    <div class="finta-testa" aria-hidden="true"><img src="${LOGO}" alt="" /><p>Lavori · Servizi · Settori · Studio</p></div>
    <main class="pagina" data-pagina aria-hidden="true">
      <section class="fine griglia">
        <p class="etichetta">Lo studio</p>
        <p class="fine-frase">Dal <em>2010</em>, a Torino, siamo <em>architetti e piloti</em> nella stessa squadra e misuriamo i luoghi con un laser scanner <em>Leica BLK360</em> per consegnarli a chi li progetta.</p>
        <p class="etichetta fine-sotto">Hanno guardato un luogo con noi</p>
        <p class="fine-clienti">Riva · AB Yachts · Regione Piemonte · OGR Torino · Alta Langa · Costa Smeralda</p>
      </section>
    </main>`);
  document.body.insertAdjacentHTML('beforeend', `<nav class="lab" aria-label="Prove">${PROVE.map(([h, t]) => `<a href="${h}"${h === qui ? ' aria-current="page"' : ''}>${t}</a>`).join('')}<a href="https://uppervision.redergo.net/" class="lungo">Oggi</a></nav>`);
}

/** Le righe di un titolo salgono dalla loro maschera, legate allo scorrimento. */
export function righe(el, trigger, opz = {}) {
  const { gsap, SplitText } = window;
  const s = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'riga' });
  // maschera più alta della riga: non taglia gambe e accenti
  s.masks.forEach((m) => Object.assign(m.style, { paddingBlock: '0.14em', marginBlock: '-0.14em' }));
  if (ridotto) return s;
  gsap.from(s.lines, { yPercent: 130, duration: 1.1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger, start: opz.start ?? 'top 80%', once: true } });
  return s;
}
