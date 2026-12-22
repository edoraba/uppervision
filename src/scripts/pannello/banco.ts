/**
 * Il banco di lavoro (src/components/pannello/Banco.astro): le schede del
 * modulo, il riquadro a destra con le sue parti, il segno delle modifiche non
 * salvate e la conferma prima di pubblicare con qualcosa da sistemare.
 *
 * Sopra i 1100 px il riquadro sta accanto al modulo: aperto o chiuso, la parte
 * scelta e la larghezza si ricordano. Sotto è un foglio a tutto schermo che si
 * apre dalla barra in fondo, e nasce sempre chiuso.
 */
import type { Dove, EsitoControlli } from '../../lib/controlli';
import { creaControlli } from './controlli';
import { creaVivo } from './vivo';

const banco = document.querySelector<HTMLElement>('[data-banco]');
const modulo = banco && (document.getElementById(banco.dataset.modulo ?? '') as HTMLFormElement | null);
if (banco && modulo) avvia(banco, modulo);

/** Una fila di linguette: clic, frecce, Inizio e Fine. Restituisce chi ne apre una. */
function linguette(fila: HTMLElement | null, scelta: (id: string) => void) {
  const tutte = [...(fila?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? [])];
  const apri = (id: string) => {
    if (!tutte.some((t) => t.dataset.apre === id)) return;
    for (const t of tutte) {
      const si = t.dataset.apre === id;
      t.setAttribute('aria-selected', String(si));
      t.tabIndex = si ? 0 : -1;
    }
    scelta(id);
  };
  fila?.addEventListener('click', (e) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-apre]')?.dataset.apre;
    if (id) apri(id);
  });
  fila?.addEventListener('keydown', (e) => {
    const k = tutte.indexOf(document.activeElement as HTMLButtonElement);
    const j = { ArrowRight: k + 1, ArrowLeft: k - 1, Home: 0, End: tutte.length - 1 }[e.key];
    if (k < 0 || j === undefined) return;
    e.preventDefault();
    const t = tutte[(j + tutte.length) % tutte.length]!;
    apri(t.dataset.apre!);
    t.focus();
  });
  return apri;
}

function avvia(banco: HTMLElement, modulo: HTMLFormElement) {
  const largo = matchMedia('(min-width: 1100px)');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const corpo = banco.querySelector<HTMLElement>('[data-banco-corpo]')!;
  const lato = banco.querySelector<HTMLElement>('[data-lato]')!;
  const salvataggio = banco.querySelector<HTMLElement>('[data-salvataggio]')!;

  // ── le schede del modulo ──
  const pezzi = [...banco.querySelectorAll<HTMLElement>('[data-scheda]')];
  const chiaveScheda = `scheda:${location.pathname}`;
  let scheda = pezzi[0]?.dataset.scheda ?? '';
  const apriScheda = linguette(banco.querySelector('[data-schede]'), (id) => {
    scheda = id;
    for (const p of pezzi) p.hidden = p.dataset.scheda !== id;
    sessionStorage.setItem(chiaveScheda, id);
  });
  const mostraScheda = (e: Element | null | undefined) => {
    const id = e?.closest<HTMLElement>('[data-scheda]')?.dataset.scheda;
    if (id && id !== scheda) apriScheda(id);
  };
  apriScheda(sessionStorage.getItem(chiaveScheda) ?? scheda);
  // un campo sbagliato in una scheda chiusa: il browser non potrebbe mostrarlo
  let avvisato = false;
  modulo.addEventListener(
    'invalid',
    (e) => {
      if (avvisato) return;
      avvisato = true;
      setTimeout(() => (avvisato = false), 0);
      mostraScheda(e.target as Element);
    },
    true
  );

  // ── andare dove si corregge ──
  const lampo = (e: Element) => {
    if (!calmo) e.animate([{ boxShadow: '0 0 0 3px #26b4e9' }, { boxShadow: '0 0 0 3px #26b4e9', offset: 0.6 }, { boxShadow: '0 0 0 3px transparent' }], { duration: 1400 });
  };
  const vai = (d: Dove) => {
    if (!largo.matches) chiudiLato();
    if (d.blocco !== undefined) {
      mostraScheda(modulo.querySelector('[data-editor]'));
      modulo.dispatchEvent(new CustomEvent('vai-al-blocco', { detail: { indice: d.blocco, lampo } }));
      return;
    }
    const campi = [...modulo.querySelectorAll<HTMLElement>(`[name="${CSS.escape(d.campo ?? '')}"]`)];
    const campo = campi[d.indice ?? 0] ?? campi[0];
    if (!campo) return;
    mostraScheda(campo);
    // una foto è un campo nascosto: si va al bottone che la sceglie. Un menu ha il suo bottone
    const meta =
      campo instanceof HTMLInputElement && campo.type === 'hidden'
        ? campo.closest('[data-foto-scelta], .riquadro')?.querySelector<HTMLElement>('button')
        : (campo.closest('.menu')?.querySelector<HTMLElement>('button') ?? campo.closest('[data-etichette]')?.querySelector<HTMLElement>('li input, [data-aggiungi]') ?? campo);
    if (!meta) return;
    meta.scrollIntoView({ block: 'center', behavior: calmo ? 'auto' : 'smooth' });
    meta.focus({ preventScroll: true });
    lampo(meta);
  };

  // ── il riquadro ──
  const parti = [...lato.querySelectorAll<HTMLElement>('[data-parte]')];
  const radiceVivo = lato.querySelector<HTMLElement>('[data-parte="anteprima"]');
  const vivo = radiceVivo && creaVivo(radiceVivo, modulo, vai);
  // il campo in cui si scrive si accende nell'anteprima, se la pagina dice dov'è (src/lib/segna.ts)
  modulo.addEventListener('focusin', (e) => {
    const chi = e.target as HTMLElement;
    const nome = (chi.closest('[data-foto-scelta], [data-etichette], .menu')?.querySelector('[name]') ?? chi).getAttribute('name');
    if (!nome) return;
    const uguali = [...modulo.querySelectorAll(`[name="${CSS.escape(nome)}"]`)];
    vivo?.guarda({ campo: nome, indice: Math.max(0, uguali.findIndex((x) => x === chi || x.closest('.menu')?.contains(chi))) });
  });
  let parte = '';
  let aperto = false;
  let daDove: HTMLElement | null = null;
  const aggiornaVivo = () => vivo?.mostra(aperto && parte === 'anteprima');
  const apriParte = linguette(lato.querySelector('[data-parti]'), (id) => {
    parte = id;
    for (const p of parti) p.hidden = p.dataset.parte !== id;
    localStorage.setItem('lato-parte', id);
    aggiornaVivo();
  });
  const imposta = (si: boolean) => {
    aperto = si;
    banco.classList.toggle('con-lato', si);
    // il foglio copre la pagina: quello che c'è sotto non si raggiunge
    const foglio = si && !largo.matches;
    document.documentElement.classList.toggle('con-foglio', foglio);
    lato.setAttribute('role', foglio ? 'dialog' : 'complementary');
    lato.toggleAttribute('aria-modal', foglio);
    for (const e of [document.querySelector('.barra'), ...[...banco.children].filter((x) => x !== lato && !(x instanceof HTMLDialogElement))]) e?.toggleAttribute('inert', foglio);
    aggiornaVivo();
  };
  const ricorda = (si: boolean) => {
    if (largo.matches) localStorage.setItem('lato-aperto', si ? '1' : '0');
  };
  const apriLato = (id: string, chi?: HTMLElement) => {
    daDove = chi ?? null;
    imposta(true);
    ricorda(true);
    apriParte(id);
    lato.querySelector<HTMLElement>(`#linguetta-${id}`)?.focus();
  };
  const chiudiLato = () => {
    if (!aperto) return;
    imposta(false);
    ricorda(false);
    (daDove?.offsetParent ? daDove : banco.querySelector<HTMLElement>('.lato-apri'))?.focus();
  };
  for (const b of banco.querySelectorAll<HTMLElement>('[data-lato-apri]')) b.addEventListener('click', () => apriLato(b.dataset.latoApri!, b));
  lato.querySelector('[data-lato-chiudi]')?.addEventListener('click', chiudiLato);
  lato.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !largo.matches) chiudiLato();
  });
  const prima = localStorage.getItem('lato-parte') ?? '';
  apriParte(parti.some((p) => p.dataset.parte === prima) ? prima : parti[0]!.dataset.parte!);
  const secondoSchermo = () => imposta(largo.matches && localStorage.getItem('lato-aperto') !== '0');
  largo.addEventListener('change', secondoSchermo);
  secondoSchermo();

  // la larghezza, trascinando il bordo o con le frecce
  const bordo = lato.querySelector<HTMLElement>('[data-lato-bordo]')!;
  const MIN = 340;
  const massimo = () => Math.max(MIN, innerWidth - 460);
  const larghezza = (px: number) => {
    const w = Math.round(Math.max(MIN, Math.min(massimo(), px)));
    banco.style.setProperty('--lato', `${String(w)}px`);
    bordo.setAttribute('aria-valuenow', String(w));
    bordo.setAttribute('aria-valuemin', String(MIN));
    bordo.setAttribute('aria-valuemax', String(massimo()));
    return w;
  };
  const misura = Number(localStorage.getItem('lato-largo')) || Math.round(innerWidth * 0.42);
  larghezza(misura);
  bordo.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    bordo.setPointerCapture(e.pointerId);
    banco.classList.add('tira');
    const muovi = (m: PointerEvent) => localStorage.setItem('lato-largo', String(larghezza(innerWidth - m.clientX)));
    bordo.addEventListener('pointermove', muovi);
    bordo.addEventListener(
      'lostpointercapture',
      () => {
        bordo.removeEventListener('pointermove', muovi);
        banco.classList.remove('tira');
      },
      { once: true }
    );
  });
  bordo.addEventListener('keydown', (e) => {
    const passo = { ArrowLeft: 40, ArrowRight: -40 }[e.key];
    if (!passo) return;
    e.preventDefault();
    localStorage.setItem('lato-largo', String(larghezza(lato.offsetWidth + passo)));
  });

  // ── controlli ──
  let ultimo: EsitoControlli | null = null;
  const conto = (e: HTMLElement, errori: number, avvisi: number) => {
    const n = errori || avvisi;
    e.hidden = !n;
    e.textContent = String(n);
    e.classList.toggle('errore', errori > 0);
    e.title = errori ? 'Da sistemare' : 'Consigli';
  };
  const postoDi = (d: Dove) => (d.blocco !== undefined ? modulo.querySelector('[data-editor]') : d.campo ? modulo.querySelector(`[name="${CSS.escape(d.campo)}"]`) : null);
  /** Quanti risultati cadono in una scheda o in un capitolo: `qui` dice se il campo ci sta. */
  const contoDi = (e: EsitoControlli, c: HTMLElement, qui: (posto: Element) => boolean) => {
    const suoi = e.risultati.filter((r) => {
      const posto = r.livello !== 'ok' && postoDi(r.dove);
      return posto && qui(posto);
    });
    conto(c, suoi.filter((r) => r.livello === 'errore').length, suoi.filter((r) => r.livello === 'avviso').length);
  };
  const controlli = creaControlli({
    radice: lato.querySelector<HTMLElement>('[data-parte="controlli"]')!,
    modulo,
    vai,
    arrivato: (e) => {
      ultimo = e;
      for (const c of banco.querySelectorAll<HTMLElement>('[data-conto]')) conto(c, e.errori, e.avvisi);
      for (const c of banco.querySelectorAll<HTMLElement>('[data-conto-scheda]')) contoDi(e, c, (x) => x.closest<HTMLElement>('[data-scheda]')?.dataset.scheda === c.dataset.contoScheda);
      for (const c of banco.querySelectorAll<HTMLElement>('[data-conto-capitolo]')) contoDi(e, c, (x) => x.closest('[data-capitolo]')?.id === c.dataset.contoCapitolo);
    },
  });

  // ── modifiche, salvataggio, pubblicazione ──
  // `cambiato` lo mandano editor, foto e righe, che non fanno nascere un input
  for (const tipo of ['input', 'change', 'cambiato']) {
    modulo.addEventListener(tipo, (e) => {
      // la pagina scelta per l'anteprima di una foto non è una modifica
      if ((e.target as HTMLElement).matches('[data-solo-anteprima]')) {
        vivo?.cambiato();
        return;
      }
      salvataggio.textContent = 'Modifiche non salvate';
      salvataggio.classList.add('sporco');
      vivo?.cambiato();
      controlli.cambiato();
    });
  }
  // "?salvato=1" serve a questa apertura: ricaricando non deve ridirlo
  if (location.search) history.replaceState(history.state, '', location.pathname);
  const chiaveAltezza = `altezza:${location.pathname}`;
  const chi = () => (largo.matches ? corpo : document.scrollingElement!);
  const altezza = Number(sessionStorage.getItem(chiaveAltezza));
  sessionStorage.removeItem(chiaveAltezza);
  // con un errore si resta in cima, dove c'è scritto
  if (altezza && !corpo.querySelector('.avviso.errore')) requestAnimationFrame(() => chi().scrollTo(0, altezza));

  const conferma = banco.querySelector<HTMLDialogElement>('[data-conferma]')!;
  let confermato = false;
  let bottone: HTMLElement | null = null;
  // in cattura: prima di chi, all'invio, considera salvate le modifiche
  banco.addEventListener(
    'submit',
    (e) => {
      if (e.target !== modulo) return;
      const chiede = e.submitter as HTMLButtonElement | null;
      const errori = ultimo?.risultati.filter((r) => r.livello === 'errore') ?? [];
      if (chiede?.value === 'pubblica' && errori.length && !confermato) {
        e.preventDefault();
        e.stopPropagation();
        bottone = chiede;
        const ferma = errori.some((r) => r.blocca);
        conferma.querySelector('[data-conferma-titolo]')!.textContent = ferma ? 'Non si può ancora pubblicare' : 'C’è qualcosa da sistemare';
        conferma.querySelector('[data-conferma-elenco]')!.replaceChildren(
          ...errori.slice(0, 6).map((r) => {
            const li = document.createElement('li');
            li.textContent = r.messaggio;
            return li;
          })
        );
        conferma.querySelector('[data-conferma-nota]')!.textContent = ferma ? 'La bozza invece si può salvare quando vuoi.' : 'Si può pubblicare lo stesso, e sistemare dopo.';
        conferma.querySelector<HTMLElement>('[data-conferma-avanti]')!.hidden = ferma;
        conferma.showModal();
        return;
      }
      sessionStorage.setItem(chiaveAltezza, String(chi().scrollTop));
    },
    true
  );
  conferma.querySelector('[data-conferma-guarda]')?.addEventListener('click', () => {
    conferma.close();
    apriLato('controlli', bottone ?? undefined);
  });
  conferma.querySelector('[data-conferma-avanti]')?.addEventListener('click', () => {
    confermato = true;
    conferma.close();
    modulo.requestSubmit(bottone as HTMLButtonElement);
  });
  conferma.addEventListener('click', (e) => {
    if (e.target === conferma) conferma.close();
  });
  addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 's') return;
    e.preventDefault();
    const b = banco.querySelector<HTMLButtonElement>('button[value="salva"]');
    if (b && !document.querySelector('dialog[open]')) modulo.requestSubmit(b);
  });
}
