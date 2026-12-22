/**
 * I campi di ogni pagina della dashboard: i menu a tendina (./menu.ts) e i
 * campi per scegliere un file, che dicono che cosa si è scelto. Lo carica il
 * layout. Senza JavaScript restano quelli del browser.
 */
import { vestiTutti } from './menu';
import './validi';

vestiTutti();

for (const zona of document.querySelectorAll<HTMLElement>('[data-file]')) {
  const campo = zona.querySelector<HTMLInputElement>('input[type="file"]');
  const detto = zona.querySelector<HTMLElement>('[data-file-detto]');
  if (!campo || !detto) continue;
  const prima = detto.textContent ?? '';
  const mostra = () => {
    const f = [...(campo.files ?? [])];
    zona.classList.toggle('scelto', f.length > 0);
    detto.textContent = f.length === 0 ? prima : f.length === 1 ? f[0]!.name : `${String(f.length)} file: ${f.slice(0, 3).map((x) => x.name).join(', ')}${f.length > 3 ? '…' : ''}`;
  };
  campo.addEventListener('change', mostra);
  // il campo copre tutta la zona: un file lasciato cadere lo prende il browser da sé
  for (const t of ['dragenter', 'dragover']) campo.addEventListener(t, () => zona.classList.add('sopra'));
  for (const t of ['dragleave', 'drop']) campo.addEventListener(t, () => zona.classList.remove('sopra'));
}

// una password si può rileggere mentre la si scrive
const icona = (nome: string) => document.querySelector<HTMLTemplateElement>(`template[data-icona-menu="${nome}"]`)?.content.cloneNode(true) ?? '';
for (const campo of document.querySelectorAll<HTMLInputElement>('input[type="password"]')) {
  const zona = document.createElement('span');
  zona.className = 'con-occhio';
  campo.replaceWith(zona);
  const b = document.createElement('button');
  b.type = 'button';
  const segna = () => {
    const chiaro = campo.type === 'text';
    b.setAttribute('aria-label', chiaro ? 'Nascondi la password' : 'Mostra la password');
    b.replaceChildren(icona(chiaro ? 'occhio-chiuso' : 'occhio'));
  };
  b.addEventListener('click', () => {
    campo.type = campo.type === 'password' ? 'text' : 'password';
    segna();
  });
  // torna nascosta prima di partire: così il browser la riconosce e propone di salvarla
  campo.form?.addEventListener('submit', () => {
    campo.type = 'password';
    segna();
  });
  segna();
  zona.append(campo, b);
}

// valori proposti per un campo di testo: un clic lo riempie
for (const gruppo of document.querySelectorAll<HTMLElement>('[data-proposte]')) {
  const campo = document.getElementById(gruppo.dataset.proposte ?? '') as HTMLInputElement | null;
  gruppo.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b || !campo) return;
    campo.value = b.textContent?.trim() ?? '';
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    campo.focus();
  });
}
