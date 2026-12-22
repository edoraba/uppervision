/**
 * Gli elenchi di voci corte (src/components/pannello/Etichette.astro): una
 * casella per voce al posto della `textarea` con una voce per riga, che resta
 * nascosta e porta il valore al server. Invio apre la voce dopo, Backspace in
 * una vuota la toglie, incollare più righe le divide, Alt con le frecce sposta.
 */
import { trascina } from './trascina';

export function vestiEtichette(modulo: HTMLElement, cambiato: () => void) {
  for (const box of modulo.querySelectorAll<HTMLElement>('[data-etichette]')) {
    const valore = box.querySelector('textarea')!;
    const elenco = box.querySelector<HTMLUListElement>('[data-elenco]')!;
    const aggiungi = box.querySelector<HTMLButtonElement>('[data-aggiungi]')!;
    const modello = box.querySelector<HTMLTemplateElement>('[data-modello]')!;
    const massimo = Number(box.dataset.massimo) || 12;
    const caselle = () => [...elenco.querySelectorAll('input')];

    const scrivi = () => {
      valore.value = caselle().map((c) => c.value.trim()).filter(Boolean).join('\n');
      aggiungi.hidden = elenco.children.length >= massimo;
      cambiato();
    };
    const misura = (c: HTMLInputElement) => (c.size = Math.max(c.value.length, c.placeholder.length, 4));
    const nuova = (testo: string, dopo?: Element | null) => {
      const li = (modello.content.cloneNode(true) as DocumentFragment).firstElementChild as HTMLLIElement;
      const c = li.querySelector('input')!;
      c.value = testo.slice(0, c.maxLength);
      c.placeholder = box.dataset.esempio ?? '';
      misura(c);
      li.querySelector('[data-togli]')!.setAttribute('aria-label', testo ? `Togli ${testo}` : 'Togli');
      if (dopo) dopo.after(li);
      else elenco.append(li);
      return c;
    };

    for (const v of valore.value.split('\n').map((x) => x.trim()).filter(Boolean)) nuova(v);
    valore.hidden = true;
    elenco.hidden = false;
    aggiungi.hidden = elenco.children.length >= massimo;

    aggiungi.addEventListener('click', () => {
      const vuota = caselle().find((c) => !c.value.trim());
      (vuota ?? nuova('')).focus();
      aggiungi.hidden = elenco.children.length >= massimo;
    });
    const togli = (li: Element) => {
      const vicina = li.previousElementSibling ?? li.nextElementSibling;
      li.remove();
      scrivi();
      (vicina?.querySelector('input') ?? aggiungi).focus();
    };
    elenco.addEventListener('click', (e) => {
      const li = (e.target as Element).closest('[data-togli]')?.closest('li');
      if (li) togli(li);
    });
    elenco.addEventListener('input', (e) => {
      const c = e.target as HTMLInputElement;
      misura(c);
      c.closest('li')!.querySelector('[data-togli]')!.setAttribute('aria-label', `Togli ${c.value}`);
      scrivi();
    });
    elenco.addEventListener('paste', (e) => {
      const righe = (e.clipboardData?.getData('text') ?? '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
      if (righe.length < 2) return;
      e.preventDefault();
      const qui = e.target as HTMLInputElement;
      let ultima = qui;
      if (!qui.value.trim()) {
        qui.value = righe.shift()!.slice(0, qui.maxLength);
        misura(qui);
      }
      for (const r of righe) if (elenco.children.length < massimo) ultima = nuova(r, ultima.closest('li'));
      scrivi();
      ultima.focus();
    });
    elenco.addEventListener('keydown', (e) => {
      const c = e.target as HTMLElement;
      if (!(c instanceof HTMLInputElement)) return;
      const li = c.closest('li')!;
      if (e.key === 'Enter' && c.value.trim() && elenco.children.length < massimo) {
        nuova('', li).focus();
        aggiungi.hidden = elenco.children.length >= massimo;
      } else if (e.key === 'Backspace' && !c.value && elenco.children.length > 0) {
        e.preventDefault();
        togli(li);
      } else if (e.altKey && ['ArrowUp', 'ArrowLeft'].includes(e.key) && li.previousElementSibling) {
        e.preventDefault();
        li.previousElementSibling.before(li);
        c.focus();
        scrivi();
      } else if (e.altKey && ['ArrowDown', 'ArrowRight'].includes(e.key) && li.nextElementSibling) {
        e.preventDefault();
        li.nextElementSibling.after(li);
        c.focus();
        scrivi();
      }
    });
    // una casella lasciata vuota non resta in mezzo alle altre
    elenco.addEventListener('focusout', (e) => {
      const c = e.target as HTMLElement;
      if (!(c instanceof HTMLInputElement) || c.value.trim()) return;
      const li = c.closest('li')!;
      setTimeout(() => {
        if (li.isConnected && !li.contains(document.activeElement)) {
          li.remove();
          aggiungi.hidden = elenco.children.length >= massimo;
        }
      }, 150);
    });
    trascina(elenco, scrivi, !box.classList.contains('colonna'));
  }
}
