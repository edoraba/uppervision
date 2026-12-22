/**
 * La scheda di un lavoro: struttura ed editor della pagina, copertina scelta
 * dalla libreria, e un avviso se si lascia la pagina con modifiche non salvate.
 */
import { creaEditor } from './editor';
import { fotoDi, scegliFoto } from './selettore';

const modulo = document.querySelector<HTMLFormElement>('form[data-modulo-lavoro]');

if (modulo) {
  let sporco = false;
  const cambiato = () => {
    sporco = true;
    // per l'anteprima dal vivo e i controlli (src/scripts/pannello/banco.ts)
    modulo.dispatchEvent(new Event('cambiato'));
  };
  modulo.addEventListener('input', cambiato);
  modulo.addEventListener('submit', () => {
    sporco = false;
  });
  window.addEventListener('beforeunload', (e) => {
    if (sporco) e.preventDefault();
  });

  const radiceEditor = modulo.querySelector<HTMLElement>('[data-editor]');
  if (radiceEditor) creaEditor(radiceEditor, cambiato, modulo.querySelector<HTMLElement>('[data-struttura]'));

  // copertina: una foto
  const valoreCopertina = modulo.querySelector<HTMLInputElement>('[data-valore="copertina"]')!;
  const vistaCopertina = modulo.querySelector<HTMLElement>('[data-scelte="copertina"]')!;
  const bottoneCopertina = modulo.querySelector<HTMLButtonElement>('[data-scegli-per="copertina"]')!;
  const disegnaCopertina = () => {
    const f = valoreCopertina.value ? fotoDi(valoreCopertina.value) : undefined;
    vistaCopertina.replaceChildren();
    if (f) {
      const img = document.createElement('img');
      img.src = f.mini;
      img.alt = f.alt;
      vistaCopertina.append(img);
    }
    const etichetta = bottoneCopertina.lastChild;
    if (etichetta?.nodeType === Node.TEXT_NODE) etichetta.textContent = f ? ' Cambia la copertina' : ' Scegli la copertina';
  };
  bottoneCopertina.addEventListener('click', async () => {
    const s = await scegliFoto({ titolo: 'Copertina', massimo: 1, scelte: valoreCopertina.value ? [valoreCopertina.value] : [] });
    if (s?.[0] && s[0] !== valoreCopertina.value) {
      valoreCopertina.value = s[0];
      disegnaCopertina();
      cambiato();
    }
    bottoneCopertina.focus();
  });
}
