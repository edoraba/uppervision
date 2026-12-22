/**
 * Il punto di fuoco: un clic sulla foto, o il segno trascinato. I due cursori
 * restano la verità (e il modo di farlo da tastiera o senza JavaScript): il
 * segno li muove, e ogni cambio aggiorna le prove di taglio e, attraverso il
 * modulo, l'anteprima dal vivo.
 */
const area = document.querySelector<HTMLElement>('[data-fuoco]');
const punto = area?.querySelector<HTMLElement>('[data-punto]');
const centro = document.querySelector<HTMLButtonElement>('[data-fuoco-centro]');
const x = document.querySelector<HTMLInputElement>('#fuocoX');
const y = document.querySelector<HTMLInputElement>('#fuocoY');

if (area && punto && x && y) {
  const mostra = () => {
    punto.style.left = `${x.value}%`;
    punto.style.top = `${y.value}%`;
    for (const img of document.querySelectorAll<HTMLImageElement>('[data-prova]')) img.style.objectPosition = `${x.value}% ${y.value}%`;
    for (const c of [x, y]) {
      const uscita = document.querySelector(`[data-valore="${c.id}"]`);
      if (uscita) uscita.textContent = c.value;
    }
    if (centro) centro.hidden = x.value === '50' && y.value === '50';
  };
  const porta = (px: number, py: number) => {
    const dentro = (n: number) => String(Math.round(Math.min(100, Math.max(0, n))));
    const [nx, ny] = [dentro(px), dentro(py)];
    if (nx === x.value && ny === y.value) return;
    x.value = nx;
    y.value = ny;
    // un input vero: lo sentono salvataggio, controlli e anteprima
    x.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const da = (e: PointerEvent) => {
    const r = area.getBoundingClientRect();
    porta(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
  };
  // con il dito si sceglie con un tocco: trascinare deve scorrere la pagina
  area.addEventListener('click', (e) => da(e as PointerEvent));
  area.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.pointerType === 'touch') return;
    e.preventDefault();
    area.setPointerCapture(e.pointerId);
    area.classList.add('tiene');
    area.addEventListener('pointermove', da);
    area.addEventListener(
      'lostpointercapture',
      () => {
        area.classList.remove('tiene');
        area.removeEventListener('pointermove', da);
      },
      { once: true }
    );
  });
  centro?.addEventListener('click', () => {
    porta(50, 50);
    x.focus();
  });
  for (const c of [x, y]) c.addEventListener('input', mostra);
  mostra();
}
