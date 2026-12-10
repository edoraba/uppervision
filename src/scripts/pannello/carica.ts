/**
 * Il caricamento delle foto dura qualche secondo (il server prepara dieci
 * varianti per foto): il bottone lo dice e non si preme due volte. Senza
 * JavaScript il modulo funziona uguale.
 */
for (const modulo of document.querySelectorAll<HTMLFormElement>('form[data-carica]')) {
  modulo.addEventListener('submit', () => {
    const bottone = modulo.querySelector<HTMLButtonElement>('button[type="submit"]');
    const etichetta = modulo.querySelector<HTMLElement>('[data-etichetta]');
    const quante = modulo.querySelector<HTMLInputElement>('input[type="file"]')?.files?.length ?? 1;
    if (etichetta) etichetta.textContent = quante > 1 ? `Preparo ${String(quante)} foto…` : 'Preparo la foto…';
    // disabilitato dopo l'invio, non prima: un bottone spento non invia
    setTimeout(() => {
      if (bottone) bottone.disabled = true;
    }, 0);
  });
}
