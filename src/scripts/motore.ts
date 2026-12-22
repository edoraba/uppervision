/**
 * Il motore del movimento. Regole (CLAUDE.md, DESIGN.md):
 * - un solo orologio: Lenis gira sul ticker di GSAP, nessun requestAnimationFrame
 *   nostro, nessun listener di scroll;
 * - ogni effetto di pagina si registra con `onPage` e restituisce la sua pulizia,
 *   che gira prima dello scambio di pagina del ClientRouter;
 * - con reduced motion niente scroll morbido, niente scrub, niente teatro:
 *   ogni modulo ha il suo percorso ridotto.
 *
 * Il passaggio tra le pagine è l'otturatore: righe di lamelle che si chiudono
 * mentre la pagina nuova si scarica e si riaprono su quella nuova.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';
import { Flip } from 'gsap/Flip';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase, Flip);
CustomEase.create('cornice', 'M0,0 C0.62,0 0.12,1 1,1');
// scatto: parte di colpo e si posa piano (foto che entra in cornice)
CustomEase.create('scatto', 'M0,0 C0.071,0.505 0.192,0.726 0.318,0.852 0.45,0.984 0.504,1 1,1');
// spinta: lenta, decisa a metà, lenta (menu che spinge giù la pagina)
CustomEase.create('spinta', 'M0,0 C0.87,0 0.13,1 1,1');

export { gsap, ScrollTrigger, SplitText, Flip };

// `data-quieto`: l'anteprima dal vivo della dashboard, che si ricarica a ogni modifica
export const ridotto = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-quieto');
export const puntatore = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
export const largo = () => matchMedia('(min-width: 821px)').matches;
export const attesa = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
export const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
export const limita = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const due = (n: number) => String(n).padStart(2, '0');

/**
 * Un ritaglio `inset()` da animare: quattro numeri (alto, destra, basso,
 * sinistra) in percentuale o in px. Mai `gsap.to(el, { clipPath })` da un
 * valore già impostato: il browser accorcia `inset(50% 50% 50% 50%)` in
 * `inset(50%)` e `inset(0px 9px 0px 9px)` in `inset(0px 9px)`, GSAP parte da
 * lì e i numeri che mancano valgono 0, così il ritaglio scappa verso un
 * angolo (21-12-2026, lo Studio e i provini). Qui si animano i numeri e la
 * stringa si scrive intera. `fromTo` con le due stringhe intere va bene.
 * Dentro uno scrub con `invalidateOnRefresh` nemmeno questo: un refresh fa
 * rileggere i valori di partenza a metà corsa. Lì il ritaglio si calcola
 * dall'avanzamento e si scrive a ogni passo (src/scripts/studio.ts).
 */
export type Inset = [number, number, number, number];
export function ritaglio(el: HTMLElement, da: Inset, unita: '%' | 'px' = '%') {
  const q = { t: da[0], r: da[1], b: da[2], l: da[3] };
  const scrivi = () => {
    el.style.clipPath = `inset(${q.t}${unita} ${q.r}${unita} ${q.b}${unita} ${q.l}${unita})`;
  };
  scrivi();
  return {
    /** Il tween verso `a`: si mette in una timeline o parte da solo. */
    // lazy: false, perché due tween di fila sullo stesso ritaglio leggano
    // ognuno la fine dell'altro anche quando lo scrub salta in avanti
    a: (a: Inset, vars: gsap.TweenVars = {}) => gsap.to(q, { t: a[0], r: a[1], b: a[2], l: a[3], lazy: false, ...vars, onUpdate: scrivi }),
    /** Subito, senza tween (i tween ancora da partire leggeranno da qui). */
    metti: (a: Inset) => {
      [q.t, q.r, q.b, q.l] = a;
      scrivi();
    },
  };
}

// ---------------------------------------------------------------- scorrimento
let lenis: Lenis | null = null;
export const scorrimento = () => lenis;

function accendiLenis() {
  if (lenis || ridotto()) return;
  lenis = new Lenis({ lerp: 0.085, autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis?.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

/** Ferma e riavvia lo scroll (menu, visore, apertura). Conta le richieste. */
const blocchi = new Set<string>();
export function blocca(chi: string) {
  blocchi.add(chi);
  lenis?.stop();
  document.documentElement.classList.add('bloccato');
}
export function sblocca(chi: string) {
  blocchi.delete(chi);
  if (blocchi.size) return;
  lenis?.start();
  document.documentElement.classList.remove('bloccato');
}

/** Porta a un elemento o a una y. `subito` salta senza animazione. */
export function vai(meta: string | Element | number, subito = false) {
  const el = typeof meta === 'string' ? (meta === '#' || meta === '#top' ? 0 : $(meta)) : meta;
  if (el === null) return;
  if (lenis) {
    // Un salto ferma prima lo scorrimento in corso. Lenis non lo fa da sé se è
    // già alla meta: cambiando pagina il router la porta a 0, e l'inerzia di
    // prima riportava in fondo quella nuova (22-12-2026)
    if (subito) lenis.reset();
    lenis.resize();
    lenis.scrollTo(el as HTMLElement | number, subito ? { immediate: true, force: true } : { duration: 1.6, force: true });
  } else if (typeof el === 'number') {
    scrollTo(0, el);
  } else {
    el.scrollIntoView();
  }
}

// ---------------------------------------------------------------- pagine
type Pulizia = void | (() => void);
type Modulo = (pagina: Document) => Pulizia;
const moduli: Modulo[] = [];
const ultimi: Modulo[] = [];
let pulizie: (() => void)[] = [];
let pulizieUltimi: (() => void)[] = [];
let inArrivo: Modulo[] = [];
let viva = false;

function esegui(fn: Modulo, dove = pulizie) {
  let p: Pulizia;
  const ctx = gsap.context(() => {
    try { p = fn(document); } catch (errore) { console.error(errore); } // un modulo rotto non ferma gli altri
  });
  dove.push(() => { if (typeof p === 'function') p(); ctx.revert(); });
}

const accendiUltimi = () => ultimi.forEach((fn) => esegui(fn, pulizieUltimi));
function spegniUltimi() {
  pulizieUltimi.reverse().forEach((f) => f());
  pulizieUltimi = [];
}

/**
 * Registra un effetto di pagina: gira a ogni pagina, la pulizia prima dello scambio.
 *
 * Mai `once: true` in uno `scrollTrigger` legato a un'animazione: se la pagina
 * si apre già scorsa (ricarica a metà, tasto indietro) il trigger si elimina
 * mentre GSAP conta quelli prima di lui, e la creazione del successivo va in
 * errore (22-12-2026). Non serve: di base l'animazione parte una volta sola.
 *
 * I ScrollTrigger si misurano nell'ordine in cui nascono, e ogni pin sposta
 * solo quelli creati dopo di lui. Chi sta in fondo alla pagina (il piede) si
 * registra con `{ ultimo: true }` e gira sempre dopo i moduli della pagina,
 * così misura gli spazi dei loro pin. Mai `refreshPriority`: basta su un
 * trigger solo e GSAP riordina tutti gli altri per posizione, e la home si
 * rompe (10-12-2026, il globo smetteva di disegnarsi a tutto schermo).
 */
export function onPage(fn: Modulo, { ultimo = false } = {}) {
  (ultimo ? ultimi : moduli).push(fn);
  if (!viva) return;
  // Al primo arrivo il layout accende la pagina prima che arrivino gli script
  // della pagina stessa: i loro moduli si raccolgono e partono insieme, con
  // gli ultimi smontati e rimontati in coda e un solo refresh.
  if (!inArrivo.length) queueMicrotask(arrivano);
  inArrivo.push(fn);
}

function arrivano() {
  const nuovi = inArrivo.filter((fn) => !ultimi.includes(fn));
  inArrivo = [];
  if (!viva) return;
  spegniUltimi();
  nuovi.forEach((fn) => esegui(fn));
  accendiUltimi();
  ScrollTrigger.refresh();
}

function accendiPagina() {
  viva = true;
  moduli.forEach((fn) => esegui(fn));
  accendiUltimi();
  ScrollTrigger.refresh();
}

function spegniPagina() {
  viva = false;
  entrata = false;
  inArrivo = [];
  spegniUltimi();
  pulizie.reverse().forEach((f) => f());
  pulizie = [];
  ScrollTrigger.getAll().forEach((t) => t.kill());
  blocchi.clear();
  document.documentElement.classList.remove('bloccato', 'menu-aperto');
}

// ---------------------------------------------------------------- otturatore
const RIGHE = 4;
const COLONNE = 16;
let lamelle: HTMLElement[] = [];

function costruisciOtturatore(valore: number) {
  const box = document.getElementById('otturatore');
  if (!box) return;
  box.textContent = '';
  lamelle = [];
  const w = innerWidth / COLONNE;
  const h = innerHeight / RIGHE;
  for (let r = 0; r < RIGHE; r++) {
    for (let c = 0; c < COLONNE; c++) {
      const b = document.createElement('i');
      // si sovrappongono di qualche pixel: chiuse non lasciano fughe a nessuno zoom
      const x = Math.floor(c * w) - 1;
      const y = Math.floor(r * h) - 1;
      b.style.cssText = `left:${x}px;top:${y}px;width:${Math.ceil((c + 1) * w) - x + 2}px;height:${Math.ceil((r + 1) * h) - y + 2}px;transform-origin:${r % 2 === 0 ? 'left' : 'right'} center`;
      box.append(b);
      lamelle.push(b);
    }
  }
  gsap.set(lamelle, { scaleX: valore });
}

function muoviOtturatore(valore: 0 | 1) {
  return new Promise<void>((fatto) => {
    if (!lamelle.length) costruisciOtturatore(valore ? 0 : 1);
    if (ridotto()) {
      gsap.set(lamelle, { scaleX: valore });
      return fatto();
    }
    const tl = gsap.timeline({ onComplete: fatto });
    for (let r = 0; r < RIGHE; r++) {
      const riga = lamelle.slice(r * COLONNE, (r + 1) * COLONNE);
      tl.to(riga, { scaleX: valore, duration: 0.6, ease: 'power3.inOut', stagger: { each: 0.025, from: r % 2 === 0 ? 'start' : 'end' } }, 0);
    }
  });
}
export const chiudiOtturatore = () => muoviOtturatore(1);
export const apriOtturatore = () => muoviOtturatore(0);

// ---------------------------------------------------------------- avvio
let avviato = false;
let navigando = false;
let navigato = false;

/** Vero se la pagina è arrivata dal router (l'otturatore la sta riaprendo), falso al primo caricamento. */
export const daNavigazione = () => navigato;

/**
 * Al refresh la pagina riparte dall'alto (deciso il 10-12-2026). Al ricarico
 * la posizione la rimettono in due: il browser, perché il router di Astro
 * lascia `scrollRestoration` su 'auto' prima di uscire, e il router stesso,
 * che rilegge `history.state.scrollY`. Qui si azzerano entrambi, solo quando
 * la pagina è stata ricaricata: avanti e indietro tra le pagine restano come
 * li gestisce il router.
 */
const dopoIlLoad = (fn: () => void) => (document.readyState === 'complete' ? fn() : addEventListener('load', fn, { once: true }));

function inCimaSeRicarica() {
  const voce = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (voce?.type === 'reload') {
    if (history.state) history.replaceState({ ...history.state, scrollX: 0, scrollY: 0 }, '');
    scrollTo({ top: 0, left: 0, behavior: 'instant' });
    // il browser può riapplicare la posizione fino al load: si azzera anche lì
    dopoIlLoad(() => vai(0, true));
  }
  // registrato dopo il load, gira dopo quello del router e vince: niente ripristino nativo al prossimo refresh
  dopoIlLoad(() => addEventListener('beforeunload', () => { history.scrollRestoration = 'manual'; }));
}

/** Una volta sola, dal layout. */
export function avvia() {
  if (avviato) return;
  avviato = true;
  history.scrollRestoration = 'manual';
  inCimaSeRicarica();
  accendiLenis();
  costruisciOtturatore(0);
  addEventListener('resize', () => costruisciOtturatore(lamelle.length ? Number(gsap.getProperty(lamelle[0]!, 'scaleX')) : 0));

  // avanti e indietro: la pagina torna dove era, misurata dopo i pin (deciso il 10-12-2026)
  let ritorno = false;
  let quota = 0;
  document.addEventListener('astro:before-preparation', (e) => {
    navigando = true;
    ritorno = e.navigationType === 'traverse';
    const scarica = e.loader;
    e.loader = async () => {
      await Promise.all([chiudiOtturatore(), scarica()]);
    };
  });
  document.addEventListener('astro:before-swap', (e) => {
    spegniPagina();
    const html = e.newDocument.documentElement;
    html.classList.add('js');
    if (lenis) html.classList.add('lenis', 'lenis-smooth');
  });
  document.addEventListener('astro:after-swap', () => {
    document.getElementById('carica')?.remove(); // l'apertura col marchio è solo del primo arrivo
    lenis?.resize();
    // il router ha già spostato la cronologia: lo stato è quello della pagina d'arrivo
    quota = ritorno ? Number(history.state?.scrollY) || 0 : 0;
    if (!location.hash || ritorno) vai(0, true);
  });
  document.addEventListener('astro:page-load', async () => {
    if (!navigando) return;
    navigando = false;
    navigato = true;
    accendiPagina();
    if (ritorno) vai(quota, true);
    else if (location.hash) vai(location.hash, true);
    await attesa(80);
    entrata = true;
    document.dispatchEvent(new CustomEvent('uv:entra'));
    await apriOtturatore();
  });

  accendiPagina();
  if (location.hash && !document.getElementById('carica')) vai(location.hash, true);
}

/** Su ogni pagina tranne il primo arrivo in home: segnale che l'otturatore si sta aprendo. */
let entrata = false;
export function quandoEntra(fn: () => void) {
  if (entrata) { fn(); return () => {}; }
  const h = () => fn();
  document.addEventListener('uv:entra', h, { once: true });
  return () => document.removeEventListener('uv:entra', h);
}
