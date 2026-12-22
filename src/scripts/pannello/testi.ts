/**
 * Le schede di testi e squadra: foto scelte dalla libreria
 * (src/components/pannello/SceltaFoto.astro), righe che si ripetono
 * (src/components/pannello/Righe.astro) e un avviso se si lascia la pagina con
 * modifiche non salvate.
 */
import { vestiTutti } from './menu';
import { fotoDi, scegliFoto } from './selettore';

const modulo = document.querySelector<HTMLFormElement>('form[data-modulo-testi]');

if (modulo) {
  let sporco = false;
  const cambiato = () => {
    sporco = true;
    // per l'anteprima dal vivo e i controlli (src/scripts/pannello/banco.ts)
    modulo.dispatchEvent(new Event('cambiato'));
  };
  modulo.addEventListener('input', cambiato);
  modulo.addEventListener('change', cambiato);
  modulo.addEventListener('submit', () => {
    sporco = false;
  });
  window.addEventListener('beforeunload', (e) => {
    if (sporco) e.preventDefault();
  });

  // ── una foto dalla libreria ──
  for (const scelta of modulo.querySelectorAll<HTMLElement>('[data-foto-scelta]')) {
    const valore = scelta.querySelector<HTMLInputElement>('[data-valore]')!;
    const vista = scelta.querySelector<HTMLElement>('[data-vista]')!;
    const vuota = scelta.querySelector<HTMLElement>('[data-vuota]');
    const scegli = scelta.querySelector<HTMLButtonElement>('[data-scegli]')!;
    const togli = scelta.querySelector<HTMLButtonElement>('[data-togli-foto]');
    const disegna = () => {
      const f = valore.value ? fotoDi(valore.value) : undefined;
      vista.replaceChildren();
      const { predefinita, predefinitaAlt = '' } = scelta.dataset;
      const mostra = f ? { src: f.mini, alt: f.alt } : predefinita ? { src: predefinita, alt: predefinitaAlt } : null;
      if (mostra) {
        const img = document.createElement('img');
        img.src = mostra.src;
        img.alt = mostra.alt;
        vista.append(img);
      }
      if (vuota) vuota.hidden = Boolean(f);
      if (togli) togli.hidden = !f;
      const etichetta = scegli.querySelector('span');
      if (etichetta) etichetta.textContent = mostra ? 'Cambia la foto' : 'Scegli la foto';
    };
    scegli.addEventListener('click', async () => {
      const s = await scegliFoto({ titolo: scelta.dataset.titolo ?? 'Foto', massimo: 1, scelte: valore.value ? [valore.value] : [] });
      if (s?.[0] && s[0] !== valore.value) {
        valore.value = s[0];
        disegna();
        cambiato();
      }
      scegli.focus();
    });
    togli?.addEventListener('click', () => {
      valore.value = '';
      disegna();
      cambiato();
      scegli.focus();
    });
  }

  // ── righe che si ripetono ──
  for (const righe of modulo.querySelectorAll<HTMLElement>('[data-righe]')) {
    const elenco = righe.querySelector<HTMLOListElement>('[data-righe-elenco]')!;
    const modello = righe.querySelector<HTMLTemplateElement>('template[data-modello]')!;
    const aggiungi = righe.querySelector<HTMLButtonElement>('[data-aggiungi-riga]')!;
    const massimo = Number(righe.dataset.massimo) || 10;
    const tutte = () => [...elenco.querySelectorAll<HTMLLIElement>(':scope > [data-riga-ripetuta]')];
    const aggiorna = () => {
      const r = tutte();
      aggiungi.hidden = r.length >= massimo;
      r.forEach((li, k) => {
        li.querySelector<HTMLButtonElement>('[data-sposta="su"]')!.disabled = k === 0;
        li.querySelector<HTMLButtonElement>('[data-sposta="giu"]')!.disabled = k === r.length - 1;
      });
    };
    aggiungi.addEventListener('click', () => {
      const nuova = (modello.content.cloneNode(true) as DocumentFragment).firstElementChild as HTMLLIElement;
      elenco.append(nuova);
      vestiTutti(nuova);
      aggiorna();
      cambiato();
      nuova.querySelector<HTMLElement>('input, textarea, .menu-bottone, select')?.focus();
    });
    elenco.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      const li = b?.closest<HTMLLIElement>('[data-riga-ripetuta]');
      if (!b || !li) return;
      if (b.hasAttribute('data-togli-riga')) {
        const vicina = li.nextElementSibling ?? li.previousElementSibling;
        li.remove();
        // con l'ultima riga tolta resta il bottone per aggiungerne una
        (vicina?.querySelector<HTMLElement>('[data-togli-riga]') ?? aggiungi).focus();
      } else if (b.dataset.sposta === 'su' && li.previousElementSibling) {
        elenco.insertBefore(li, li.previousElementSibling);
        b.focus();
      } else if (b.dataset.sposta === 'giu' && li.nextElementSibling) {
        elenco.insertBefore(li.nextElementSibling, li);
        b.focus();
      } else return;
      aggiorna();
      cambiato();
    });
    aggiorna();
  }
}
