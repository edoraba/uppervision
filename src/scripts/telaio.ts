/**
 * Il telaio di ogni pagina: testata, pannello di Servizi e Settori, menu a
 * tende, piede a sipario, titoli che salgono. Tutto registrato con onPage.
 */
import { gsap, ScrollTrigger, SplitText, $, $$, attesa, blocca, onPage, puntatore, ridotto, sblocca, vai } from './motore';
import { inCornice } from './cornice';

const PIENO = 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)';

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
  // la lista esiste prima dei trigger: onToggle può scattare già alla creazione
  const notti: ScrollTrigger[] = [];
  $$('[data-notte]').forEach((sezione) => {
    notti.push(ScrollTrigger.create({
      trigger: sezione,
      start: () => `top top+=${testa.offsetHeight / 2}`,
      end: () => `bottom top+=${testa.offsetHeight / 2}`,
      onToggle: (s) => testa.classList.toggle('su-notte', s.isActive || notti.some((n) => n !== s && n.isActive)),
    }));
  });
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

  const metti = (a: HTMLAnchorElement) => {
    const src = a.dataset.foto ?? '';
    dida.textContent = a.dataset.dida ?? '';
    voci.forEach((v) => v.classList.toggle('su', v === a));
    if (src === fotoAttuale) return;
    fotoAttuale = src;
    inCornice(cornice, src, { tacche, largo: 10 });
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

  voci.forEach((a) => {
    su(a, 'pointerenter', () => metti(a));
    su(a, 'focus', () => metti(a));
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

// ---------------------------------------------------------------- menu che scende e spinge la pagina (telefono)
onPage(() => {
  const menu = $('[data-menu]');
  const bottone = $<HTMLButtonElement>('[data-apri-menu]');
  if (!menu || !bottone) return;
  const html = document.documentElement;
  const testa = $('[data-testa]')!;
  const dentro = $('[data-menu-dentro]', menu)!;
  const voci = $$('.menu-voce', menu);
  const media = voci.map((v) => $('.media', v)!);
  const righe = $$('.copia .cala', menu);
  const testi = voci.map((v) => $('.copia', v)!);
  const piede = $('.piede-menu', menu)!;
  const piano = ridotto();
  let aperto = false;
  let corre = false;
  let tl: gsap.core.Timeline | null = null;

  const etichetta = (t: string) => $$('[data-etichetta-menu]').forEach((s) => { s.textContent = t; });
  // la pagina scende col menu; se una sezione è fissata (pin) resta ferma, sennò salterebbe
  const pagina = () => (ScrollTrigger.getAll().some((t) => t.pin && t.isActive) ? [] : $$('[data-pagina], [data-piede]'));
  const finito = (poi?: () => void) => {
    menu.hidden = true;
    html.classList.remove('menu-aperto');
    dentro.scrollTop = 0;
    gsap.set($$('[data-pagina], [data-piede]'), { clearProps: 'transform' });
    gsap.set([menu, dentro, ...righe, ...media, ...testi, piede], { clearProps: 'all' });
    corre = false;
    sblocca('menu');
    poi?.();
  };

  const apri = () => {
    if (aperto || corre || $('#carica')) return;
    aperto = true;
    menu.hidden = false;
    html.classList.add('menu-aperto');
    testa.classList.remove('via');
    blocca('menu');
    etichetta('Chiudi');
    bottone.setAttribute('aria-expanded', 'true');
    (testi[0] as HTMLElement | undefined)?.focus({ preventScroll: true });
    if (piano) {
      gsap.set(menu, { clipPath: PIENO });
      gsap.set(media, { clipPath: PIENO });
      gsap.set(piede, { opacity: 1 });
      return;
    }
    corre = true;
    tl?.kill();
    tl = gsap.timeline({ defaults: { duration: 1, ease: 'spinta' }, onComplete: () => { corre = false; } })
      .to(pagina(), { y: () => innerHeight }, 0)
      .to(menu, { clipPath: PIENO }, 0)
      .fromTo(dentro, { yPercent: -50 }, { yPercent: 0 }, 0)
      .fromTo(righe, { yPercent: -110 }, { yPercent: 0, duration: 1.6, stagger: -0.04 }, 0.1)
      .to(media, { clipPath: PIENO, duration: 1.1, ease: 'scatto', stagger: 0.06 }, 0.55)
      .fromTo(media.map((m) => m.firstElementChild), { scale: 1.25 }, { scale: 1, duration: 1.4, ease: 'scatto', stagger: 0.06 }, 0.55)
      .to(piede, { opacity: 1, duration: 0.8, ease: 'power2.out' }, 0.8);
  };
  const chiudi = (poi?: () => void) => {
    if (!aperto) return;
    aperto = false;
    etichetta('Menu');
    bottone.setAttribute('aria-expanded', 'false');
    if (piano) { finito(poi); return; }
    corre = true;
    tl?.kill();
    tl = gsap.timeline({ defaults: { duration: 1, ease: 'spinta' }, onComplete: () => finito(poi) })
      .to($$('[data-pagina], [data-piede]'), { y: 0 }, 0)
      .to(menu, { clipPath: 'polygon(0% 0%, 100% 0%, 100% 0%, 0% 0%)' }, 0)
      .to(dentro, { yPercent: -50 }, 0)
      .to([...testi, ...media, piede], { opacity: 0.25 }, 0);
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

  // i link del menu: il menu risale, poi si cambia pagina (o si salta alla sezione)
  const suLink = (e: Event) => {
    const a = (e.target as Element).closest('a[href]') as HTMLAnchorElement | null;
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
    tl?.kill();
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
    .fromTo($('[data-piede-dentro]', piede), { yPercent: -30 }, { yPercent: 0, ease: 'none' }, 0);
  if (!puntatore()) return fine;

  // il marchio segue il puntatore, come un obiettivo che cerca l'inquadratura
  const svg = $('[data-disegno] svg', piede)!;
  gsap.set(svg, { transformPerspective: 900, transformOrigin: '50% 50%' });
  const rx = gsap.quickTo(svg, 'rotationX', { duration: 1.4, ease: 'power3.out' });
  const ry = gsap.quickTo(svg, 'rotationY', { duration: 1.4, ease: 'power3.out' });
  const muovi = (e: PointerEvent) => {
    rx(-((e.clientY / innerHeight) * 2 - 1) * 12);
    ry(((e.clientX / innerWidth) * 2 - 1) * 18);
  };
  const lascia = () => { rx(0); ry(0); };
  piede.addEventListener('pointermove', muovi);
  piede.addEventListener('pointerleave', lascia);
  return () => { fine(); piede.removeEventListener('pointermove', muovi); piede.removeEventListener('pointerleave', lascia); };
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
