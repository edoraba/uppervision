import { D, FOTO, wix, contesto, motore, attendi, ridotto, righe, freccia, frecciaSu, marchio } from './piedi-comune.js';

contesto();
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
$('[data-freccia]').outerHTML = freccia;
$('[data-freccia-su]').outerHTML = frecciaSu;
$('[data-segno]').insertAdjacentHTML('afterbegin', marchio());
$('[data-recapiti]').innerHTML = `
  <dt>Email</dt><dd><a href="#">${D.email}</a></dd>
  ${D.telefoni.map(([k, t]) => `<dt>${k}</dt><dd><a href="#">${t}</a></dd>`).join('')}
  <dt>Sede</dt><dd>${D.via}<br />${D.citta}</dd>
  <dt>Social</dt><dd class="pb-social">${D.social.map((s) => `<a href="#">${s}</a>`).join('')}</dd>`;

const VOCI = [
  { t: 'Lavori', n: 12, foto: 'landArt' },
  { t: 'Servizi', n: 5, foto: 'cascina', sotto: [...D.rilievo, ...D.immagine] },
  { t: 'Settori', n: 6, foto: 'yacht', sotto: D.settori },
  { t: 'Studio', foto: 'reggia' },
  { t: 'Contatti', foto: 'laguna' },
];
const indice = $('[data-indice]');
indice.insertAdjacentHTML('beforeend', VOCI.map((v, k) => `
  <div class="pb-voce" data-voce="${k}">
    <a class="pb-porta" href="#"><span class="n">${String(k + 1).padStart(2, '0')}</span><span class="t">${v.t}${v.n ? `<sup>${v.n}</sup>` : ''}</span>${freccia}</a>
    ${v.sotto ? `<p class="pb-sotto">${v.sotto.map((s) => `<a href="#">${s}</a>`).join('')}</p>` : ''}
  </div>`).join(''));
$('[data-finestra]').innerHTML = VOCI.map((v) => `<img src="${wix(FOTO[v.foto], 600)}" alt="" />`).join('');

await attendi();
const lenis = await motore();
const { gsap } = window;
$('[data-su]').addEventListener('click', () => (lenis ? lenis.scrollTo(0, { duration: 1.6 }) : scrollTo(0, 0)));
await document.fonts.ready;
righe($('[data-invito]'), $('.pb'));

if (!ridotto) {
  // le porte salgono una alla volta, la riga d'inchiostro si disegna
  $$('.pb-porta .t').forEach((t) => { t.style.display = 'inline-block'; });
  gsap.from('.pb-porta', { yPercent: 40, autoAlpha: 0, duration: 1.2, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: indice, start: 'top 80%', once: true } });
  gsap.from('.pb-sotto', { autoAlpha: 0, duration: 1, stagger: 0.07, delay: 0.3, scrollTrigger: { trigger: indice, start: 'top 80%', once: true } });
  gsap.fromTo(indice, { borderTopColor: 'rgb(20 20 19 / 0)' }, { borderTopColor: 'rgb(20 20 19 / 1)', duration: 1.2, scrollTrigger: { trigger: indice, start: 'top 80%', once: true } });
  gsap.from('[data-segno] .pezzo', { '--giro': (k) => (k < 3 ? '-90deg' : '90deg'), opacity: 0, duration: 1.4, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: '.pb-basso', start: 'top 95%', once: true } });

  // la foto della voce nel mirino: segue la riga, si apre dal basso
  if (matchMedia('(hover: hover)').matches) {
    const ante = $('[data-anteprima]');
    const imgs = $$('img', ante);
    const y = gsap.quickTo(ante, 'y', { duration: 0.8, ease: 'expo.out' });
    let qui = -1;
    $$('[data-voce]').forEach((voce, k) => {
      voce.addEventListener('pointerenter', () => {
        const alta = voce.offsetTop + voce.offsetHeight / 2 - ante.offsetHeight / 2;
        if (qui < 0) { gsap.set(ante, { y: alta }); gsap.fromTo(ante, { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'expo.out' }); } else y(alta);
        const verso = k > qui ? 1 : -1;
        imgs.forEach((im, j) => gsap.set(im, { zIndex: j === k ? 2 : 1 }));
        gsap.fromTo(imgs[k], { clipPath: verso > 0 ? 'inset(100% 0 0 0)' : 'inset(0 0 100% 0)', scale: 1.2 }, { clipPath: 'inset(0% 0 0% 0)', scale: 1, duration: 0.9, ease: 'expo.out', overwrite: true });
        qui = k;
      });
    });
    indice.addEventListener('pointerleave', () => { qui = -1; gsap.to(ante, { autoAlpha: 0, scale: 0.94, duration: 0.4, ease: 'power2.in' }); });
  }
}
