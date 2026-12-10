// Studio B, Margine: tre righe con l'etichetta a margine e la foto nel mirino.
import { FOTO, CLIENTI, wix, ridotto, cornice, motore, attendi } from './sezioni-comune.js';

const RIGHE = [
  { marg: '(<b>2010</b>) Torino', titolo: 'Nati nello studio <em>di un architetto.</em>', testo: 'Prima i progetti, poi il drone: guardiamo un edificio come chi deve costruirlo.', foto: 'reggia' },
  { marg: '(<b>SAPR</b>) Squadra', titolo: 'Architetti e piloti, <em>nella stessa squadra.</em>', testo: 'Chi decide l’inquadratura e chi pilota parlano la stessa lingua, in campo e dopo.', foto: 'landArt' },
  { marg: '(<b>BLK360</b>) Strumento', titolo: 'Un laser scanner <em>per misurare</em> quello che fotografiamo.', testo: 'Il Leica BLK360 restituisce nuvole di punti a colori, da cui escono piante e sezioni.', foto: 'cascina' },
];
const sezione = document.querySelector('#studio-fatti');
sezione.querySelector('[data-righe]').innerHTML = RIGHE.map((r) => `
  <article class="sb-riga griglia">
    <p class="marg num">${r.marg}</p>
    <div class="testo"><h3>${r.titolo}</h3><p>${r.testo}</p></div>
    <div class="foto"><span><img src="${wix(FOTO[r.foto], 900)}" alt="" /></span><span class="mirino" aria-hidden="true"><i></i><i></i><i></i><i></i></span></div>
  </article>`).join('');
sezione.querySelector('[data-clienti]').innerHTML = CLIENTI.map((c) => `<li>${c}</li>`).join('');
cornice(sezione, 'studio');

await attendi();
await motore();
const { gsap } = window;
if (!ridotto) {
  sezione.querySelectorAll('.sb-riga').forEach((r) => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: r, start: 'top 78%', once: true } });
    tl.from(r.querySelectorAll('.marg, h3, .testo p'), { yPercent: 40, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.08 }, 0)
      .fromTo(r.querySelector('.foto span'), { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'scatto' }, 0.1)
      .fromTo(r.querySelector('.foto img'), { scale: 1.3 }, { scale: 1, duration: 1.8, ease: 'expo.out', clearProps: 'scale' }, 0.1)
      .from(r.querySelectorAll('.mirino i'), { opacity: 0, duration: 0.6, stagger: 0.05 }, 0.5);
  });
  gsap.from('.sb-clienti li', { opacity: 0, y: 12, duration: 1, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: '.sb-sotto', start: 'top 90%', once: true } });
}
