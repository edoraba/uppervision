/**
 * L'ordine di lavori e squadra trascinando righe o carte. Il nuovo ordine va nel campo
 * nascosto e compare il bottone per salvarlo: niente salva da solo, così un
 * trascinamento sbagliato non cambia il sito. Da tastiera (e senza
 * JavaScript) ci sono i bottoni su e giù di ogni riga.
 */
for (const modulo of document.querySelectorAll<HTMLFormElement>('form[data-ordina]')) {
  const lista = modulo.querySelector('ol');
  const campo = modulo.querySelector<HTMLInputElement>('[data-ordine]');
  const salva = modulo.querySelector<HTMLElement>('[data-salva-ordine]');
  if (!lista || !campo || !salva) continue;
  // carte affiancate invece di righe: conta la metà in larghezza
  const griglia = modulo.dataset.ordina === 'griglia';
  const iniziale = campo.value;
  let preso: HTMLLIElement | null = null;

  const aggiorna = () => {
    const righe = [...lista.querySelectorAll<HTMLLIElement>(':scope > li')];
    campo.value = righe.map((r) => r.dataset.id).join(',');
    righe.forEach((r, k) => {
      const n = r.querySelector('.n');
      if (n) n.textContent = String(k + 1).padStart(2, '0');
    });
    salva.hidden = campo.value === iniziale;
  };

  lista.addEventListener('dragstart', (e) => {
    preso = (e.target as HTMLElement).closest('li');
    if (!preso) return;
    preso.classList.add('preso');
    e.dataTransfer?.setData('text/plain', preso.dataset.id ?? '');
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
  });
  lista.addEventListener('dragover', (e) => {
    if (!preso) return;
    e.preventDefault();
    const sotto = (e.target as HTMLElement).closest('li');
    if (!sotto || sotto === preso) return;
    const r = sotto.getBoundingClientRect();
    const dopo = griglia ? e.clientX > r.left + r.width / 2 : e.clientY > r.top + r.height / 2;
    lista.insertBefore(preso, dopo ? sotto.nextSibling : sotto);
  });
  lista.addEventListener('dragend', () => {
    preso?.classList.remove('preso');
    preso = null;
    aggiorna();
  });
}
