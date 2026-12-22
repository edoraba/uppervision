/** La ricerca nel registro filtra mentre si scrive; un giorno rimasto vuoto sparisce. */
const cerca = document.querySelector<HTMLInputElement>('[data-cerca-registro]');
const giorni = [...document.querySelectorAll<HTMLElement>('[data-giorno]')];
const nessuna = document.querySelector<HTMLElement>('[data-nessuna]');
const nudo = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

cerca?.addEventListener('input', () => {
  const parole = nudo(cerca.value).split(/\s+/).filter(Boolean);
  let viste = 0;
  for (const g of giorni) {
    let qui = 0;
    for (const r of g.querySelectorAll<HTMLElement>('[data-parole]')) {
      r.hidden = !parole.every((p) => r.dataset.parole!.includes(p));
      if (!r.hidden) qui++;
    }
    g.hidden = qui === 0;
    viste += qui;
  }
  if (nessuna) {
    nessuna.hidden = viste > 0;
    nessuna.textContent = parole.length ? `Niente per "${cerca.value.trim()}".` : 'Ancora nessuna azione qui.';
  }
});

export {};
