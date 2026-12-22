/** Le due regole della nuova password si spuntano mentre la si scrive. Le controlla comunque il server. */
const modulo = document.querySelector<HTMLFormElement>('form[data-password]');
if (modulo) {
  const campo = (n: string) => modulo.querySelector<HTMLInputElement>(`[name="${n}"]`)!;
  const [nuova, ripeti] = [campo('nuova'), campo('ripeti')];
  const regola = (n: string, vale: boolean) => modulo.querySelector(`[data-regola="${n}"]`)?.classList.toggle('vale', vale);
  modulo.addEventListener('input', () => {
    const uguali = nuova.value === ripeti.value;
    regola('lunga', nuova.value.length >= 12);
    regola('uguali', nuova.value.length > 0 && uguali);
    ripeti.setCustomValidity(uguali ? '' : 'Le due password nuove non sono uguali.');
  });
}

export {};
