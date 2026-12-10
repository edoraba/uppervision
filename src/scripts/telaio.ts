/**
 * Il telaio di ogni pagina: testata, pannello di Servizi e Settori, menu a
 * tende, piede a sipario, titoli che salgono. Tutto registrato con onPage.
 */
import { gsap, ScrollTrigger, SplitText, $, $$, attesa, blocca, onPage, puntatore, ridotto, sblocca, vai } from './motore';

const PIENO = 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)';
const DA_SINISTRA = 'polygon(0% 0%, 0% 100%, 100% 100%, 100% 0%)';
const CENTRO = 'polygon(50% 50%, 50% 50%, 50% 50%, 50% 50%)';
const SINISTRA_CHIUSO = 'polygon(0% 0%, 0% 100%, 0% 100%, 0% 0%)';
const VERSI = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;

// ---------------------------------------------------------------- testata
onPage(() => {
  const testa = $('[data-testa]');
  if (!testa) return;
  const html = document.documentElement;
  // sulla sala della home la testata resta trasparente; altrove si riempie appena si scende
  const soglia = () => ($('[data-sala]') ? innerHeight * 0.6 : 24);
  const aggiorna = (y: number, giu: boolean) => {
    if (html.classList.contains('bloccato')) return;
    testa.classList.toggle('via', y > 120 && giu && !testa.matches(':focus-within'));
    testa.classList.toggle('piena', y > soglia());
  };
  aggiorna(scrollY, false);
  // sopra una sezione scura la testata passa alla notte: conta la riga a metà testata
  const notti: ScrollTrigger[] = $$('[data-notte]').map((sezione) =>
    ScrollTrigger.create({
      trigger: sezione,
      start: () => `top top+=${testa.offsetHeight / 2}`,
      end: () => `bottom top+=${testa.offsetHeight / 2}`,
      onToggle: () => testa.classList.toggle('su-notte', notti.some((n) => n.isActive)),
    }),
  );
  const spegniNotti = () => { notti.forEach((n) => n.kill()); testa.classList.remove('su-notte'); };
  if (ridotto()) {
    // niente movimento: la testata resta sempre al suo posto, piena dopo la soglia
    const st = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => testa.classList.toggle('piena', s.scroll() > soglia()) });
    return () => { st.kill(); spegniNotti(); };
  }
  const st = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => aggiorna(s.scroll(), s.direction > 0) });
  return () => { st.kill(); spegniNotti(); };
});

// ---------------------------------------------------------------- pannello di Servizi e Settori
onPage(() => {
  const pannello = $('[data-pannello]');
  const testa = $('[data-testa]');
  if (!pannello || !testa) return;
  const velo = $('[data-velo-pannello]')!;
  const apritori = $$<HTMLButtonElement>('[data-apri-pannello]');
  const foglio = $('.foglio', pannello)!;
  const cornice = $('[data-p-foto]', pannello)!;
  const dida = $('[data-p-dida]', pannello)!;
  const tacche = $$('.mirino i', pannello);
  const voci = $$<HTMLAnchorElement>('.p-voce', pannello);
  const pezzi = $$('.p-capo > *, .p-famiglia, .p-settori > *, .p-cornice', pannello);
  const piano = ridotto();
  let aperto: string | null = null;
  let timer = 0;
  let fotoAttuale = cornice.querySelector('img')?.getAttribute('src') ?? '';

  const metti = (a: HTMLAnchorElement, verso = 1) => {
    const src = a.dataset.foto ?? '';
    dida.textContent = a.dataset.dida ?? '';
    voci.forEach((v) => v.classList.toggle('su', v === a));
    if (src === fotoAttuale) return;
    fotoAttuale = src;
    const im = new Image();
    im.src = src;
    im.alt = '';
    im.decoding = 'async';
    const vecchie = $$('img', cornice);
    cornice.append(im);
    if (piano) { vecchie.forEach((x) => x.remove()); return; }
    gsap.fromTo(im, { clipPath: verso > 0 ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)', scale: 1.18 },
      { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 0.9, ease: 'expo.out', onComplete: () => vecchie.forEach((x) => x.remove()) });
    gsap.fromTo(tacche, { x: (k) => VERSI[k]![0] * 10, y: (k) => VERSI[k]![1] * 10 }, { x: 0, y: 0, duration: 0.9, ease: 'expo.out', overwrite: 'auto' });
  };

  const apri = (chi: string, conFuoco = false) => {
    clearTimeout(timer);
    apritori.forEach((b) => {
      const mio = b.dataset.apriPannello === chi;
      b.setAttribute('aria-expanded', String(mio));
    });
    pannello.dataset.da = chi;
    const prima = $<HTMLAnchorElement>(`[data-colonna="${chi}"] .p-voce`, pannello);
    if (aperto) {
      aperto = chi;
      if (prima) metti(prima);
      if (conFuoco) prima?.focus();
      return;
    }
    aperto = chi;
    pannello.hidden = false;
    testa.classList.add('con-pannello');
    if (prima) metti(prima);
    if (piano) {
      gsap.set(velo, { autoAlpha: 1 });
    } else {
      gsap.killTweensOf([foglio, velo, ...pezzi]);
      gsap.fromTo(foglio, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.8, ease: 'expo.out' });
      gsap.fromTo(pezzi, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.04, delay: 0.12 });
      gsap.fromTo(velo, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 });
    }
    if (conFuoco) prima?.focus();
  };
  const chiudi = (rendiFuoco = false) => {
    clearTimeout(timer);
    if (!aperto) return;
    const chi = aperto;
    aperto = null;
    apritori.forEach((b) => b.setAttribute('aria-expanded', 'false'));
    const fine = () => { pannello.hidden = true; testa.classList.remove('con-pannello'); };
    if (piano) { gsap.set(velo, { autoAlpha: 0 }); fine(); }
    else {
      gsap.killTweensOf([foglio, velo, ...pezzi]);
      gsap.to(pezzi, { opacity: 0, duration: 0.2 });
      gsap.to(foglio, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.55, ease: 'expo.inOut', onComplete: fine });
      gsap.to(velo, { autoAlpha: 0, duration: 0.5 });
    }
    if (rendiFuoco) $<HTMLButtonElement>(`[data-apri-pannello="${chi}"]`)?.focus();
  };

  const offs: (() => void)[] = [];
  const su = <K extends keyof HTMLElementEventMap>(el: EventTarget, ev: K, fn: (e: HTMLElementEventMap[K]) => void) => {
    el.addEventListener(ev, fn as EventListener);
    offs.push(() => el.removeEventListener(ev, fn as EventListener));
  };

  apritori.forEach((b) => {
    const chi = b.dataset.apriPannello!;
    su(b, 'click', (e) => {
      // un clic da tastiera porta il fuoco dentro; col mouse il pannello è già aperto dal passaggio
      const tastiera = (e as MouseEvent).detail === 0;
      if (aperto === chi && !tastiera) return chiudi();
      apri(chi, tastiera);
    });
    if (puntatore()) {
      su(b, 'pointerenter', () => { clearTimeout(timer); timer = window.setTimeout(() => apri(chi), aperto ? 0 : 90); });
      su(b, 'pointerleave', () => { clearTimeout(timer); });
    }
  });
  if (puntatore()) {
    // resta aperto finché il puntatore sta tra testata e foglio
    su(testa, 'pointerleave', () => { if (aperto) timer = window.setTimeout(() => chiudi(), 260); });
    su(testa, 'pointerenter', () => { if (aperto) clearTimeout(timer); });
    // le altre voci della testata chiudono il pannello
    $$('.voci a, .logo, .azione', testa).forEach((a) => su(a, 'pointerenter', () => { if (aperto) timer = window.setTimeout(() => chiudi(), 120); }));
  }
  let ultima = 0;
  voci.forEach((a, k) => {
    su(a, 'pointerenter', () => { metti(a, k >= ultima ? 1 : -1); ultima = k; });
    su(a, 'focus', () => { metti(a, k >= ultima ? 1 : -1); ultima = k; });
  });
  su(velo, 'click', () => chiudi());
  su(document, 'keydown', (e) => { if ((e as KeyboardEvent).key === 'Escape' && aperto) chiudi(true); });
  su(testa, 'focusout', (e) => {
    const verso = (e as FocusEvent).relatedTarget as Node | null;
    if (aperto && verso && !testa.contains(verso)) chiudi();
  });
  // se la testata sparisce scorrendo, il pannello si chiude con lei
  const st = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: () => { if (aperto && testa.classList.contains('via')) chiudi(); } });

  return () => { offs.forEach((f) => f()); st.kill(); clearTimeout(timer); };
});

// ---------------------------------------------------------------- menu a tende (telefono)
onPage(() => {
  const menu = $('[data-menu]');
  const bottone = $<HTMLButtonElement>('[data-apri-menu]');
  if (!menu || !bottone) return;
  const html = document.documentElement;
  const testa = $('[data-testa]')!;
  const voci = $$('.menu-voce', menu);
  const media = voci.map((v) => $('.media', v)!);
  const testi = voci.map((v) => $('.copia', v)!);
  const piede = $('.piede-menu', menu)!;
  const piano = ridotto();
  let aperto = false;
  let chiude = false;
  let dopo: (() => void) | null = null;

  const etichetta = (t: string) => $$('[data-etichetta-menu]').forEach((s) => { s.textContent = t; });
  const tl = gsap.timeline({
    paused: true,
    onReverseComplete: () => {
      menu.hidden = true;
      html.classList.remove('menu-aperto');
      $('.scorre', menu)!.scrollTop = 0;
      chiude = false;
      sblocca('menu');
      dopo?.();
      dopo = null;
    },
  })
    .to($$('.tenda-1 i', menu), { clipPath: PIENO, duration: 0.75, ease: 'power3.inOut' }, 0)
    .to($$('.tenda-2 i', menu), { clipPath: PIENO, duration: 0.75, ease: 'power3.inOut' }, 0.3);

  const apri = () => {
    if (aperto || chiude || $('#carica')) return;
    aperto = true;
    menu.hidden = false;
    html.classList.add('menu-aperto');
    testa.classList.remove('via');
    blocca('menu');
    etichetta('Chiudi');
    bottone.setAttribute('aria-expanded', 'true');
    if (piano) {
      tl.progress(1);
      gsap.set([...media, ...testi], { clipPath: PIENO });
      gsap.set(piede, { opacity: 1 });
    } else {
      tl.timeScale(1).play();
      voci.forEach((_, k) => {
        const d = 0.75 + k * 0.08;
        gsap.to(media[k]!, { clipPath: PIENO, duration: 1.2, delay: d, ease: 'power3.inOut', overwrite: true });
        gsap.to(testi[k]!, { clipPath: DA_SINISTRA, duration: 0.6, delay: d + 0.15, ease: 'power3.inOut', overwrite: true });
      });
      gsap.to(piede, { opacity: 1, duration: 0.8, delay: 0.75 + voci.length * 0.08 + 0.3, overwrite: true });
    }
    (testi[0] as HTMLElement | undefined)?.focus({ preventScroll: true });
  };
  const chiudi = (poi?: () => void) => {
    if (!aperto || chiude) return;
    aperto = false;
    chiude = true;
    dopo = poi ?? null;
    etichetta('Menu');
    bottone.setAttribute('aria-expanded', 'false');
    if (piano) {
      gsap.set(media, { clipPath: CENTRO });
      gsap.set(testi, { clipPath: SINISTRA_CHIUSO });
      gsap.set(piede, { opacity: 0 });
      tl.progress(0);
      tl.eventCallback('onReverseComplete')?.();
      return;
    }
    gsap.to(media, { clipPath: CENTRO, duration: 0.45, ease: 'power3.inOut', overwrite: true });
    gsap.to(testi, { clipPath: SINISTRA_CHIUSO, duration: 0.45, ease: 'power3.inOut', overwrite: true });
    gsap.to(piede, { opacity: 0, duration: 0.3, overwrite: true });
    gsap.delayedCall(0.25, () => { tl.timeScale(1.3).reverse(); });
  };
  const alterna = () => (aperto ? chiudi(() => bottone.focus({ preventScroll: true })) : apri());
  bottone.addEventListener('click', alterna);

  // Servizi e Settori si aprono sul posto
  const sotto = $$<HTMLButtonElement>('[data-apri-sotto]', menu);
  const apriSotto = (b: HTMLButtonElement) => {
    const box = document.getElementById(b.getAttribute('aria-controls')!)!;
    const ora = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(ora));
    if (ora) {
      box.hidden = false;
      if (!piano) {
        gsap.fromTo(box, { height: 0 }, { height: 'auto', duration: 0.7, ease: 'expo.out' });
        gsap.fromTo($$('li, .vedi, .etichetta', box), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.7, ease: 'expo.out', stagger: 0.03, delay: 0.08 });
      }
    } else if (piano) {
      box.hidden = true;
    } else {
      gsap.to(box, { height: 0, duration: 0.45, ease: 'expo.inOut', onComplete: () => { box.hidden = true; } });
    }
  };
  const suSotto = (e: Event) => apriSotto(e.currentTarget as HTMLButtonElement);
  sotto.forEach((b) => b.addEventListener('click', suSotto));

  // i link del menu: la tenda si richiude, poi si cambia pagina (o si salta alla sezione)
  const suLink = (e: Event) => {
    const a = (e.target as Element).closest('a');
    if (!a || !aperto) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname) {
      e.preventDefault();
      chiudi(() => vai(url.hash || 0, false));
    }
    // altrimenti lascia fare al router: l'otturatore copre la tenda
  };
  menu.addEventListener('click', suLink);

  // tastiera: Esc chiude, il fuoco resta dentro
  const tasti = (e: KeyboardEvent) => {
    if (!aperto) return;
    if (e.key === 'Escape') { chiudi(() => bottone.focus({ preventScroll: true })); return; }
    if (e.key !== 'Tab') return;
    const fuochi = [bottone, ...$$<HTMLElement>('a, button', menu).filter((x) => x.offsetParent !== null)];
    const primo = fuochi[0]!;
    const ultimo = fuochi.at(-1)!;
    if (e.shiftKey && document.activeElement === primo) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primo.focus(); }
  };
  addEventListener('keydown', tasti);

  // tornando su schermo largo il menu non serve più
  const mq = matchMedia('(min-width: 821px)');
  const largo = () => { if (mq.matches && aperto) chiudi(); };
  mq.addEventListener('change', largo);

  return () => {
    bottone.removeEventListener('click', alterna);
    sotto.forEach((b) => b.removeEventListener('click', suSotto));
    menu.removeEventListener('click', suLink);
    removeEventListener('keydown', tasti);
    mq.removeEventListener('change', largo);
    tl.kill();
  };
});

// ---------------------------------------------------------------- piede a sipario
onPage(() => {
  const piede = $('[data-piede]');
  if (!piede) return;
  const pagina = $('[data-pagina]')!;
  // il sipario funziona solo se il piede sta tutto nello schermo
  const misura = () => { piede.classList.toggle('sipario', piede.offsetHeight <= innerHeight && innerWidth > 820); };
  misura();
  addEventListener('resize', misura);
  const torna = $('[data-su]', piede);
  const su = () => vai(0);
  torna?.addEventListener('click', su);
  const fine = () => { removeEventListener('resize', misura); torna?.removeEventListener('click', su); };
  if (ridotto()) return fine;

  // il marchio disegnato mette a fuoco: gli anelli girano in versi opposti fino al loro posto
  const dI = $$('[data-disegno] .interno', piede);
  const dE = $$('[data-disegno] .esterno', piede);
  gsap.set([...dI, ...dE], { svgOrigin: '0 0' });
  gsap.timeline({ scrollTrigger: { trigger: pagina, start: 'bottom bottom', end: () => `+=${piede.offsetHeight}`, scrub: 1, invalidateOnRefresh: true } })
    .fromTo(dI, { rotation: -150 }, { rotation: 0, ease: 'none' }, 0)
    .fromTo(dE, { rotation: 150 }, { rotation: 0, ease: 'none' }, 0)
    .fromTo($('[data-piede-dentro]', piede), { yPercent: -18 }, { yPercent: 0, ease: 'none' }, 0);
  return fine;
});

// ---------------------------------------------------------------- titoli che salgono riga per riga
onPage(() => {
  if (ridotto()) return;
  const split: SplitText[] = [];
  $$('[data-righe]').forEach((el) => {
    const s = SplitText.create(el, { type: 'lines', mask: 'lines' });
    split.push(s);
    gsap.from(s.lines, { yPercent: 105, duration: 1.4, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });
  return () => split.forEach((s) => s.revert());
});

// ---------------------------------------------------------------- link interni alla stessa pagina
onPage(() => {
  const clic = (e: MouseEvent) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href*="#"]');
    if (!a || e.defaultPrevented) return;
    const url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname || !url.hash) return;
    e.preventDefault();
    vai(url.hash);
  };
  document.addEventListener('click', clic);
  return () => document.removeEventListener('click', clic);
});

export { attesa };
