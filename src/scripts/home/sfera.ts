/**
 * Il panorama sferico della home (src/components/home/Sfera.astro).
 *
 * Una variabile sola guida la scena: il progresso dello scorrimento sul palco
 * fermo. Da 0 a 1 il mirino si apre a tutto schermo, il pianeta piccolo si
 * srotola nella vista normale, il titolo esce e arriva la didascalia. Poi la
 * vista la comandano dito, frecce o telefono; a riposo gira piano, come un
 * drone in hovering. Si disegna sul ticker di GSAP, solo quando la sezione
 * si vede.
 *
 * Con reduced motion: niente palco e niente pianeta, il visore è già aperto
 * nel riquadro e si muove solo se lo si muove. Senza WebGL resta la foto.
 */
import { gsap, ScrollTrigger, $, $$, largo, ridotto } from '../motore';
import { comandi, insegui, visore } from '../sfera/visore';

interface Dato { chiave: string; yaw: number; alt: string; grande: string; piccola: string }

/**
 * Si registra da home.ts tra i servizi e il metodo: i palchi fissati vanno
 * creati nell'ordine della pagina, perché ognuno misura gli spazi aggiunti da
 * quelli sopra (lo studio, sotto, deve sapere quanto è lunga la sfera).
 */
export function sfera() {
  const sezione = $('[data-sfera]');
  if (!sezione) return;
  const palco = $('[data-sfera-palco]', sezione)!;
  const finestra = $('[data-sfera-finestra]', sezione)!;
  const tela = $<HTMLCanvasElement>('[data-sfera-tela]', sezione)!;
  const quadro = $('[data-sfera-quadro]', sezione)!;
  const capo = $('[data-sfera-capo]', sezione)!;
  const dida = $('[data-sfera-dida]', sezione)!;
  const dati = JSON.parse(sezione.dataset.sfere ?? '[]') as Dato[];

  let v: ReturnType<typeof visore> = null;
  try { v = visore(tela); } catch { v = null; }
  if (!v || !dati.length) {
    // niente WebGL: resta la fascia dell'orizzonte, senza comandi
    $('[data-sfera-dida]', sezione)?.remove();
    tela.remove();
    return;
  }
  const vis = v;
  const fermo = ridotto();

  // dove si vuole guardare; la vista lo insegue sul ticker
  // in verticale si vede molto più cielo: lo sguardo scende un po' di più
  const verticale = () => innerHeight > innerWidth;
  const giu = () => (verticale() ? -0.42 : -0.22);
  // l'angolo di vista vale sul lato corto: in verticale si stringe, se no in
  // altezza si vedrebbero quasi 120 gradi e i bordi si stirano
  const ampiezza = () => (verticale() ? 1.0 : 1.35);
  // il pianeta riempie il mirino: in verticale il mirino è stretto e alto
  const pianetino = () => (verticale() ? 1.2 : 1.75);
  const meta = { yaw: dati[0]!.yaw, pitch: giu() };
  Object.assign(vis.stato, { yaw: meta.yaw, pitch: meta.pitch, fov: ampiezza(), zoom: pianetino(), pianeta: fermo ? 0 : 1 });
  let cambiando = false;
  let toccato = -1e9;
  let lasciaInvito = () => {};
  const c = comandi(tela, meta, () => { toccato = performance.now(); lasciaInvito(); });

  // ---------------------------------------------------- panorami (la scelta compare con più di uno)
  const scelte = $$<HTMLButtonElement>('[data-sfera-scelta]', sezione);
  // la piccola solo sui telefoni a bassa densità: a 2x la 2048 si vede morbida
  const file = (d: Dato) => (largo() || devicePixelRatio >= 2 ? d.grande : d.piccola);
  let attuale = 0;
  let caricata = false;

  const scrivi = (k: number) => {
    const d = dati[k]!;
    scelte.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sferaScelta === d.chiave)));
    tela.setAttribute('aria-label', d.alt);
  };
  const prima = async () => {
    if (caricata) return;
    caricata = true;
    try {
      await vis.carica(file(dati[0]!));
      finestra.classList.add('pronta');
    } catch { /* la foto d'anteprima resta */ }
  };
  // cambiare luogo è rimettere a fuoco: l'obiettivo si allarga e si spegne, poi si stringe sul nuovo
  const metti = async (k: number) => {
    if (k === attuale) return;
    attuale = k;
    cambiando = true;
    scrivi(k);
    if (!fermo) await gsap.to(vis.stato, { fov: ampiezza() * 1.3, duration: 0.45, ease: 'power2.in' });
    if (!fermo) await gsap.to(tela, { opacity: 0, duration: 0.2 });
    try { await vis.carica(file(dati[k]!)); } catch { /* resta quella di prima */ }
    if (k !== attuale) return;
    meta.yaw = vis.stato.yaw = dati[k]!.yaw;
    meta.pitch = vis.stato.pitch = giu();
    if (fermo) { cambiando = false; vis.disegna(); return; }
    gsap.fromTo(vis.stato, { fov: ampiezza() * 0.78 }, { fov: ampiezza(), duration: 1.3, ease: 'expo.out', onComplete: () => { cambiando = false; } });
    gsap.to(tela, { opacity: 1, duration: 0.6 });
  };
  const offScelte = scelte.map((b, k) => {
    const f = () => metti(k);
    b.addEventListener('click', f);
    return () => b.removeEventListener('click', f);
  });

  // frecce visibili: lo stesso passo delle frecce da tastiera, un po' più lungo
  const frecce = $$<HTMLButtonElement>('[data-sfera-gira]', sezione);
  const offFrecce = frecce.map((b) => {
    const f = () => { meta.yaw += Number(b.dataset.sferaGira) * 0.55; toccato = performance.now(); };
    b.addEventListener('click', f);
    return () => b.removeEventListener('click', f);
  });

  // ---------------------------------------------------- giroscopio: solo su touch, dopo un tocco (iOS chiede il permesso)
  const giro = $<HTMLButtonElement>('[data-sfera-giro]', sezione)!;
  const giroTesto = $('[data-sfera-giro-testo]', giro)!;
  const touch = matchMedia('(hover: none) and (pointer: coarse)').matches;
  const testoGiro = giroTesto.textContent ?? '';
  let attesa = false;
  if (touch && 'DeviceOrientationEvent' in window) giro.hidden = false;
  const premi = async () => {
    if (c.acceso) {
      c.spegni();
      giro.setAttribute('aria-pressed', 'false');
      return;
    }
    if (attesa) return;
    attesa = true;
    giroTesto.textContent = 'Un momento';
    const esito = await c.giroscopio();
    attesa = false;
    giro.setAttribute('aria-pressed', String(esito === 'acceso'));
    // si può sempre riprovare: dopo aver sbloccato i sensori, o mosso il telefono
    giroTesto.textContent = esito === 'acceso' ? testoGiro
      : esito === 'negato' ? 'Sensori bloccati dal browser'
      : 'Giroscopio non disponibile';
  };
  giro.addEventListener('click', premi);

  // l'invito al centro: lo stesso comando del pulsante, più evidente. Se ne va
  // appena si accende il giroscopio o si trascina, e non torna più.
  const invito = $<HTMLButtonElement>('[data-sfera-invito]', sezione)!;
  invito.hidden = giro.hidden;
  lasciaInvito = () => {
    if (invito.hidden) return;
    gsap.to(invito, { autoAlpha: 0, scale: 0.94, duration: 0.5, ease: 'power2.in', onComplete: () => { invito.hidden = true; } });
  };
  const premiInvito = async () => { lasciaInvito(); if (!c.acceso) await premi(); };
  invito.addEventListener('click', premiInvito);

  // ---------------------------------------------------- disegno, sul ticker, solo quando si vede
  let visibile = false;
  const passo = (_t: number, dt: number) => {
    if (!visibile || !vis.pronto) return;
    if (!fermo && !c.acceso && performance.now() - toccato > 2500) meta.yaw += dt * 0.00005;
    insegui(vis.stato, meta, dt, c.acceso ? 60 : fermo ? 40 : 200);
    if (!cambiando) vis.stato.fov = ampiezza(); // segue la rotazione dello schermo
    vis.stato.zoom = pianetino();
    vis.disegna();
  };
  gsap.ticker.add(passo);

  // ---------------------------------------------------- scorrimento: il mirino si apre, il pianeta si srotola
  let palcoST: ScrollTrigger | undefined;
  // il mirino del pianeta parte sempre sotto titolo e introduzione: sui telefoni
  // bassi la posizione del CSS li faceva sovrapporre. Si misura prima di ogni
  // refresh, così le misure del palco (ritaglio, tacche) partono già giuste.
  const posa = () => {
    quadro.style.top = '';
    quadro.style.height = '';
    if (fermo || getComputedStyle(quadro).display === 'none') return;
    const fondo = capo.offsetTop + capo.offsetHeight + 20;
    const sotto = palco.clientHeight - (quadro.offsetTop + quadro.offsetHeight);
    if (quadro.offsetTop >= fondo) return;
    quadro.style.top = `${fondo}px`;
    quadro.style.height = `${Math.max(140, palco.clientHeight - fondo - Math.max(sotto, 24))}px`;
  };
  posa();
  ScrollTrigger.addEventListener('refreshInit', posa);
  if (!fermo) {
    const ritaglio = () => {
      const q = quadro.getBoundingClientRect();
      const f = finestra.getBoundingClientRect();
      return `inset(${q.top - f.top}px ${f.right - q.right}px ${f.bottom - q.bottom}px ${q.left - f.left}px)`;
    };
    // le quattro tacche viaggiano con gli angoli della foto che si apre, poi si spengono fuori schermo
    const tacche = $$('[data-sfera-tacca]', quadro);
    const verso = (k: number, asse: 'x' | 'y') => () => {
      const W = palco.clientWidth, H = palco.clientHeight;
      const l = quadro.offsetLeft, t = quadro.offsetTop, w = quadro.offsetWidth, h = quadro.offsetHeight;
      if (asse === 'x') return k % 2 === 0 ? -l : W - l - w;
      return k < 2 ? -t : H - t - h;
    };
    // scorrendo il drone gira un poco su se stesso: la sequenza finisce su una vista diversa
    const spinta = { v: 0 };
    let spintaPrima = 0;
    const spingi = () => { meta.yaw += spinta.v - spintaPrima; spintaPrima = spinta.v; };
    gsap.set(dida, { autoAlpha: 0 });
    const tl = gsap.timeline({
      scrollTrigger: { trigger: palco, start: 'top top', end: () => `+=${innerHeight * 1.9}`, pin: true, scrub: 1, invalidateOnRefresh: true },
      defaults: { ease: 'none' },
    });
    tl.fromTo(finestra, { clipPath: ritaglio }, { clipPath: 'inset(0px 0px 0px 0px)', duration: 1, ease: 'power2.inOut' }, 0)
      .fromTo(vis.stato, { pianeta: 1 }, { pianeta: 0, duration: 1.1, ease: 'power2.inOut', immediateRender: false }, 0)
      .to(capo, { yPercent: -40, autoAlpha: 0, duration: 0.4, ease: 'power2.in' }, 0)
      .fromTo(dida, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 0.62)
      .fromTo(invito, { autoAlpha: 0, scale: 0.94 }, { autoAlpha: 1, scale: 1, duration: 0.3, ease: 'power2.out', immediateRender: true }, 0.66)
      .to(spinta, { v: 0.8, duration: 1.45, ease: 'power1.inOut', onUpdate: spingi }, 0)
      .to({}, { duration: 0.35 }); // un tempo fermo a tutto schermo per guardarsi intorno
    tacche.forEach((t, k) => {
      tl.fromTo(t, { x: 0, y: 0 }, { x: verso(k, 'x'), y: verso(k, 'y'), duration: 1, ease: 'power2.inOut' }, 0);
    });
    tl.to(quadro, { autoAlpha: 0, duration: 0.2 }, 0.8);
    palcoST = tl.scrollTrigger;
  }

  // creati dopo il palco, così misurano la sezione già allungata dal pin
  const vista = ScrollTrigger.create({
    trigger: sezione, start: 'top bottom', end: 'bottom top',
    onToggle: (s) => { visibile = s.isActive; if (visibile) vis.disegna(); },
  });
  // si scarica con largo anticipo: sui telefoni lenti la foto deve esserci quando il mirino si apre
  const avvicina = ScrollTrigger.create({
    trigger: sezione, start: 'top bottom+=250%', once: true,
    onEnter: () => { $<HTMLImageElement>('.sfera-anteprima', sezione)!.loading = 'eager'; prima(); },
  });

  return () => {
    gsap.ticker.remove(passo);
    offScelte.forEach((f) => f());
    offFrecce.forEach((f) => f());
    giro.removeEventListener('click', premi);
    invito.removeEventListener('click', premiInvito);
    c.togli();
    vista.kill();
    avvicina.kill();
    palcoST?.kill();
    ScrollTrigger.removeEventListener('refreshInit', posa);
    quadro.style.top = '';
    quadro.style.height = '';
    vis.distruggi();
  };
}
