// Lavori di prova per il secondo giro del lab: foto vere del sito attuale,
// titoli e luoghi di esempio.
import { FOTO, wix } from './lab.js';

export const LAVORI = [
  { foto: 'vela', titolo: 'Vela d’altura', servizio: 'Riprese aeree e video', luogo: 'Liguria' },
  { foto: 'villa', titolo: 'Casa nel verde', servizio: 'Fotografia di architettura', luogo: 'Piemonte' },
  { foto: 'yachtZenit', titolo: 'Yacht a motore', servizio: 'Yachting', luogo: 'Costa Azzurra' },
  { foto: 'reggia', titolo: 'Residenza storica', servizio: 'Fotografia', luogo: 'Piemonte' },
  { foto: 'fiumeOrto', titolo: 'Rilievo fluviale', servizio: 'Fotogrammetria', luogo: 'Piemonte' },
  { foto: 'barcaNotte', titolo: 'Notte in mare', servizio: 'Yachting', luogo: 'Liguria' },
  { foto: 'landArt', titolo: 'Disegno nel campo', servizio: 'Riprese aeree e video', luogo: 'Langhe' },
  { foto: 'capannoni', titolo: 'Coperture industriali', servizio: 'Ispezioni e monitoraggio', luogo: 'Torino' },
  { foto: 'laguna', titolo: 'Laguna', servizio: 'Riprese aeree e video', luogo: 'Veneto' },
  { foto: 'cascina', titolo: 'Cascina a corte', servizio: 'Rilievo laser scanner', luogo: 'Piemonte' },
  { foto: 'cava', titolo: 'Cava sul fiume', servizio: 'Fotogrammetria', luogo: 'Valle d’Aosta' },
  { foto: 'neve', titolo: 'Inverno', servizio: 'Fotografia', luogo: 'Alpi' },
];

export const SERVIZI = [
  ['Riprese aeree e video', 'Film, spot e contenuti per marchi, eventi e territorio.'],
  ['Fotografia', 'Architettura, paesaggio e prodotto, da terra e dal cielo.'],
  ['Fotogrammetria', 'Ortofoto, modelli 3D e misure da immagini.'],
  ['Rilievi laser scanner', 'Nuvole di punti per edifici, impianti e cantieri.'],
  ['Ispezioni e monitoraggio', 'Coperture, facciate e infrastrutture, senza ponteggi.'],
];

export const src = (l, w = 1600) => wix(FOTO[l.foto], w);

const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Scroll morbido con Lenis, un solo ciclo di fotogrammi. Spento con reduced motion. */
export async function scorrimento() {
  if (ridotto) return null;
  const { default: Lenis } = await import('./vendor/lenis.mjs');
  const lenis = new Lenis({ lerp: 0.09 });
  const giro = (t) => {
    lenis.raf(t);
    requestAnimationFrame(giro);
  };
  requestAnimationFrame(giro);
  return lenis;
}

/** Porta il testo di `el` a riempire esattamente la larghezza del suo contenitore. */
export function adatta(el) {
  const fai = () => {
    el.style.fontSize = '100px';
    const w = el.scrollWidth;
    const box = el.parentElement.clientWidth - parseFloat(getComputedStyle(el.parentElement).paddingLeft) - parseFloat(getComputedStyle(el.parentElement).paddingRight);
    el.style.fontSize = `${(100 * box) / w}px`;
  };
  document.fonts.ready.then(fai);
  addEventListener('resize', fai);
  fai();
}

/** Aggiunge la classe `in` quando l'elemento entra nello schermo. Una volta sola. */
export function svela(selettore, soglia = 0.12) {
  const io = new IntersectionObserver(
    (voci) =>
      voci.forEach((v) => {
        if (v.isIntersecting) {
          v.target.classList.add('in');
          io.unobserve(v.target);
        }
      }),
    { threshold: soglia, rootMargin: '0px 0px -6% 0px' },
  );
  document.querySelectorAll(selettore).forEach((el) => io.observe(el));
}
