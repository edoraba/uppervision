/**
 * Riordinare trascinando, dalla maniglia (`data-presa`). La riga diventa
 * trascinabile solo mentre si tiene la maniglia: se lo fosse sempre, nei suoi
 * campi non si potrebbe più selezionare il testo.
 *
 * `diSeguito`: le voci stanno su una riga che va a capo, non in colonna.
 */
export function trascina(lista: HTMLElement, spostata: () => void, diSeguito = false) {
  let presa: HTMLElement | null = null;
  let prima: Element | null = null;
  const lascia = () => {
    for (const li of lista.querySelectorAll<HTMLElement>(':scope > [draggable]')) li.removeAttribute('draggable');
  };
  lista.addEventListener('pointerdown', (e) => {
    const li = (e.target as Element).closest('[data-presa]')?.closest<HTMLElement>('li');
    if (li?.parentElement === lista) li.draggable = true;
  });
  addEventListener('pointerup', lascia);
  lista.addEventListener('dragstart', (e) => {
    presa = (e.target as Element).closest<HTMLElement>('li');
    if (!presa) return;
    prima = presa.nextElementSibling;
    presa.classList.add('presa');
    e.dataTransfer?.setData('text/plain', '');
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
  });
  lista.addEventListener('dragover', (e) => {
    if (!presa) return;
    e.preventDefault();
    const sotto = (e.target as Element).closest<HTMLElement>('li');
    if (!sotto || sotto === presa || sotto.parentElement !== lista) return;
    const r = sotto.getBoundingClientRect();
    const dopo = diSeguito ? e.clientX > r.left + r.width / 2 : e.clientY > r.top + r.height / 2;
    lista.insertBefore(presa, dopo ? sotto.nextSibling : sotto);
  });
  lista.addEventListener('drop', (e) => e.preventDefault());
  lista.addEventListener('dragend', () => {
    lascia();
    if (!presa) return;
    presa.classList.remove('presa');
    const mossa = presa.nextElementSibling !== prima;
    presa = null;
    if (mossa) spostata();
  });
}
