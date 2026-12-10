/**
 * Il selettore delle foto della scheda di un lavoro: lo stesso per la
 * copertina (una), la galleria (molte, nell'ordine dei clic) e le foto nel
 * testo (fino a tre). Le foto della libreria arrivano dalla pagina in un
 * <script type="application/json" id="libreria">; quelle caricate qui
 * passano da /admin/foto/carica.json e si aggiungono subito.
 */
export interface FotoLibreria {
  id: string;
  mini: string;
  alt: string;
  nome: string;
  w: number;
  h: number;
}

const libreria: FotoLibreria[] = JSON.parse(document.getElementById('libreria')?.textContent ?? '[]');
const perId = new Map(libreria.map((f) => [f.id, f]));

export const fotoDi = (id: string): FotoLibreria | undefined => perId.get(id);

interface Richiesta {
  titolo: string;
  /** quante se ne possono scegliere */
  massimo: number;
  /** già scelte, nell'ordine */
  scelte: string[];
}

const dialogo = document.querySelector<HTMLDialogElement>('[data-selettore]');

/** Apre il selettore. Risolve con gli id scelti, o null se si annulla. */
export function scegliFoto(r: Richiesta): Promise<string[] | null> {
  const d = dialogo;
  if (!d) return Promise.resolve(null);
  const griglia = d.querySelector<HTMLUListElement>('[data-scegli-griglia]')!;
  const cerca = d.querySelector<HTMLInputElement>('[data-scegli-cerca]')!;
  const file = d.querySelector<HTMLInputElement>('[data-scegli-file]')!;
  const stato = d.querySelector<HTMLElement>('[data-scegli-stato]')!;
  const conta = d.querySelector<HTMLElement>('[data-scegli-conta]')!;
  const ok = d.querySelector<HTMLButtonElement>('[data-scegli-ok]')!;
  d.querySelector('[data-scegli-titolo]')!.textContent = r.titolo;
  let scelte = r.scelte.filter((id) => perId.has(id));
  stato.textContent = '';
  cerca.value = '';

  const aggiornaConta = () => {
    conta.textContent =
      r.massimo === 1 ? (scelte.length ? 'Una foto scelta.' : 'Scegli una foto.') : `${String(scelte.length)} di ${String(r.massimo)} al massimo. L’ordine è quello dei clic.`;
    ok.disabled = scelte.length === 0;
    for (const b of griglia.querySelectorAll<HTMLButtonElement>('button')) {
      const k = scelte.indexOf(b.dataset.id!);
      b.setAttribute('aria-pressed', String(k >= 0));
      b.dataset.ordine = r.massimo > 1 && k >= 0 ? String(k + 1) : '';
    }
  };

  const disegna = () => {
    const q = cerca.value.trim().toLowerCase();
    griglia.replaceChildren(
      ...libreria
        .filter((f) => !q || f.alt.toLowerCase().includes(q) || f.nome.toLowerCase().includes(q))
        .map((f) => {
          const li = document.createElement('li');
          const b = document.createElement('button');
          b.type = 'button';
          b.dataset.id = f.id;
          const img = document.createElement('img');
          img.src = f.mini;
          img.alt = '';
          img.loading = 'lazy';
          const s = document.createElement('span');
          s.textContent = f.alt || `Senza testo alternativo: ${f.nome}`;
          if (!f.alt) s.className = 'senza-alt';
          b.setAttribute('aria-label', f.alt || f.nome);
          b.append(img, s);
          li.append(b);
          return li;
        })
    );
    aggiornaConta();
  };

  const premi = (id: string) => {
    if (r.massimo === 1) scelte = [id];
    else if (scelte.includes(id)) scelte = scelte.filter((x) => x !== id);
    else if (scelte.length < r.massimo) scelte.push(id);
    else {
      stato.textContent = `Al massimo ${String(r.massimo)}: togline una prima.`;
      return;
    }
    stato.textContent = '';
    aggiornaConta();
  };

  const caricaFile = async () => {
    const lista = [...(file.files ?? [])];
    file.value = '';
    for (const [k, f] of lista.entries()) {
      stato.textContent = `Preparo ${f.name} (${String(k + 1)} di ${String(lista.length)})…`;
      const dati = new FormData();
      dati.append('foto', f);
      try {
        const res = await fetch('/admin/foto/carica.json', { method: 'POST', body: dati, headers: { accept: 'application/json' } });
        const j = (await res.json()) as { foto?: FotoLibreria; errore?: string };
        if (!res.ok || !j.foto) {
          stato.textContent = j.errore ?? 'Caricamento non riuscito.';
          return;
        }
        if (!perId.has(j.foto.id)) {
          libreria.unshift(j.foto);
          perId.set(j.foto.id, j.foto);
        }
        cerca.value = '';
        disegna();
        if (!scelte.includes(j.foto.id)) premi(j.foto.id);
      } catch {
        stato.textContent = 'Caricamento non riuscito: controlla la connessione.';
        return;
      }
    }
    stato.textContent = lista.length > 1 ? 'Foto caricate e scelte. Ricordati il testo alternativo.' : 'Foto caricata e scelta. Ricordati il testo alternativo.';
  };

  return new Promise((risolvi) => {
    const ac = new AbortController();
    const fine = (v: string[] | null) => {
      ac.abort();
      if (d.open) d.close();
      risolvi(v);
    };
    griglia.addEventListener(
      'click',
      (e) => {
        const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-id]');
        if (b) premi(b.dataset.id!);
      },
      { signal: ac.signal }
    );
    griglia.addEventListener(
      'dblclick',
      (e) => {
        if (r.massimo !== 1) return;
        const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-id]');
        if (b) fine([b.dataset.id!]);
      },
      { signal: ac.signal }
    );
    cerca.addEventListener('input', disegna, { signal: ac.signal });
    file.addEventListener('change', () => void caricaFile(), { signal: ac.signal });
    ok.addEventListener('click', () => fine(scelte), { signal: ac.signal });
    for (const c of d.querySelectorAll('[data-scegli-chiudi]')) c.addEventListener('click', () => fine(null), { signal: ac.signal });
    d.addEventListener('cancel', () => fine(null), { signal: ac.signal });
    disegna();
    d.showModal();
    cerca.focus();
  });
}
