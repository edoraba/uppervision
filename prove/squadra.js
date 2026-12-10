/* Lab, squadra in Studio: le tre prove, scelte da data-prova sul body. */
import { PERSONE, credenziali, due, puntatore, ridotto, ritratto } from './squadra-comune.js';

const { gsap, ScrollTrigger, CustomEase } = window;
gsap.registerPlugin(ScrollTrigger, CustomEase);
// "scatto" del sito: parte di colpo e si posa piano (lo stesso dell'hover di lacrapulestudio)
CustomEase.create('scatto', 'M0,0 C0.071,0.505 0.192,0.726 0.318,0.852 0.45,0.984 0.504,1 1,1');
const prova = document.body.dataset.prova;
const architetti = PERSONE.filter((p) => /architett/i.test(p.ruolo)).length;
const piloti = PERSONE.filter((p) => /pilota/i.test(p.ruolo)).length;

if (prova === 'a') {
  const elenco = document.querySelector('[data-elenco]');
  const foto = document.querySelector('[data-foto]');
  const dida = document.querySelector('[data-dida]');
  elenco.innerHTML = PERSONE.map((p, k) => `
    <li class="sqa-voce" data-k="${k}" tabindex="0">
      <span class="sqa-mini">${ritratto(p, k)}</span>
      <span class="n">${due(k + 1)}</span>
      <h3>${p.nome}</h3>
      <span class="ruolo">${p.ruolo}</span>
      <div class="dentro"><div><p>${p.riga}</p><ul class="credenziali">${credenziali(p)}</ul></div></div>
    </li>`).join('');
  const voci = [...elenco.children];
  let attiva = -1;
  const mostra = (k) => {
    if (k === attiva) return;
    attiva = k;
    voci.forEach((v, j) => v.classList.toggle('su', j === k));
    dida.textContent = `${PERSONE[k].nome}, ${PERSONE[k].ruolo.toLowerCase()}`;
    // il ritratto nuovo si apre dal centro sopra il vecchio, come un otturatore
    foto.insertAdjacentHTML('beforeend', ritratto(PERSONE[k], k));
    const nuovo = foto.lastElementChild;
    if (ridotto()) { foto.replaceChildren(nuovo); return; }
    gsap.fromTo(nuovo, { clipPath: 'inset(50% 50% 50% 50%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'scatto', onComplete: () => { while (foto.children.length > 1) foto.firstElementChild.remove(); } });
    gsap.fromTo(nuovo.querySelector('b'), { scale: 1.25 }, { scale: 1, duration: 1.2, ease: 'scatto' });
  };
  voci.forEach((v, k) => {
    v.addEventListener('pointerenter', () => puntatore() && mostra(k));
    v.addEventListener('focus', () => mostra(k));
  });
  // senza puntatore (e all'inizio) la voce attiva è quella che passa a metà schermo
  voci.forEach((v, k) => ScrollTrigger.create({ trigger: v, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => s.isActive && !puntatore() && mostra(k) }));
  mostra(0);
}

if (prova === 'b') {
  document.querySelector('[data-conta]').innerHTML = `<dt>Architetti</dt><dd>${architetti}</dd><dt>Piloti SAPR</dt><dd>${piloti}</dd><dt>Dal</dt><dd>2010, Torino</dd>`;
  const griglia = document.querySelector('[data-griglia]');
  griglia.innerHTML = PERSONE.map((p, k) => `
    <li class="sqb-scheda">
      <div class="quadro"><div class="foto">${ritratto(p, k)}</div><span class="mirino" aria-hidden="true"><i></i><i></i><i></i><i></i></span></div>
      <h3>${p.nome}</h3>
      <p class="ruolo">${p.ruolo}</p>
      <p>${p.riga}</p>
      <ul class="credenziali">${credenziali(p)}</ul>
    </li>`).join('');
  if (!ridotto()) {
    // i ritratti salgono come una tenda, uno dopo l'altro per riga
    ScrollTrigger.batch('.sqb-scheda .foto', {
      start: 'top 85%',
      onEnter: (els) => gsap.to(els, { clipPath: 'inset(0% 0 0 0)', duration: 1.1, ease: 'scatto', stagger: 0.08 }),
    });
  }
}

if (prova === 'c') {
  const righe = document.querySelector('[data-righe]');
  righe.innerHTML = PERSONE.map((p, k) => `
    <li class="sqc-riga">
      <span class="n">${due(k + 1)}</span>
      <div class="nome"><h3>${p.nome}</h3><p>${p.riga}</p></div>
      <span class="ruolo">${p.ruolo}</span>
      <ul class="credenziali">${credenziali(p) || '<li>-</li>'}</ul>
      <span class="foto">${ritratto(p, k)}</span>
    </li>`).join('');
  document.querySelector('[data-piede]').textContent = `${architetti} architetti, ${piloti} piloti SAPR`;
  if (!ridotto()) {
    ScrollTrigger.batch('.sqc-riga .foto .ritratto', {
      start: 'top 80%',
      onEnter: (els) => gsap.to(els, { clipPath: 'inset(0 0 0% 0)', duration: 1, ease: 'scatto', stagger: 0.1 }),
    });
  }
}
