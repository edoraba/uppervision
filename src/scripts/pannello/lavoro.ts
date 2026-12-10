/**
 * La scheda di un lavoro: editor del testo, copertina e galleria scelte dalla
 * libreria, e un avviso se si lascia la pagina con modifiche non salvate.
 */
import { creaEditor } from './editor';
import { fotoDi, scegliFoto } from './selettore';

const modulo = document.querySelector<HTMLFormElement>('form[data-modulo-lavoro]');

if (modulo) {
  let sporco = false;
  const cambiato = () => {
    sporco = true;
    // per l'anteprima dal vivo (src/scripts/pannello/vivo.ts)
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
  if (radiceEditor) creaEditor(radiceEditor, cambiato);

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

  // galleria: molte foto, in ordine, si riordinano trascinando
  const valoreGalleria = modulo.querySelector<HTMLInputElement>('[data-valore="galleria"]')!;
  const vistaGalleria = modulo.querySelector<HTMLOListElement>('[data-scelte="galleria"]')!;
  const bottoneGalleria = modulo.querySelector<HTMLButtonElement>('[data-scegli-per="galleria"]')!;
  const ids = () => valoreGalleria.value.split(',').filter(Boolean);
  const disegnaGalleria = () => {
    vistaGalleria.replaceChildren(
      ...ids().map((id, k) => {
        const f = fotoDi(id);
        const li = document.createElement('li');
        li.dataset.id = id;
        li.draggable = true;
        const img = document.createElement('img');
        img.src = f?.mini ?? '';
        img.alt = f?.alt ?? '';
        const via = document.createElement('button');
        via.type = 'button';
        via.className = 'togli';
        via.setAttribute('aria-label', `Togli dalla galleria la foto ${String(k + 1)}`);
        // l'icona Lucide arriva dalla pagina in un <template>, come tutte le altre
        const icona = document.querySelector<HTMLTemplateElement>('template[data-icona-togli]')?.content.cloneNode(true);
        if (icona) via.append(icona);
        via.addEventListener('click', () => {
          valoreGalleria.value = ids().filter((x) => x !== id).join(',');
          disegnaGalleria();
          cambiato();
        });
        li.append(img, via);
        return li;
      })
    );
  };
  bottoneGalleria.addEventListener('click', async () => {
    const s = await scegliFoto({ titolo: 'Galleria', massimo: 24, scelte: ids() });
    if (s) {
      valoreGalleria.value = s.join(',');
      disegnaGalleria();
      cambiato();
    }
    bottoneGalleria.focus();
  });
  let preso: HTMLLIElement | null = null;
  vistaGalleria.addEventListener('dragstart', (e) => {
    preso = (e.target as HTMLElement).closest('li');
    preso?.classList.add('preso');
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
  });
  vistaGalleria.addEventListener('dragover', (e) => {
    if (!preso) return;
    e.preventDefault();
    const sotto = (e.target as HTMLElement).closest('li');
    if (!sotto || sotto === preso) return;
    const r = sotto.getBoundingClientRect();
    vistaGalleria.insertBefore(preso, e.clientX > r.left + r.width / 2 ? sotto.nextSibling : sotto);
  });
  vistaGalleria.addEventListener('dragend', () => {
    preso?.classList.remove('preso');
    preso = null;
    const nuovo = [...vistaGalleria.children].map((li) => (li as HTMLElement).dataset.id).join(',');
    if (nuovo !== valoreGalleria.value) {
      valoreGalleria.value = nuovo;
      disegnaGalleria();
      cambiato();
    }
  });
  disegnaGalleria();
}
