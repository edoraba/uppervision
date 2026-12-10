// Lab, caratteri: coppie solo sans serif sulla home. Frecce sinistra e destra per cambiare.
// Tutte gratuite anche per uso commerciale: Fontshare (ITF Free Font License) e Google Fonts (OFL).
import { FOTO, wix, LOGO } from './sezioni-comune.js';

const COPPIE = [
  {
    id: 'switzer', nome: 'Switzer', sotto: 'oggi, senza serif',
    titoli: { famiglia: 'Switzer', peso: 300, traccia: '-0.05em' }, testo: { famiglia: 'Switzer' }, corsivo: true,
    nota: '<b>Switzer, da solo.</b> Il sito di oggi senza Instrument Serif: un grottesco neutro, di scuola svizzera. Pulito, ma è il punto di partenza, non una proposta. Fontshare.',
  },
  {
    id: 'supreme', nome: 'Supreme', sotto: 'una famiglia sola',
    titoli: { famiglia: 'Supreme', peso: 300, traccia: '-0.045em' }, testo: { famiglia: 'Supreme' }, corsivo: true,
    nota: '<b>Supreme.</b> Geometrico, con terminali tagliati netti (guardate t, a, g). Nei pesi leggeri diventa nervoso ed elegante, dalle parti di Neue Montreal. Fontshare.',
  },
  {
    id: 'cabinet', nome: 'Cabinet + Switzer', sotto: 'titoli e testo diversi',
    titoli: { famiglia: 'Cabinet Grotesk', peso: 300, traccia: '-0.035em' }, testo: { famiglia: 'Switzer' }, corsivo: false, accentoPeso: 400,
    nota: '<b>Cabinet Grotesk nei titoli, Switzer nel testo.</b> Cabinet ha un disegno più editoriale e un po’ eccentrico (la R, la G), che regge bene in grande. Niente corsivo: l’accento passa da tono o peso. Fontshare.',
  },
  {
    id: 'hanken', nome: 'Hanken Grotesk', sotto: 'una famiglia sola',
    titoli: { famiglia: 'Hanken Grotesk', peso: 250, traccia: '-0.045em' }, testo: { famiglia: 'Hanken Grotesk' }, corsivo: true,
    nota: '<b>Hanken Grotesk.</b> Il grottesco più sobrio e preciso del gruppo, con un corsivo vero. È quello che più somiglia a un Helvetica Now gratuito, senza esserne una copia. Google Fonts.',
  },
  {
    id: 'host', nome: 'Host Grotesk', sotto: 'una famiglia sola',
    titoli: { famiglia: 'Host Grotesk', peso: 300, traccia: '-0.04em' }, testo: { famiglia: 'Host Grotesk' }, corsivo: true,
    nota: '<b>Host Grotesk.</b> Recente (2024), aperture larghe e dettagli morbidi: caldo nei titoli e molto leggibile nel testo piccolo. Google Fonts.',
  },
  {
    id: 'archivo', nome: 'Archivo largo', sotto: 'larghezze diverse',
    titoli: { famiglia: 'Archivo', peso: 200, largo: '125%', traccia: '-0.025em', alto: 1.04 }, testo: { famiglia: 'Archivo', peso: 400 }, corsivo: true,
    nota: '<b>Archivo, largo nei titoli e normale nel testo.</b> Una famiglia sola che cambia larghezza: i titoli espansi e sottili ricordano le scritte di una tavola tecnica. Google Fonts.',
  },
  {
    id: 'mona', nome: 'Mona Sans largo', sotto: 'larghezze diverse',
    titoli: { famiglia: 'Mona Sans', peso: 250, largo: '118%', traccia: '-0.035em' }, testo: { famiglia: 'Mona Sans', peso: 400 }, corsivo: true,
    nota: '<b>Mona Sans.</b> Disegnata per GitHub, variabile in larghezza: un po’ larga e leggera nei titoli, normale nel testo. Più tecnica di Archivo, meno fredda. Google Fonts.',
  },
  {
    id: 'funnel', nome: 'Funnel', sotto: 'titoli e testo diversi',
    titoli: { famiglia: 'Funnel Display', peso: 300, traccia: '-0.035em' }, testo: { famiglia: 'Funnel Sans' }, corsivo: false, accentoPeso: 450,
    nota: '<b>Funnel Display nei titoli, Funnel Sans nel testo.</b> La più eccentrica: curve tese e tagli inattesi, quasi da insegna. Personale, ma da usare con misura. Google Fonts.',
  },
  {
    id: 'darker', nome: 'Darker + Hanken', sotto: 'titoli e testo diversi',
    titoli: { famiglia: 'Darker Grotesque', peso: 300, traccia: '-0.015em', alto: 0.92, adatta: 0.44 }, testo: { famiglia: 'Hanken Grotesk' }, corsivo: false, accentoPeso: 500,
    nota: '<b>Darker Grotesque nei titoli, Hanken nel testo.</b> Un grottesco stretto e alto, con l’occhio piccolo: titoli slanciati, quasi da manifesto d’architettura degli anni Venti. Google Fonts.',
  },
];

const radice = document.documentElement.style;
const body = document.body;
const scegli = document.querySelector('[data-coppie]');
const nota = document.querySelector('[data-nota]');

document.querySelector('[data-logo]').src = LOGO;
document.querySelectorAll('[data-foto]').forEach((im) => { im.src = wix(FOTO[im.dataset.foto], im.closest('.sala, .manifesto-foto') ? 2000 : 900); });

const RUOLI = [
  ['Titolo grande', 'titoli', 'var(--t-xxl)', 'Il luogo, <em>visto</em> dall’alto.'],
  ['Titolo sezione', 'titoli', 'var(--t-xl)', 'Cinque modi di <em>guardare</em> un luogo.'],
  ['Voce', 'titoli', 'var(--t-m)', 'Ortofoto georeferenziate, nuvole di punti LAS ed E57'],
  ['Testo', 'testo', 'var(--t-testo)', 'Leggiamo il luogo come un progetto: accessi, luce, vincoli e cosa serve davvero a chi ci chiama. Perché in campo si lavora una volta sola, già sapendo dove volare.'],
  ['Interfaccia', 'testo', 'var(--t-ui)', 'Lavori 12 · Servizi · Settori · Studio · Chiedi un preventivo · Fase 02 di 04'],
  ['Cifre', 'titoli', 'var(--t-l)', '2010 · 0123456789 · 45°03′ · 1:200'],
  ['Accenti', 'titoli', 'var(--t-l)', 'è più già perché città È À Ò'],
  ['Alfabeto', 'titoli', 'var(--t-l)', 'Aa Bb Cc Dd Ee Ff Gg Hh Ii Jj Kk Ll Mm Nn Oo Pp Qq Rr Ss Tt Uu Vv Ww Xx Yy Zz &amp; @'],
];
document.querySelector('[data-campioni]').innerHTML = RUOLI.map(([r, chi, t, testo]) =>
  `<div class="campione"><small>${r}</small><p style="font-size:${t};${chi === 'titoli' ? 'font-family:var(--titoli);font-weight:var(--titoli-peso);font-stretch:var(--titoli-largo);letter-spacing:var(--titoli-traccia);line-height:1.1' : 'line-height:1.5'}">${testo}</p></div>`).join('');

scegli.innerHTML = COPPIE.map((c, k) => `<button type="button" role="radio" data-k="${k}">${c.nome}<small>${c.sotto}</small></button>`).join('');
const bottoni = [...scegli.children];
const accenti = [...document.querySelectorAll('.banco-accento button')];

function usa(k) {
  const c = COPPIE[(k + COPPIE.length) % COPPIE.length];
  const t = c.titoli;
  radice.setProperty('--titoli', `'${t.famiglia}', sans-serif`);
  radice.setProperty('--titoli-peso', t.peso);
  radice.setProperty('--titoli-largo', t.largo ?? '100%');
  radice.setProperty('--titoli-traccia', t.traccia);
  radice.setProperty('--titoli-alto', t.alto ?? 1);
  radice.setProperty('--testo', `'${c.testo.famiglia}', sans-serif`);
  radice.setProperty('--testo-peso', c.testo.peso ?? 400);
  radice.setProperty('--accento-peso', c.accentoPeso ?? 500);
  document.querySelectorAll('h1, h2, h3, .v, .studio-titolo, .manifesto, .fatti, .invito, .campione p').forEach((el) => { el.style.fontSizeAdjust = t.adatta ?? ''; });
  body.toggleAttribute('data-senza-corsivo', !c.corsivo);
  nota.innerHTML = c.nota + (c.corsivo ? '' : ' <i>(Corsivo: questa coppia non ce l’ha, si vede il tono.)</i>');
  bottoni.forEach((b) => b.setAttribute('aria-checked', String(b === bottoni[COPPIE.indexOf(c)])));
  history.replaceState(null, '', `#${c.id}`);
  return COPPIE.indexOf(c);
}
function accento(modo) {
  body.dataset.accento = modo;
  accenti.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.accento === modo)));
}

let qui = usa(Math.max(0, COPPIE.findIndex((c) => `#${c.id}` === location.hash)));
accento(body.dataset.accento);
scegli.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) qui = usa(+b.dataset.k); });
accenti.forEach((b) => b.addEventListener('click', () => accento(b.dataset.accento)));
addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') qui = usa(qui + 1);
  if (e.key === 'ArrowLeft') qui = usa(qui - 1);
});
