/**
 * Le schede di testi e squadra: foto scelte dalla libreria
 * (src/components/pannello/SceltaFoto.astro), righe che si ripetono
 * (src/components/pannello/Righe.astro), elenchi di voci corte
 * (./etichette.ts), aiuti a chi scrive (./scrittura.ts) e un avviso se si
 * lascia la pagina con modifiche non salvate.
 */
import { vestiEtichette } from './etichette';
import { vestiTutti } from './menu';
import { vestiCapitoli, vestiGoogle, vestiMisure } from './scrittura';
import { fotoDi, scegliFoto } from './selettore';
import { trascina } from './trascina';

const modulo = document.querySelector<HTMLFormElement>('form[data-modulo-testi]');

if (modulo) {
  let sporco = false;
  const cambiato = () => {
    sporco = true;
    // per l'anteprima dal vivo e i controlli (src/scripts/pannello/banco.ts)
    modulo.dispatchEvent(new Event('cambiato'));
  };
  // la pagina scelta per l'anteprima di una foto non è una modifica
  for (const t of ['input', 'change']) modulo.addEventListener(t, (e) => (e.target as HTMLElement).matches('[data-solo-anteprima]') || cambiato());
  modulo.addEventListener('submit', () => {
    sporco = false;
  });
  window.addEventListener('beforeunload', (e) => {
    if (sporco) e.preventDefault();
  });
  // Invio in un campo di una riga salverebbe senza volerlo: si salva dai bottoni
  modulo.addEventListener('keydown', (e) => {
    const chi = e.target as HTMLElement;
    if (e.key === 'Enter' && (chi.matches('[data-una-riga]') || (chi instanceof HTMLInputElement && chi.type !== 'checkbox'))) e.preventDefault();
  });
  // un titolo incollato da un documento può portarsi dietro gli a capo
  modulo.addEventListener('input', (e) => {
    const chi = e.target as HTMLTextAreaElement;
    if (chi.matches('[data-una-riga]') && chi.value.includes('\n')) chi.value = chi.value.replace(/\s*\n\s*/g, ' ');
  });

  vestiEtichette(modulo, cambiato);
  vestiMisure(modulo);
  vestiGoogle(modulo);
  vestiCapitoli(modulo);

  // ── una foto dalla libreria ──
  for (const scelta of modulo.querySelectorAll<HTMLElement>('[data-foto-scelta]')) {
    const valore = scelta.querySelector<HTMLInputElement>('[data-valore]')!;
    const vista = scelta.querySelector<HTMLElement>('[data-vista]')!;
    const vuota = scelta.querySelector<HTMLElement>('[data-vuota]');
    const scegli = scelta.querySelector<HTMLButtonElement>('[data-scegli]')!;
    const togli = scelta.querySelector<HTMLButtonElement>('[data-togli-foto]');
    const scheda = scelta.querySelector<HTMLAnchorElement>('[data-scheda-foto]');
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
      if (scheda) {
        scheda.hidden = !f;
        if (f) scheda.href = `/admin/foto/${f.id}/`;
      }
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
    const tolta = righe.querySelector<HTMLElement>('[data-tolta]')!;
    const massimo = Number(righe.dataset.massimo) || 10;
    let ultima: { li: HTMLLIElement; dopo: Element | null } | null = null;
    const tutte = () => [...elenco.querySelectorAll<HTMLLIElement>(':scope > [data-riga-ripetuta]')];
    const aggiorna = () => {
      const r = tutte();
      aggiungi.hidden = r.length >= massimo;
      tolta.querySelector<HTMLButtonElement>('[data-rimetti]')!.disabled = r.length >= massimo;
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
        ultima = { li, dopo: li.nextElementSibling };
        li.remove();
        tolta.querySelector('span')!.textContent = `Hai tolto una ${righe.dataset.riga ?? 'riga'}.`;
        tolta.hidden = false;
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
    tolta.querySelector('[data-rimetti]')!.addEventListener('click', () => {
      if (!ultima) return;
      elenco.insertBefore(ultima.li, ultima.dopo?.isConnected ? ultima.dopo : null);
      tolta.hidden = true;
      ultima.li.querySelector<HTMLElement>('[data-togli-riga]')?.focus();
      ultima = null;
      aggiorna();
      cambiato();
    });
    trascina(elenco, () => {
      aggiorna();
      cambiato();
    });
    aggiorna();
  }
}
