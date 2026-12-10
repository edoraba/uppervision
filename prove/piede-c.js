import { D, contesto, motore, attendi, ridotto, righe, freccia, frecciaSu, marchio } from './piedi-comune.js';

contesto();
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
$('[data-freccia]').outerHTML = freccia;
$('[data-freccia-su]').outerHTML = frecciaSu;
$('[data-firma]').insertAdjacentHTML('afterbegin', marchio());

const lista = (voci) => `<ul>${voci.map((v) => `<li><a href="#">${v}</a></li>`).join('')}</ul>`;
$('[data-mappa]').innerHTML = `
  <div class="pc-col"><p class="etichetta">Uppervision</p>${lista(D.sito.map(([v]) => v))}</div>
  <div class="pc-col"><div class="gruppo"><p class="etichetta">Rilievo e misura</p>${lista(D.rilievo)}</div><div class="gruppo"><p class="etichetta">Immagine e racconto</p>${lista(D.immagine)}</div></div>
  <div class="pc-col"><p class="etichetta">Settori</p>${lista(D.settori)}</div>
  <address class="pc-col"><p class="etichetta">Dove siamo</p><p>${D.via}<br />${D.citta}</p><p>${D.telefoni.map(([, t]) => `<a href="#">${t}</a>`).join('<br />')}</p></address>
  <div class="pc-col"><p class="etichetta">Seguiteci</p>${lista(D.social)}</div>`;

// il nome riempie la riga accanto al marchio: si misura e si scala
const nome = $('[data-nome]');
nome.innerHTML = [...'Uppervision'].map((c) => `<span aria-hidden="true">${c}</span>`).join('');
const firma = $('[data-firma]');
function adatta() {
  nome.style.fontSize = '100px';
  const svg = $('svg', firma);
  const gap = parseFloat(getComputedStyle(firma).columnGap) || 20;
  const libero = firma.clientWidth - parseFloat(getComputedStyle(firma).paddingLeft) * 2;
  // altezza del marchio = altezza delle maiuscole (circa 0.72 del corpo): si risolve per il corpo
  const l = nome.children;
  const largo = l[l.length - 1].getBoundingClientRect().right - l[0].getBoundingClientRect().left; // a 100px
  const k = (libero - gap) / (largo / 100 + 0.72);
  nome.style.fontSize = `${k}px`;
  firma.style.setProperty('--alto', `${k * 0.72}px`);
  svg.style.marginBottom = `${k * 0.02}px`;
}

await attendi();
const lenis = await motore();
const { gsap, ScrollTrigger } = window;
$('[data-su]').addEventListener('click', () => (lenis ? lenis.scrollTo(0, { duration: 1.6 }) : scrollTo(0, 0)));
await document.fonts.ready;
adatta();
addEventListener('resize', () => { adatta(); ScrollTrigger.refresh(); });
righe($('[data-invito]'), $('.pc'), { start: 'top 70%' });

if (!ridotto) {
  // mentre la pagina si alza: il contenuto scende al suo posto, le lettere salgono, il marchio mette a fuoco
  const sipario = { trigger: '[data-pagina]', start: 'bottom bottom', end: () => `+=${$('.pc').offsetHeight}`, scrub: 1, invalidateOnRefresh: true };
  const tl = gsap.timeline({ scrollTrigger: sipario, defaults: { ease: 'none' } });
  tl.fromTo('[data-dentro]', { yPercent: -18 }, { yPercent: 0 }, 0)
    .fromTo($$('span', nome), { yPercent: 105 }, { yPercent: 0, ease: 'power3.out', stagger: 0.03, duration: 0.6 }, 0.25)
    .fromTo($$('.pezzo', firma), { '--giro': (k) => (k < 3 ? '-120deg' : '120deg'), opacity: 0.2 }, { '--giro': '0deg', opacity: 1, ease: 'power3.out', duration: 0.7 }, 0.2);
  gsap.from('.pc-col', { y: 18, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: '[data-mappa]', start: 'top 92%', once: true } });
}
