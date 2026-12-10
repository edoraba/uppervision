/** Testata finta, una sezione prima e una dopo, barra del lab delle prove sfera. */
import { FOTO, wix } from '../servizi-comune.js';

const PROVE = [
  ['sfera-home.html', 'A. Sfera in home'],
  ['sfera-servizio.html', 'B. Sfera nel servizio'],
];

export function contesto(sezione, qui, { prima = true } = {}) {
  document.body.insertAdjacentHTML('afterbegin', `
    <div class="finta-testa" aria-hidden="true"><img src="${wix('adfa9a_2ee78a97d7b940f4adac8ea6c9b897e3~mv2.png', 320)}" alt="" /><p>Lavori · Servizi · Settori · Studio</p></div>
    ${prima ? `<section class="prima griglia">
      <p class="etichetta">Servizi</p>
      <h2>Cinque modi di guardare un luogo. <em>Uno è da dentro.</em></h2>
      <div class="provini">${['reggia', 'landArt', 'yacht'].map((f) => `<img src="${wix(FOTO[f], 800)}" alt="" />`).join('')}</div>
    </section>` : ''}`);
  sezione.insertAdjacentHTML('afterend', `
    <section class="dopo griglia">
      <p class="etichetta">Settori</p>
      <h2>Per chi lavoriamo.</h2>
      <ul class="righe"><li>Yachting</li><li>Immobiliare</li><li>Industria</li><li>Architettura e cantieri</li></ul>
    </section>
    <nav class="lab" aria-label="Prove">${PROVE.map(([h, t]) => `<a href="${h}"${h === qui ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`);
}
