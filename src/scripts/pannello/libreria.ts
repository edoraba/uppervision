/**
 * L'elenco delle foto: la ricerca filtra mentre si scrive (senza JavaScript si
 * invia), e i testi alternativi scritti qui avvisano se si va via senza salvarli.
 */
const cerca = document.querySelector<HTMLInputElement>('[data-cerca-foto]');
const carte = [...document.querySelectorAll<HTMLElement>('[data-parole]')];
const nessuna = document.querySelector<HTMLElement>('[data-nessuna]');
const nudo = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

cerca?.addEventListener('input', () => {
  const parole = nudo(cerca.value).split(/\s+/).filter(Boolean);
  let viste = 0;
  for (const c of carte) {
    c.hidden = !parole.every((p) => c.dataset.parole!.includes(p));
    if (!c.hidden) viste++;
  }
  if (nessuna) {
    nessuna.hidden = viste > 0;
    nessuna.textContent = `Nessuna foto per "${cerca.value.trim()}".`;
  }
});

const testi = document.querySelector<HTMLFormElement>('form[data-scrivi-alt]');
if (testi) {
  let sporco = false;
  testi.addEventListener('input', () => (sporco = true));
  testi.addEventListener('submit', () => (sporco = false));
  addEventListener('beforeunload', (e) => {
    if (sporco) e.preventDefault();
  });
}
