/**
 * I menu a tendina della dashboard con l'aspetto del sito (22-12-2026). Il
 * `<select>` resta nel modulo, nascosto: tiene il valore, viaggia con l'invio
 * e manda `input` e `change` come sempre, quindi il resto del codice non
 * cambia. Accanto nasce un bottone con il suo elenco (combobox con listbox,
 * come lo descrivono le ARIA Authoring Practices): frecce, Inizio e Fine, Invio,
 * Esc, e si può scrivere l'inizio di una voce.
 *
 * L'elenco sta nel top layer (attributo `popover`), così nessun riquadro lo
 * taglia. Dove il browser non ha i popover resta il select vero.
 *
 * Chi cambia il valore da codice manda al select l'evento `riscritto`.
 */
let numero = 0;
let aperto: (() => void) | null = null;

const icona = (nome: string) => document.querySelector<HTMLTemplateElement>(`template[data-icona-menu="${nome}"]`)?.content.cloneNode(true) ?? '';

/** Veste un select. Restituisce l'involucro, da mettere al suo posto se il select non è ancora nella pagina. */
export function vesti(select: HTMLSelectElement): HTMLElement {
  if (select.dataset.vestito !== undefined || !('popover' in HTMLElement.prototype)) return select.closest<HTMLElement>('.menu') ?? select;
  select.dataset.vestito = '';
  const id = `menu-${String(++numero)}`;
  const guscio = document.createElement('div');
  guscio.className = 'menu';
  const bottone = document.createElement('button');
  bottone.type = 'button';
  bottone.className = 'menu-bottone';
  bottone.id = `${id}-b`;
  bottone.setAttribute('role', 'combobox');
  bottone.setAttribute('aria-haspopup', 'listbox');
  bottone.setAttribute('aria-expanded', 'false');
  bottone.setAttribute('aria-controls', id);
  const valore = document.createElement('span');
  valore.id = `${id}-v`;
  bottone.append(valore, icona('giu'));
  const elenco = document.createElement('div');
  elenco.className = 'menu-elenco';
  elenco.id = id;
  elenco.setAttribute('role', 'listbox');
  elenco.popover = 'manual';

  // il nome è quello dell'etichetta del campo, seguito dal valore scelto
  const nome = select.getAttribute('aria-label');
  const etichetta = select.labels?.[0];
  if (nome) {
    elenco.setAttribute('aria-label', nome);
    bottone.setAttribute('aria-label', nome);
  } else if (etichetta) {
    const chi = etichetta.contains(select) ? (etichetta.querySelector<HTMLElement>(':scope > span') ?? etichetta) : etichetta;
    chi.id ||= `${id}-e`;
    elenco.setAttribute('aria-labelledby', chi.id);
    bottone.setAttribute('aria-labelledby', `${chi.id} ${valore.id}`);
  }

  if (select.parentNode) select.replaceWith(guscio);
  guscio.append(select, bottone, elenco);
  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');
  // l'etichetta porta il fuoco al select: si passa al bottone
  select.addEventListener('focus', () => bottone.focus());

  let voci: HTMLElement[] = [];
  let attiva = -1;
  let cercato = '';
  let pausa: ReturnType<typeof setTimeout> | undefined;

  const scrivi = () => {
    const o = select.selectedOptions[0];
    valore.textContent = o?.textContent?.trim() ?? '';
    bottone.disabled = select.disabled;
  };
  const punta = (k: number, scorri = true) => {
    voci[attiva]?.classList.remove('attiva');
    attiva = Math.max(0, Math.min(voci.length - 1, k));
    const v = voci[attiva];
    if (!v) return;
    v.classList.add('attiva');
    bottone.setAttribute('aria-activedescendant', v.id);
    if (scorri) v.scrollIntoView({ block: 'nearest' });
  };
  const disegna = () => {
    voci = [];
    const unaVoce = (o: HTMLOptionElement) => {
      const d = document.createElement('div');
      d.className = 'menu-voce';
      d.id = `${id}-${String(voci.length)}`;
      d.setAttribute('role', 'option');
      d.setAttribute('aria-selected', String(o.selected));
      d.dataset.k = String(voci.length);
      const t = document.createElement('span');
      t.textContent = o.textContent?.trim() ?? '';
      d.append(t, icona('spunta'));
      voci.push(d);
      return d;
    };
    elenco.replaceChildren(
      ...[...select.children].flatMap((n) => {
        if (n instanceof HTMLOptionElement) return [unaVoce(n)];
        if (!(n instanceof HTMLOptGroupElement)) return [];
        const g = document.createElement('div');
        g.setAttribute('role', 'group');
        g.setAttribute('aria-label', n.label);
        const t = document.createElement('span');
        t.className = 'menu-gruppo';
        t.setAttribute('aria-hidden', 'true');
        t.textContent = n.label;
        g.append(t, ...[...n.children].filter((o): o is HTMLOptionElement => o instanceof HTMLOptionElement).map(unaVoce));
        return [g];
      })
    );
  };
  const posa = () => {
    const r = bottone.getBoundingClientRect();
    const sotto = innerHeight - r.bottom - 12;
    const sopra = r.top - 12;
    const su = sotto < Math.min(240, elenco.scrollHeight) && sopra > sotto;
    elenco.style.minWidth = `${String(r.width)}px`;
    elenco.style.maxHeight = `${String(Math.min(360, su ? sopra : sotto))}px`;
    elenco.style.left = `${String(Math.max(8, Math.min(r.left, innerWidth - elenco.offsetWidth - 8)))}px`;
    elenco.style.top = su ? 'auto' : `${String(r.bottom + 4)}px`;
    elenco.style.bottom = su ? `${String(innerHeight - r.top + 4)}px` : 'auto';
  };

  const chiudi = () => {
    if (aperto !== chiudi) return;
    aperto = null;
    elenco.hidePopover();
    bottone.setAttribute('aria-expanded', 'false');
    bottone.removeAttribute('aria-activedescendant');
    removeEventListener('pointerdown', fuori, true);
    removeEventListener('scroll', scorre, true);
    removeEventListener('resize', chiudi);
    removeEventListener('blur', chiudi);
  };
  const fuori = (e: Event) => {
    if (!guscio.contains(e.target as Node)) chiudi();
  };
  // si chiude solo se il bottone si è spostato davvero: l'evento può arrivare in
  // ritardo, da uno scorrimento finito prima del clic
  let quota = 0;
  const scorre = (e: Event) => {
    if (e.target !== elenco && Math.abs(bottone.getBoundingClientRect().top - quota) > 1) chiudi();
  };
  const apri = () => {
    aperto?.();
    disegna();
    elenco.showPopover();
    posa();
    quota = bottone.getBoundingClientRect().top;
    bottone.setAttribute('aria-expanded', 'true');
    aperto = chiudi;
    punta(Math.max(0, select.selectedIndex));
    addEventListener('pointerdown', fuori, true);
    addEventListener('scroll', scorre, true);
    addEventListener('resize', chiudi);
    // un clic dentro l'anteprima (un iframe) non arriva qui: arriva la perdita del fuoco
    addEventListener('blur', chiudi);
  };
  const scegli = (k: number) => {
    chiudi();
    if (k === select.selectedIndex || k < 0) return;
    select.selectedIndex = k;
    scrivi();
    select.dispatchEvent(new Event('input', { bubbles: true }));
    select.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const cerca = (lettera: string) => {
    clearTimeout(pausa);
    pausa = setTimeout(() => (cercato = ''), 600);
    cercato += lettera.toLowerCase();
    // la stessa lettera ripetuta gira tra le voci che cominciano così
    const ripete = [...cercato].every((c) => c === cercato[0]);
    const testo = ripete ? cercato[0]! : cercato;
    for (let i = ripete ? 1 : 0; i <= voci.length; i++) {
      const k = (attiva + i) % voci.length;
      if (voci[k]!.textContent!.trim().toLowerCase().startsWith(testo)) return punta(k);
    }
  };

  bottone.addEventListener('click', () => (aperto === chiudi ? chiudi() : apri()));
  bottone.addEventListener('keydown', (e) => {
    const su = aperto === chiudi;
    const lettera = e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey;
    if (!su) {
      if (!lettera && !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      apri();
      if (lettera) cerca(e.key);
      else if (e.key === 'Home') punta(0);
      else if (e.key === 'End') punta(voci.length - 1);
      return;
    }
    if (e.key === 'Tab') return scegli(attiva);
    const mosse: Record<string, () => void> = {
      ArrowDown: () => punta(attiva + 1),
      ArrowUp: () => punta(attiva - 1),
      Home: () => punta(0),
      End: () => punta(voci.length - 1),
      PageDown: () => punta(attiva + 8),
      PageUp: () => punta(attiva - 8),
      Enter: () => scegli(attiva),
      ' ': () => (cercato ? cerca(' ') : scegli(attiva)),
      Escape: chiudi,
    };
    if (!mosse[e.key] && !lettera) return;
    e.preventDefault();
    // Esc chiude il menu, non anche la finestra che lo contiene
    e.stopPropagation();
    if (mosse[e.key]) mosse[e.key]!();
    else cerca(e.key);
  });
  // il fuoco resta sul bottone: con il mouse si sceglie senza toglierlo
  elenco.addEventListener('pointerdown', (e) => e.preventDefault());
  elenco.addEventListener('pointermove', (e) => {
    const k = Number((e.target as HTMLElement).closest<HTMLElement>('.menu-voce')?.dataset.k ?? -1);
    if (k >= 0 && k !== attiva) punta(k, false);
  });
  elenco.addEventListener('click', (e) => {
    // dentro un'etichetta il clic arriverebbe anche al select
    e.preventDefault();
    e.stopPropagation();
    const v = (e.target as HTMLElement).closest<HTMLElement>('.menu-voce');
    if (v) scegli(Number(v.dataset.k));
  });
  select.addEventListener('riscritto', scrivi);
  select.addEventListener('change', scrivi);
  scrivi();
  return guscio;
}

export const vestiTutti = (radice: ParentNode = document) => {
  for (const s of radice.querySelectorAll('select')) vesti(s);
};
