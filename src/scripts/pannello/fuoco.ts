/**
 * Il punto di fuoco con un clic sulla foto. I due cursori restano la verità
 * (e il modo di farlo senza mouse o senza JavaScript): il clic li muove, e
 * ogni cambio aggiorna il segno e le prove di taglio.
 */
const area = document.querySelector<HTMLElement>('[data-fuoco]');
const punto = document.querySelector<HTMLElement>('[data-punto]');
const x = document.querySelector<HTMLInputElement>('#fuocoX');
const y = document.querySelector<HTMLInputElement>('#fuocoY');

function mostra() {
  if (!x || !y) return;
  if (punto) {
    punto.style.left = `${x.value}%`;
    punto.style.top = `${y.value}%`;
  }
  for (const img of document.querySelectorAll<HTMLImageElement>('[data-prova]')) {
    img.style.objectPosition = `${x.value}% ${y.value}%`;
  }
  for (const [nome, campo] of [['fuocoX', x], ['fuocoY', y]] as const) {
    const uscita = document.querySelector(`[data-valore="${nome}"]`);
    if (uscita) uscita.textContent = campo.value;
  }
}

area?.addEventListener('click', (e) => {
  if (!x || !y) return;
  const r = area.getBoundingClientRect();
  x.value = String(Math.round(((e.clientX - r.left) / r.width) * 100));
  y.value = String(Math.round(((e.clientY - r.top) / r.height) * 100));
  mostra();
});
x?.addEventListener('input', mostra);
y?.addEventListener('input', mostra);
