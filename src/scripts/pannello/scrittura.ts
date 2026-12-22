/**
 * Gli aiuti a chi scrive nei testi: quanto è lungo un testo e quanto conviene,
 * come esce su Google, a che punto della pagina si è.
 */
const parole = (t: string) => (t.match(/[\p{L}\p{N}'’]+/gu) ?? []).length;

/**
 * Sotto un campo: con `data-ideale="25-60"` e `data-unita="parole"` dice sempre
 * a che punto si è; gli altri avvisano solo quando lo spazio sta per finire.
 */
export function vestiMisure(modulo: HTMLElement) {
  const guarda = (c: HTMLInputElement | HTMLTextAreaElement) => {
    const { ideale, unita = 'caratteri' } = c.dataset;
    const max = c.maxLength;
    let testo = '';
    let fuori = false;
    if (ideale && c.value.trim()) {
      const [da, a] = ideale.split('-').map(Number) as [number, number];
      const n = unita === 'parole' ? parole(c.value) : c.value.trim().length;
      fuori = n < da || n > a;
      testo = `${String(n)} ${unita}${fuori ? `, meglio tra ${String(da)} e ${String(a)}` : ''}`;
    } else if (ideale) testo = `Tra ${ideale.replace('-', ' e ')} ${unita}`;
    else if (max > 0 && c.value.length > max * 0.85) testo = `${String(max - c.value.length)} caratteri rimasti`;
    const ospite = c.parentElement!;
    let m = ospite.querySelector<HTMLElement>(':scope > .misura');
    if (!m) {
      if (!testo) return;
      m = document.createElement('small');
      m.className = 'misura';
      ospite.append(m);
    }
    m.textContent = testo;
    m.hidden = !testo;
    m.classList.toggle('fuori', fuori);
  };
  const campi = 'textarea[maxlength], input[maxlength]:not([data-elenco] input)';
  for (const c of modulo.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(campi)) guarda(c);
  modulo.addEventListener('input', (e) => {
    if ((e.target as HTMLElement).matches(campi)) guarda(e.target as HTMLInputElement);
  });
}

/** Il risultato di Google, con le stesse regole della pagina (src/lib/meta.ts): i campi vuoti li riempie il sito. */
export function vestiGoogle(modulo: HTMLFormElement) {
  const box = modulo.querySelector<HTMLElement>('[data-google]');
  if (!box) return;
  const valore = (nome: string) => (modulo.elements.namedItem(nome) as HTMLInputElement | null)?.value.trim() ?? '';
  const disegna = () => {
    const titolo = valore('seoTitolo');
    box.querySelector('[data-google-titolo]')!.textContent = titolo ? box.dataset.coda!.replace('{titolo}', () => titolo) : box.dataset.titolo!;
    box.querySelector('[data-google-testo]')!.textContent = valore('seoDescrizione') || box.dataset.descrizione!.replace('{descrizione}', () => valore('descrizione'));
  };
  modulo.addEventListener('input', disegna);
  disegna();
}

/** L'indice accanto: segna il capitolo in cima allo schermo e ci va senza toccare la cronologia. */
export function vestiCapitoli(modulo: HTMLElement) {
  const nav = modulo.querySelector<HTMLElement>('[data-capitoli]');
  if (!nav) return;
  const capitoli = [...modulo.querySelectorAll<HTMLElement>('[data-capitolo]')];
  const voci = new Map([...nav.querySelectorAll<HTMLAnchorElement>('a')].map((a) => [a.hash.slice(1), a]));
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let qui = '';
  const segna = (id: string) => {
    if (id === qui) return;
    qui = id;
    for (const [k, a] of voci) a.toggleAttribute('aria-current', k === id);
    voci.get(id)?.setAttribute('aria-current', 'true');
    // da stretto l'indice è una riga che scorre: la voce scelta resta in vista
    const a = voci.get(id);
    if (a && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: a.offsetLeft - nav.clientWidth / 2 + a.offsetWidth / 2, behavior: calmo ? 'auto' : 'smooth' });
  };
  // vale l'ultimo capitolo che ha passato un terzo dello schermo; in fondo, l'ultimo
  const guarda = () => {
    const giu = capitoli.filter((c) => c.getBoundingClientRect().top < innerHeight * 0.42).at(-1) ?? capitoli[0];
    const chi = scorre();
    const inFondo = chi.scrollTop > 0 && chi.scrollTop + chi.clientHeight >= chi.scrollHeight - 4;
    const scelto = inFondo ? (capitoli.find((c) => c.id === andato) ?? capitoli.at(-1)) : giu;
    if (scelto) segna(scelto.id);
  };
  const corpo = modulo.closest<HTMLElement>('[data-banco-corpo]');
  const scorre = () => (corpo && corpo.scrollHeight > corpo.clientHeight && getComputedStyle(corpo).overflowY === 'auto' ? corpo : document.scrollingElement!);
  // l'ultimo capitolo può non arrivare in cima: se ci si è andati dall'indice, resta quello
  let andato = '';
  nav.addEventListener('click', (e) => {
    const a = (e.target as Element).closest('a');
    const meta = a && document.getElementById(a.hash.slice(1));
    if (!meta) return;
    e.preventDefault();
    andato = meta.id;
    meta.scrollIntoView({ block: 'start', behavior: calmo ? 'auto' : 'smooth' });
    meta.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  });
  modulo.addEventListener('focusin', (e) => {
    const c = (e.target as Element).closest('[data-capitolo]');
    if (c) segna(c.id);
  });
  for (const chi of [corpo, document]) chi?.addEventListener('scroll', guarda, { passive: true });
  guarda();
}
