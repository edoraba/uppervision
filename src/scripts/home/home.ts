/**
 * La home oltre la sala: apertura col marchio, lavori con i filtri, servizi
 * nel mirino, cornice dei settori, filo del metodo, lente dello studio.
 */
import { gsap, ScrollTrigger, SplitText, Flip, $, $$, attesa, blocca, limita, onPage, quandoEntra, ridotto, sblocca, vai } from '../motore';
import { FORO, LENTE } from '../../lib/marchio';
import { entrataSala } from './sala';
import { sfera } from './sfera';
import '../elenco'; // settori: la cornice resta, i luoghi passano


// ---------------------------------------------------------------- apertura: il marchio come obiettivo
onPage(() => {
  if (!$('[data-sala]')) return;
  const carica = $('#carica');
  const testa = $$('.testa-riga > *');
  const intro = () => gsap.timeline()
    .add(entrataSala(), 0)
    .from(testa, { yPercent: -80, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.08 }, 0.3);

  // arrivo da un'altra pagina: l'otturatore si apre sulla sala
  if (!carica) {
    if (ridotto()) return;
    return quandoEntra(() => { gsap.timeline().add(entrataSala(), 0); });
  }

  let annulla = false;
  (async () => {
    blocca('carica');
    const prima = $<HTMLImageElement>('.lastra img');
    const pronto = Promise.race([prima?.decode().catch(() => {}) ?? Promise.resolve(), attesa(4000)]);
    const caratteri = Promise.race([document.fonts.load('300 40px "Host Grotesk Variable"'), attesa(2500)]);
    if (ridotto()) {
      await Promise.all([pronto, caratteri]);
      gsap.to(carica, { opacity: 0, duration: 0.4, onComplete: () => { carica.remove(); sblocca('carica'); } });
      return;
    }
    const obiettivo = $('[data-obiettivo]', carica)!;
    const pezzi = $$('.pezzo', obiettivo);
    const interni = $$('.pezzo.interno', obiettivo);
    const esterni = $$('.pezzo.esterno', obiettivo);
    const num = $('[data-num]', carica)!;
    const conta = { v: 0 };
    const scriviNum = () => { num.textContent = String(Math.round(conta.v)); };
    gsap.set(pezzi, { svgOrigin: '0 0' });

    // 1. i sei pezzi ruotano al loro posto mentre arrivano foto e caratteri
    const montaggio = gsap.timeline()
      .fromTo(pezzi, { opacity: 0, rotation: (_k: number, el: Element) => (el.classList.contains('interno') ? -90 : 90) },
        { opacity: 1, rotation: 0, duration: 1.3, ease: 'expo.out', stagger: 0.07 }, 0.05)
      .to(conta, { v: 84, duration: 1.4, ease: 'power2.out', onUpdate: scriviNum }, 0);
    await Promise.all([pronto, caratteri, montaggio.then()]);
    if (annulla) return;

    // 2. il foro si apre sul primo lavoro, poi l'obiettivo passa oltre lo schermo
    const foroPx = obiettivo.offsetWidth * FORO;
    const oltre = (Math.hypot(innerWidth, innerHeight) / 2 + 80) / foroPx;
    const a = { f: 0, k: 1 };
    const aggiorna = () => {
      gsap.set(obiettivo, { scale: a.k });
      carica.style.setProperty('--foro', `${foroPx * a.f * a.k}px`);
    };
    gsap.timeline()
      .to(conta, { v: 100, duration: 0.5, ease: 'power2.out', onUpdate: scriviNum }, 0)
      .to([num, $('.nota', carica)], { opacity: 0, duration: 0.35 }, 0.45)
      .to(a, { f: 1, duration: 0.55, ease: 'power2.inOut', onUpdate: aggiorna }, 0.35)
      .to(interni, { rotation: 40, duration: 1.4, ease: 'expo.in' }, 0.9)
      .to(esterni, { rotation: -40, duration: 1.4, ease: 'expo.in' }, 0.9)
      .to(a, { k: oltre, duration: 1.4, ease: 'expo.in', onUpdate: aggiorna }, 0.9)
      .add(intro(), 1.85)
      .add(() => { carica.remove(); sblocca('carica'); ScrollTrigger.refresh(); }, 2.3);
  })();
  return () => { annulla = true; sblocca('carica'); };
});

// ---------------------------------------------------------------- lavori: provini e filtri
onPage(() => {
  const box = $('[data-lavori]');
  if (!box) return;
  const ul = $('[data-provini]', box)!;
  const voci = $$('li', ul);
  const filtri = $$<HTMLButtonElement>('[data-filtro]', box);
  const conto = $('[data-conto]', box)!;
  const piano = ridotto();

  const filtra = (chi: string) => {
    filtri.forEach((f) => f.setAttribute('aria-pressed', String(f.dataset.filtro === chi)));
    const stato = piano ? null : Flip.getState(voci);
    const prima = ul.offsetHeight;
    let n = 0;
    voci.forEach((li) => {
      const si = chi === 'tutti' || li.dataset.famiglia === chi;
      li.hidden = !si;
      if (si) n++;
    });
    conto.textContent = `${n} ${n === 1 ? 'lavoro' : 'lavori'}`;
    if (stato) {
      // con absolute le schede escono dal flusso e la lista si sgonfierebbe a
      // zero, scoprendo per un attimo la sezione dopo: l'altezza va dalla
      // vecchia alla nuova insieme alle schede
      gsap.fromTo(ul, { height: prima }, { height: ul.offsetHeight, duration: 0.9, ease: 'expo.inOut', clearProps: 'height' });
      Flip.from(stato, {
        duration: 0.9, ease: 'expo.inOut', absolute: true, scale: false,
        onEnter: (el) => gsap.fromTo(el, { opacity: 0, clipPath: 'inset(100% 0% 0% 0%)' }, { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'expo.out', clearProps: 'clipPath' }),
        onLeave: (el) => gsap.to(el, { opacity: 0, duration: 0.35 }),
        onComplete: () => ScrollTrigger.refresh(),
      });
    } else {
      ScrollTrigger.refresh();
    }
  };
  const clic = (e: Event) => filtra((e.currentTarget as HTMLButtonElement).dataset.filtro!);
  filtri.forEach((f) => f.addEventListener('click', clic));
  const pulizie = [() => filtri.forEach((f) => f.removeEventListener('click', clic))];
  const fine = () => pulizie.reverse().forEach((f) => f());

  // la foto sale dentro il suo riquadro
  const provini = $$('.provino', ul);
  const parti = (p: HTMLElement) => [$('.t', p)!, $('.s', p)!];
  let entrate: ScrollTrigger[] = [];
  if (!piano) {
    gsap.set(provini.map((p) => $('.foto', p)), { clipPath: 'inset(100% 0% 0% 0%)' });
    gsap.set(provini.map((p) => $('img', p)), { scale: 1.3 });
    gsap.set(provini.flatMap(parti), { opacity: 0, y: 14 });
    entrate = ScrollTrigger.batch(provini, {
      start: 'top 92%',
      once: true,
      onEnter: (g) => {
        const els = g as HTMLElement[];
        gsap.to(els.map((p) => $('.foto', p)), { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.out', stagger: 0.09, clearProps: 'clipPath' });
        gsap.to(els.map((p) => $('img', p)), { scale: 1, duration: 1.9, ease: 'expo.out', stagger: 0.09, clearProps: 'transform' });
        gsap.to(els.flatMap(parti), { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.04, delay: 0.25 });
      },
    });
    gsap.from(filtri, { opacity: 0, y: 12, duration: 1, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: box, start: 'top 75%', once: true } });
  }

  // ---- le viste, solo nell'indice: Provini (la griglia) o Indice (una riga
  // per lavoro). Idea da CodegridPro, "Hypnotic gallery": le foto passano da
  // una vista all'altra con Flip, curva scatto, stagger piccolo; i testi
  // cambiano posto spenti e si riaccendono. La scelta resta per la sessione.
  const viste = $('[data-viste]', box);
  if (!viste) return fine;
  const bottoni = $$<HTMLButtonElement>('[data-vista]', viste);
  const testi = $$('.ti, .n, .sv, .lg, .an', ul);
  viste.hidden = false;
  let vista = 'provini';
  const scegli = (nuova: string, subito = false) => {
    if (nuova === vista) return;
    vista = nuova;
    bottoni.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.vista === nuova)));
    try { sessionStorage.setItem('uv-vista-lavori', nuova); } catch { /* niente memoria: pazienza */ }
    // cambiata la vista, le entrate a scorrimento non hanno più senso: tutto a vista
    entrate.forEach((t) => t.kill());
    entrate = [];
    gsap.set(provini.flatMap((p) => [$('.foto', p)!, $('img', p)!, ...parti(p)]), { clearProps: 'clipPath,transform,opacity' });
    const foto = $$('li:not([hidden]) .foto', ul);
    const stato = subito || piano ? null : Flip.getState(foto);
    const prima = ul.offsetHeight;
    ul.classList.toggle('indice', nuova === 'indice');
    if (!stato) { ScrollTrigger.refresh(); return; }
    gsap.fromTo(ul, { height: prima }, { height: ul.offsetHeight, duration: 1.2, ease: 'scatto', clearProps: 'height' });
    Flip.from(stato, { duration: 1.2, ease: 'scatto', scale: true, stagger: 0.02, onComplete: () => ScrollTrigger.refresh() });
    gsap.fromTo(testi, { opacity: 0 }, { opacity: 1, duration: 0.7, ease: 'power2.out', stagger: 0.008, delay: 0.45, clearProps: 'opacity' });
  };
  const clicVista = (e: Event) => scegli((e.currentTarget as HTMLButtonElement).dataset.vista!);
  bottoni.forEach((b) => b.addEventListener('click', clicVista));
  pulizie.push(() => {
    bottoni.forEach((b) => b.removeEventListener('click', clicVista));
    ul.classList.remove('indice');
  });
  let ricordata: string | null = null;
  try { ricordata = sessionStorage.getItem('uv-vista-lavori'); } catch { /* idem */ }
  if (ricordata === 'indice') scegli('indice', true);
  return fine;
});

// ---------------------------------------------------------------- servizi: il mirino
// Il quadro resta fermo, i nomi dei servizi gli scorrono dietro e dentro
// diventano bianchi sulla foto (idea da CodegridPro, sul modello di Oryzo).
// Una sola variabile, p da 0 a N-1, muove binari, foto e didascalia.
onPage(() => {
  const palco = $('[data-servizi-palco]');
  if (!palco || ridotto()) return;
  const quadro = $('[data-quadro]', palco)!;
  const lente = $('[data-lente]', palco)!;
  const foto = $('[data-lente-foto]', palco)!;
  const binari = $$('[data-binario]', palco);
  const imgs = $$<HTMLImageElement>('img', foto);
  const voci = $$('[data-voce]', palco);
  const N = voci.length;
  if (N < 2 || !binari.length) return;

  let centri: number[] = [];
  let mezzo = 0;
  const misura = () => {
    const nomi = [...binari[0]!.children] as HTMLElement[];
    centri = nomi.map((n) => n.offsetLeft + (n.offsetWidth - parseFloat(getComputedStyle(n).paddingRight)) / 2);
    const q = { t: quadro.offsetTop, l: quadro.offsetLeft, w: quadro.offsetWidth, h: quadro.offsetHeight };
    const W = palco.clientWidth;
    const H = palco.clientHeight;
    lente.style.clipPath = `inset(${q.t}px ${W - q.l - q.w}px ${H - q.t - q.h}px ${q.l}px)`;
    Object.assign(foto.style, { left: `${q.l}px`, top: `${q.t}px`, width: `${q.w}px`, height: `${q.h}px` });
    mezzo = q.l + q.w / 2;
  };

  const disegna = (p: number) => {
    const i = Math.min(N - 2, Math.floor(p));
    const c = centri[i]! + (centri[i + 1]! - centri[i]!) * (p - i);
    binari.forEach((b) => { b.style.transform = `translate3d(${mezzo - c}px, 0, 0)`; });
    // la foto k entra da destra mentre il suo nome arriva al centro
    imgs.forEach((im, k) => {
      const t = limita(p - (k - 1));
      im.style.clipPath = k === 0 ? 'none' : `inset(0 0 0 ${(1 - t) * 100}%)`;
      im.style.transform = `translate3d(${(1 - t) * 30}%, 0, 0) scale(1.15)`;
    });
  };

  // la didascalia: esce quella di prima, entra quella di turno
  const pezzi = voci.map((v) => $$('.cambia > *', v));
  let attuale = -1;
  const attiva = (k: number) => {
    if (k === attuale) return;
    const prima = attuale;
    attuale = k;
    voci.forEach((v, i) => v.classList.toggle('su', i === k));
    if (prima < 0) { pezzi.forEach((p, i) => gsap.set(p, { yPercent: i === k ? 0 : 110 })); return; }
    const verso = k > prima ? -1 : 1;
    gsap.to(pezzi[prima]!, { yPercent: verso * 110, duration: 0.35, ease: 'power2.in', stagger: 0.03, overwrite: true });
    gsap.fromTo(pezzi[k]!, { yPercent: -verso * 110 }, { yPercent: 0, duration: 0.8, ease: 'expo.out', stagger: 0.05, delay: 0.2, overwrite: true });
  };

  const stato = { p: 0 };
  const segui = gsap.quickTo(stato, 'p', { duration: 0.45, ease: 'power3.out', onUpdate: () => { disegna(stato.p); attiva(Math.round(stato.p)); } });
  misura();
  disegna(0);
  attiva(0);
  const st = ScrollTrigger.create({
    trigger: palco,
    start: 'top top',
    end: () => `+=${innerHeight * 4}`,
    pin: true,
    invalidateOnRefresh: true,
    snap: { snapTo: 1 / (N - 1), duration: { min: 0.3, max: 0.9 }, delay: 0.08, ease: 'power2.inOut' },
    onRefresh: () => { misura(); disegna(stato.p); },
    onUpdate: (s) => segui(s.progress * (N - 1)),
  });

  // da tastiera: il fuoco su un servizio porta il mirino lì
  const offs = voci.map((v, i) => {
    const a = $('.voce-titolo a', v)!;
    const f = () => vai(st.start + ((st.end - st.start) * i) / (N - 1));
    a.addEventListener('focus', f);
    return () => a.removeEventListener('focus', f);
  });
  return () => { offs.forEach((f) => f()); st.kill(); };
});

// ---------------------------------------------------------------- sfera: il panorama da dentro (src/scripts/home/sfera.ts)
onPage(sfera);

// ---------------------------------------------------------------- metodo: la foto ferma cambia a ogni fase
onPage(() => {
  const box = $('[data-metodo]');
  if (!box) return;
  const fasi = $$('[data-fase]', box);
  const foto = $$('img', $('[data-metodo-foto]', box)!);
  const n = $('[data-metodo-n]', box)!;
  const dato = $('[data-metodo-dato]', box)!;
  const filo = $('[data-metodo-filo]', box)!;
  const piano = ridotto();
  const dati = fasi.map((f) => $('.dato', f)!.textContent ?? '');
  // le foto servono presto: la colonna ferma le porta in vista prima del lazy load
  foto.forEach((im) => ((im as HTMLImageElement).loading = 'eager'));
  box.classList.add('vivo');
  let attiva = -1;

  function vai(k: number) {
    if (k === attiva) return;
    const verso = k > attiva ? 1 : -1;
    const prima = foto[attiva];
    attiva = k;
    fasi.forEach((f, j) => f.classList.toggle('qui', j === k));
    n.textContent = String(k + 1).padStart(2, '0');
    dato.textContent = dati[k]!;
    if (piano) {
      foto.forEach((im, j) => im.classList.toggle('su', j === k));
      gsap.set(filo, { scaleX: (k + 1) / fasi.length });
      return;
    }
    const nuova = foto[k]!;
    gsap.set(nuova, { zIndex: 2 });
    if (prima) gsap.set(prima, { zIndex: 1 });
    gsap.fromTo(nuova,
      { clipPath: verso > 0 ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)', scale: 1.25 },
      {
        clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.2, ease: 'scatto', overwrite: true,
        onComplete: () => foto.forEach((im, j) => { if (j !== k) gsap.set(im, { clipPath: 'inset(100% 0% 0% 0%)', zIndex: 0 }); }),
      });
  }

  vai(0);
  const trigger = fasi.map((f, k) => ScrollTrigger.create({ trigger: f, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => { if (s.isActive) vai(k); } }));
  if (!piano) {
    gsap.fromTo(filo, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: $('.fasi', box), start: 'top 55%', end: 'bottom 55%', scrub: true } });
    gsap.from($$('.gruppo-consegne li', box), { opacity: 0, y: 10, duration: 1, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: $('.consegne', box), start: 'top 85%', once: true } });
  }
  return () => { trigger.forEach((t) => t.kill()); box.classList.toggle('vivo', false); };
});

// ---------------------------------------------------------------- studio: i provini passano, il marchio si apre come una lente
onPage(() => {
  const faro = $('[data-faro]');
  if (!faro || ridotto()) return;
  const provini = $('[data-faro-provini]', faro)!;
  const lente = $('[data-faro-lente]', faro)!;
  const foto = $('[data-faro-foto]', faro)!;
  const titolo = $('.faro-titolo', faro)!;
  const parole = SplitText.create($('[data-faro-parole]', faro)!, { type: 'words' });
  // la foto serve presto: il pin la porta in vista prima del suo lazy load
  (foto as HTMLImageElement).loading = 'eager';

  // la lente è piena quando il foro (la parte piena più interna) copre tutto lo schermo
  const finale = () => (Math.hypot(faro.clientWidth, faro.clientHeight) / 2 / LENTE) * 1.05;
  const maschera = (px: number) => {
    lente.style.setProperty('-webkit-mask-size', `${px}px`);
    lente.style.setProperty('mask-size', `${px}px`);
  };
  const stato = { lente: 0 };
  maschera(0);

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: faro, start: 'top top', end: () => `+=${innerHeight * 3.4}`, pin: true, scrub: 1, invalidateOnRefresh: true },
  })
    // 1. i provini salgono davanti al titolo, dal basso fino a uscire in alto
    .fromTo(provini, { y: () => faro.clientHeight * 1.05 }, { y: () => -provini.offsetHeight, duration: 0.55 }, 0)
    .to(titolo, { opacity: 0.15, duration: 0.2 }, 0.3)
    // 2. il marchio si apre come una lente fino a riempire lo schermo
    .fromTo(stato, { lente: 0 }, { lente: () => finale(), duration: 0.45, ease: 'power2.in', onUpdate: () => maschera(stato.lente) }, 0.28)
    .fromTo(foto, { scale: 1.5 }, { scale: 1, duration: 0.45, ease: 'power2.out' }, 0.28)
    // 3. il manifesto si accende parola per parola
    .fromTo(parole.words, { opacity: 0 }, { opacity: 1, duration: 0.08, stagger: 0.14 / parole.words.length }, 0.72)
    .to({}, { duration: 0.06 });

  // i fatti: la frase si scurisce parola per parola, le foto si aprono nella riga
  const frase = $('[data-fatti]')!;
  const fatti = SplitText.create(frase, { type: 'words' });
  const nellaRiga = $$('[data-nella-riga]', frase);
  const lettura = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: frase, start: 'top 82%', end: 'bottom 45%', scrub: 1 } });
  lettura.fromTo(fatti.words, { opacity: 0.16 }, { opacity: 1, duration: 0.12, stagger: 0.88 / fatti.words.length }, 0);
  nellaRiga.forEach((f) => {
    // la foto si apre quando la lettura arriva alla parola che la precede
    const prima = fatti.words.filter((w) => w.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING).length;
    const t = (prima / fatti.words.length) * 0.88;
    lettura.fromTo(f.firstElementChild, { clipPath: 'inset(0% 50% 0% 50%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.12, ease: 'power2.out' }, t)
      .fromTo($('img', f)!, { scale: 1.4 }, { scale: 1, duration: 0.2, ease: 'power2.out' }, t)
      .fromTo($('.mirino', f)!, { opacity: 0 }, { opacity: 1, duration: 0.06 }, t + 0.08);
  });
  gsap.from('.clienti li', { opacity: 0, y: 12, duration: 1, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: '.clienti', start: 'top 90%', once: true } });
  return () => { tl.scrollTrigger?.kill(); lettura.scrollTrigger?.kill(); parole.revert(); fatti.revert(); lente.style.removeProperty('-webkit-mask-size'); lente.style.removeProperty('mask-size'); };
});
