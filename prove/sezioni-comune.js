// Lab, quinto giro: base comune delle prove per Metodo e Studio della home.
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
  cava: W('2b75b3ba7d08421a92054d8a72b3dc22~mv2_d_2500_1405_s_2.jpg'),
  neve: W('ffbc0e6e00fc41df8d1010f0b71e694c~mv2.jpg'),
  barcaNotte: W('1897cdb87e1042f391a9fcec8d274e28~mv2_d_2902_2108_s_2.jpg'),
};
export const wix = (file, w = 2000) => `https://static.wixstatic.com/media/${file}/v1/fit/w_${w},h_${w},q_85/${file}`;
export const LOGO = wix('adfa9a_2ee78a97d7b940f4adac8ea6c9b897e3~mv2.png', 320);

// gli stessi testi di src/dati/pagine.ts (METODO) e src/dati/studio.ts
export const FASI = [
  { titolo: 'Sopralluogo', testo: 'Leggiamo il luogo come un progetto: accessi, luce, vincoli e cosa serve davvero a chi ci chiama.', foto: 'cascina', dato: 'Accessi, luce, vincoli' },
  { titolo: 'Piano di volo', testo: 'Quote, percorsi e permessi decisi prima, secondo le regole ENAC, così in campo si lavora una volta sola.', foto: 'landArt', dato: 'Quota, percorso, permessi' },
  { titolo: 'Ripresa e rilievo', testo: 'Drone, macchina a terra o laser scanner: lo strumento giusto per l’immagine o per la misura.', foto: 'reggia', dato: 'Drone, terra, BLK360' },
  { titolo: 'Consegna', testo: 'Montaggio, colore, ortofoto o nuvola di punti, nei formati che il vostro studio usa già.', foto: 'fiumeOrto', dato: 'Film, ortofoto, nuvole di punti' },
];
export const CONSEGNE = [
  { per: 'Per raccontare', voci: ['Film e spot in 4K', 'Fotografie da terra e dal cielo', 'Contenuti per i social'] },
  { per: 'Per progettare', voci: ['Ortofoto georeferenziate', 'Nuvole di punti LAS ed E57', 'Modelli 3D, piante e sezioni DWG'] },
];
export const CLIENTI = ['Riva', 'AB Yachts', 'Regione Piemonte', 'OGR Torino', 'Alta Langa', 'Costa Smeralda', 'Esam'];
export const due = (n) => String(n).padStart(2, '0');
export const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const telefono = () => innerWidth <= 820;

export const PROVE = {
  metodo: [
    ['metodo-a.html', 'Metodo A'],
    ['metodo-b.html', 'Metodo B'],
    ['metodo-c.html', 'Metodo C'],
  ],
  studio: [
    ['studio-a.html', 'Studio A'],
    ['studio-b.html', 'Studio B'],
    ['studio-c.html', 'Studio C'],
  ],
};

/** Testata finta, contesto prima e dopo, barra del lab. */
export function cornice(sezione, gruppo) {
  const qui = location.pathname.split('/').pop();
  const prima = gruppo === 'metodo'
    ? `<section class="prima prima-foto" aria-hidden="true"><img src="${wix(FOTO.laguna, 2400)}" alt="" /><p class="griglia"><span>Panorama sferico</span></p></section>`
    : `<section class="prima prima-notte" aria-hidden="true"><p class="griglia"><span>Uppervision nasce a Torino nel 2010 dallo studio di un architetto. Oggi siamo architetti e piloti di droni: guardiamo edifici, cantieri e paesaggi dall’alto <em>con la stessa attenzione</em> con cui li progetteremmo.</span></p></section>`;
  const dopo = gruppo === 'metodo'
    ? `<section class="dopo griglia" aria-hidden="true"><p class="etichetta">Studio</p><h2>Prima architetti, <em>poi piloti.</em></h2></section>`
    : `<footer class="dopo-piede" aria-hidden="true"><p>Raccontateci il luogo, <em>pensiamo noi a come guardarlo.</em></p></footer>`;
  document.body.insertAdjacentHTML('afterbegin', `<div class="finta-testa" aria-hidden="true"><img src="${LOGO}" alt="" /><p>Lavori · Servizi · Settori · Studio</p></div>${prima}`);
  sezione.insertAdjacentHTML('afterend', `${dopo}
    <nav class="lab" aria-label="Prove">${PROVE[gruppo].map(([h, t]) => `<a href="${h}"${h === qui ? ' aria-current="page"' : ''}>${t}</a>`).join('')}<a href="https://uppervision.redergo.net/#${gruppo === 'metodo' ? 'metodo' : 'studio'}">Oggi</a></nav>`);
}

/** Un solo orologio: Lenis sul ticker di GSAP. */
export async function motore() {
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger, window.CustomEase, window.SplitText);
  if (window.CustomEase) window.CustomEase.create('scatto', 'M0,0 C0.071,0.505 0.192,0.726 0.318,0.852 0.45,0.984 0.504,1 1,1');
  if (ridotto) return null;
  const { default: Lenis } = await import('./vendor/lenis.mjs');
  const lenis = new Lenis({ lerp: 0.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export const attendi = () => new Promise((ok) => (document.readyState === 'complete' ? ok() : addEventListener('load', ok, { once: true })));
