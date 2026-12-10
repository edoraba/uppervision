/**
 * Sfera A, in home. Il panorama parte come "pianeta piccolo" dentro il
 * mirino (la vista che il drone ha appena scattato); scorrendo il mirino si
 * apre a tutto schermo e il pianeta si srotola nel panorama: si entra nella
 * sfera. Poi ci si guarda intorno trascinando, con le frecce o, su telefono,
 * girando il telefono (giroscopio, con il permesso).
 *
 * Un solo orologio: Lenis sul ticker di GSAP, e il visore disegna su quel
 * ticker solo quando la sezione è sullo schermo.
 */
import { motore, ridotto } from '../servizi-comune.js';
import { contesto } from './contesto.js';
import { visore, comandi } from './visore.js';
import { spia } from './spia.js';
import { LUOGHI, credito, gradi } from './luoghi.js';

const { gsap, ScrollTrigger } = window;
const $ = (s, r = document) => r.querySelector(s);

const sezione = $('#sfera');
contesto(sezione, 'sfera-home.html');
await motore();

const tela = $('[data-tela]');
const finestra = $('[data-finestra]');
const tacche = $('[data-tacche]');
const v = visore(tela);
if (!v) {
  finestra.style.background = `center / cover url(${LUOGHI[0].src})`;
} else {
  // un poco verso il basso: l'orizzonte al terzo alto, come una foto dal drone
  const meta = { yaw: 0.6, pitch: -0.25 };
  Object.assign(v.stato, { yaw: meta.yaw, pitch: meta.pitch, pianeta: ridotto ? 0 : 1 });
  const segui = {
    yaw: gsap.quickTo(v.stato, 'yaw', { duration: 0.9, ease: 'power3.out' }),
    pitch: gsap.quickTo(v.stato, 'pitch', { duration: 0.9, ease: 'power3.out' }),
  };
  let toccato = -1e9;
  const suggerimento = $('[data-suggerimento]');
  const c = comandi(tela, meta, {
    spia: spia(),
    dopo: () => {
      toccato = performance.now();
      segui.yaw(meta.yaw);
      segui.pitch(meta.pitch);
      gsap.to(suggerimento, { autoAlpha: 0, duration: 0.6 });
    },
  });

  // luoghi
  const scelte = $('[data-scelte]');
  let attuale = 0;
  LUOGHI.forEach((l, k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = l.nome.split(',')[0].replace('De IJzeren Vrouw', 'Den Bosch');
    b.setAttribute('aria-pressed', String(k === 0));
    b.addEventListener('click', () => metti(k));
    scelte.prepend(b);
  });
  const bottoni = [...scelte.querySelectorAll('button:not([data-giro])')].reverse();
  async function metti(k, prima = false) {
    if (k === attuale && !prima) return;
    attuale = k;
    const l = LUOGHI[k];
    bottoni.forEach((b, j) => b.setAttribute('aria-pressed', String(j === k)));
    $('[data-nome]').textContent = l.nome;
    $('[data-credito]').innerHTML = credito(l);
    if (!prima && !ridotto) await gsap.to(tela, { opacity: 0, duration: 0.35 });
    await v.carica(l.src);
    if (!prima && !ridotto) gsap.to(tela, { opacity: 1, duration: 0.6 });
  }
  metti(0, true);

  // giroscopio, solo su touch, solo dopo un tocco (iOS chiede il permesso)
  const giro = $('[data-giro]');
  giro.addEventListener('click', async () => {
    const acceso = giro.getAttribute('aria-pressed') === 'true';
    if (acceso) { c.spegni(); giro.setAttribute('aria-pressed', 'false'); giro.textContent = 'Guardatevi intorno'; return; }
    if (await c.giroscopio()) { giro.setAttribute('aria-pressed', 'true'); giro.textContent = 'Giroscopio acceso'; }
    else giro.textContent = 'Giroscopio non disponibile';
  });

  // disegno: sul ticker di GSAP, solo quando la sezione si vede
  let vista = null; // lo ScrollTrigger che dice se la sezione si vede
  const rotta = $('[data-rotta]');
  gsap.ticker.add((_, dt) => {
    if (!vista?.isActive || !v.pronto) return;
    // a riposo il panorama gira piano, come un drone in hovering
    // a riposo gira piano, ma mai con il giroscopio acceso: lì comanda il telefono
    if (!ridotto && !c.acceso && performance.now() - toccato > 2500) {
      meta.yaw += dt * 0.00005;
      segui.yaw(meta.yaw);
    }
    rotta.textContent = `${String(gradi(v.stato.yaw)).padStart(3, '0')}°`;
    v.disegna();
  });

  // scorrimento: il mirino si apre e il pianeta si srotola
  if (!ridotto) {
    const inset = () => {
      const r = tacche.getBoundingClientRect();
      const p = finestra.getBoundingClientRect();
      return `inset(${r.top - p.top}px ${p.right - r.right}px ${p.bottom - r.bottom}px ${r.left - p.left}px)`;
    };
    const tl = gsap.timeline({
      scrollTrigger: { trigger: '[data-palco]', start: 'top top', end: () => `+=${innerHeight * 2.2}`, pin: true, scrub: 1, invalidateOnRefresh: true },
      defaults: { ease: 'none' },
    });
    tl.fromTo(finestra, { clipPath: inset }, { clipPath: 'inset(0px 0px 0px 0px)', duration: 1, ease: 'power2.inOut' }, 0)
      .fromTo(v.stato, { pianeta: 1 }, { pianeta: 0, duration: 1.1, ease: 'power2.inOut' }, 0)
      .to(tacche, { scale: 1.6, autoAlpha: 0, duration: 0.5 }, 0)
      .to('[data-capo]', { yPercent: -60, autoAlpha: 0, duration: 0.4 }, 0)
      .fromTo('[data-dida]', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, 0.8)
      .to({}, { duration: 0.5 });
  }

  // creato dopo il pin, così misura la sezione già allungata
  vista = ScrollTrigger.create({ trigger: sezione, start: 'top bottom', end: 'bottom top' });
}
