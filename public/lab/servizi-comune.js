// Lab, quarto giro: base comune delle tre prove per la sezione Servizi.
// Codice usa e getta: la versione scelta si riscrive in Astro.

const W = (f) => `adfa9a_${f}`;
export const FOTO = {
  laguna: W('1fd5cf47356c40f5afe71b362ad3c955~mv2_d_2292_1284_s_2.jpg'),
  villa: W('3a88c8fcd0d54663bd77bb3a3f8e9fcf~mv2_d_2800_1867_s_2.jpg'),
  fiumeOrto: W('bc0f3fd6bbd74444879b819a0099c859~mv2_d_2500_1215_s_2.jpg'),
  cascina: W('aaa7acec3d1a4efcb36f392db651c25b~mv2_d_2500_1658_s_2.jpg'),
  capannoni: W('f3b900e749de417c94989da0e7cac0b3~mv2.jpg'),
  reggia: W('b6eab92fa32c4f9ca6eda45573ad7c91~mv2_d_2500_1429_s_2.jpg'),
  landArt: W('69d31fafa5904d8db3f510857bca962e~mv2_d_2500_1710_s_2.jpg'),
  yacht: W('2c205840c72f408c9c5b9362cba1022d~mv2_d_3283_1847_s_2.jpg'),
};
export const wix = (file, w = 2000) => `https://static.wixstatic.com/media/${file}/v1/fit/w_${w},h_${w},q_85/${file}`;

// gli stessi testi di src/dati/catalogo.ts
export const SERVIZI = [
  { famiglia: 'Immagine e racconto', titolo: 'Riprese aeree', accento: 'e video', descrizione: 'Film, spot e contenuti per marchi, eventi e territorio, dal cielo e da terra, con la post-produzione in casa.', voci: ['Film e spot', 'Eventi', 'Territorio'], foto: 'laguna' },
  { famiglia: 'Immagine e racconto', titolo: 'Fotografia', accento: 'di architettura', descrizione: 'Edifici, interni e paesaggio, fotografati con l’occhio di chi li progetta.', voci: ['Architettura', 'Immobiliare', 'Yachting'], foto: 'villa' },
  { famiglia: 'Rilievo e misura', titolo: 'Fotogrammetria', accento: 'e topografia', descrizione: 'Ortofoto, modelli 3D e misure prese dalle immagini, consegnate pronte per il progetto.', voci: ['Ortofoto', 'Modelli 3D', 'Calcolo dei volumi'], foto: 'fiumeOrto' },
  { famiglia: 'Rilievo e misura', titolo: 'Rilievi', accento: 'laser scanner', descrizione: 'Nuvole di punti di edifici, interni e impianti con il Leica BLK360, da cui ricavare piante e sezioni.', voci: ['Nuvole di punti', 'Piante e sezioni', 'Stato di fatto'], foto: 'cascina' },
  { famiglia: 'Rilievo e misura', titolo: 'Ispezioni', accento: 'e monitoraggio', descrizione: 'Coperture, facciate e infrastrutture controllate da vicino e nel tempo, senza ponteggi.', voci: ['Coperture', 'Facciate', 'Impianti'], foto: 'capannoni' },
];
export const due = (n) => String(n).padStart(2, '0');
export const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const telefono = () => innerWidth <= 820;

const PROVE = [
  ['servizi-lamelle.html', 'A. Lamelle'],
  ['servizi-mirino.html', 'B. Mirino'],
  ['servizi-quinte.html', 'C. Quinte'],
];

/** Testata finta, contesto prima e dopo, barra del lab. */
export function cornice(sezione) {
  const qui = location.pathname.split('/').pop();
  document.body.insertAdjacentHTML('afterbegin', `
    <div class="finta-testa" aria-hidden="true"><img src="${wix('adfa9a_2ee78a97d7b940f4adac8ea6c9b897e3~mv2.png', 320)}" alt="" /><p>Lavori · Servizi · Settori · Studio</p></div>
    <section class="prima griglia">
      <p class="etichetta">Lavori</p>
      <h2>Ogni luogo ha la sua quota. <em>La cerchiamo.</em></h2>
      <div class="provini">${['reggia', 'landArt', 'yacht'].map((f) => `<img src="${wix(FOTO[f], 800)}" alt="" />`).join('')}</div>
    </section>`);
  sezione.insertAdjacentHTML('afterend', `
    <section class="dopo griglia">
      <p class="etichetta">Settori</p>
      <h2>Per chi lavoriamo.</h2>
      <ul class="righe"><li>Yachting</li><li>Immobiliare</li><li>Industria</li><li>Architettura e cantieri</li></ul>
    </section>
    <nav class="lab" aria-label="Prove">${PROVE.map(([h, t]) => `<a href="${h}"${h === qui ? ' aria-current="page"' : ''}>${t}</a>`).join('')}<a href="https://uppervision.redergo.net/#servizi">Oggi</a></nav>`);
}

/** Un solo orologio: Lenis sul ticker di GSAP. */
export async function motore() {
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger, window.CustomEase);
  if (window.CustomEase) window.CustomEase.create('scatto', 'M0,0 C0.071,0.505 0.192,0.726 0.318,0.852 0.45,0.984 0.504,1 1,1');
  if (ridotto) return null;
  const { default: Lenis } = await import('./vendor/lenis.mjs');
  const lenis = new Lenis({ lerp: 0.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

/** Titolo con l'accento in corsivo. */
export const titolo = (s) => `${s.titolo} <em>${s.accento}</em>`;

export const attendi = () => new Promise((ok) => (document.readyState === 'complete' ? ok() : addEventListener('load', ok, { once: true })));
