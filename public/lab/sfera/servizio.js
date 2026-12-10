/**
 * Sfera B, dentro una pagina di servizio: un riquadro nella griglia. Quando
 * entra nello schermo il pianeta piccolo si srotola nel panorama (una volta),
 * poi gira piano finché qualcuno non lo prende. Schermo intero e giroscopio
 * su richiesta.
 */
import { motore, ridotto } from '../servizi-comune.js';
import { contesto } from './contesto.js';
import { visore, comandi } from './visore.js';
import { spia } from './spia.js';
import { LUOGHI, credito } from './luoghi.js';

const { gsap, ScrollTrigger } = window;
const $ = (s, r = document) => r.querySelector(s);

contesto($('#sfera'), 'sfera-servizio.html', { prima: false });
await motore();

const riquadro = $('[data-riquadro]');
const tela = $('[data-tela]', riquadro);
const v = visore(tela);
const l = LUOGHI[1];
$('[data-nome]').textContent = l.nome;
$('[data-credito]').innerHTML = credito(l);

if (!v) {
  riquadro.style.background = `center / cover url(${l.src})`;
} else {
  const meta = { yaw: 2.2, pitch: -0.15 };
  Object.assign(v.stato, { yaw: meta.yaw, pitch: meta.pitch, pianeta: ridotto ? 0 : 1 });
  const segui = {
    yaw: gsap.quickTo(v.stato, 'yaw', { duration: 0.9, ease: 'power3.out' }),
    pitch: gsap.quickTo(v.stato, 'pitch', { duration: 0.9, ease: 'power3.out' }),
  };
  let toccato = -1e9;
  const c = comandi(tela, meta, { spia: spia(), dopo: () => { toccato = performance.now(); segui.yaw(meta.yaw); segui.pitch(meta.pitch); } });

  let caricato = false;
  let visibile = false;
  ScrollTrigger.create({
    trigger: riquadro,
    start: 'top 85%',
    end: 'bottom top',
    onToggle: async (s) => {
      visibile = s.isActive;
      if (!visibile || caricato) return;
      caricato = true;
      await v.carica(l.src);
      if (!ridotto) gsap.to(v.stato, { pianeta: 0, duration: 2.6, ease: 'power3.inOut', delay: 0.2 });
    },
  });
  gsap.ticker.add((_, dt) => {
    if (!visibile || !v.pronto) return;
    // a riposo gira piano, ma mai con il giroscopio acceso: lì comanda il telefono
    if (!ridotto && !c.acceso && performance.now() - toccato > 2500) {
      meta.yaw += dt * 0.00005;
      segui.yaw(meta.yaw);
    }
    v.disegna();
  });

  const giro = $('[data-giro]');
  if (matchMedia('(hover: none)').matches && 'DeviceOrientationEvent' in window) giro.hidden = false;
  giro.addEventListener('click', async () => {
    if (giro.getAttribute('aria-pressed') === 'true') { c.spegni(); giro.setAttribute('aria-pressed', 'false'); giro.textContent = 'Guardatevi intorno'; return; }
    if (await c.giroscopio()) { giro.setAttribute('aria-pressed', 'true'); giro.textContent = 'Giroscopio acceso'; }
    else giro.textContent = 'Giroscopio non disponibile';
  });

  const pieno = $('[data-pieno]');
  if (!riquadro.requestFullscreen) pieno.hidden = true;
  pieno.addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : riquadro.requestFullscreen()));
  document.addEventListener('fullscreenchange', () => { pieno.textContent = document.fullscreenElement ? 'Esci' : 'Schermo intero'; });
}
