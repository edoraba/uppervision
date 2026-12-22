/**
 * Caricare foto dalla pagina Foto: appena scelte, o lasciate cadere in un punto
 * qualunque della pagina, partono da sole, due per volta (il server le
 * alleggerisce, qualche secondo l'una). Quando sono tutte arrivate si riapre
 * la pagina con le foto nuove in cima, da raccontare. Se una non va lo dice
 * accanto al suo nome, e le altre passano lo stesso.
 *
 * Senza JavaScript il modulo si invia con il suo bottone.
 */
const modulo = document.querySelector<HTMLFormElement>('form[data-carica]');
const campo = modulo?.querySelector<HTMLInputElement>('input[type="file"]');
const elenco = document.querySelector<HTMLUListElement>('[data-in-arrivo]');
const fine = document.querySelector<HTMLElement>('[data-arrivate]');

if (modulo && campo && elenco && fine) avvia(modulo, campo, elenco, fine);

function avvia(modulo: HTMLFormElement, campo: HTMLInputElement, elenco: HTMLUListElement, fine: HTMLElement) {
  const MASSIMO = 20 * 1024 * 1024;
  const peso = (b: number) => (b < 1024 * 1024 ? `${String(Math.max(1, Math.round(b / 1024)))} KB` : `${(b / 1024 / 1024).toLocaleString('it', { maximumFractionDigits: 1 })} MB`);
  const coda: { file: File; stato: HTMLElement; riga: HTMLElement }[] = [];
  const nuove = new Set<string>();
  let gia = 0;
  let errori = 0;
  let attive = 0;
  const resta = (e: BeforeUnloadEvent) => e.preventDefault();

  const riga = (nome: string, detto: string) => {
    const li = document.createElement('li');
    const n = document.createElement('span');
    const s = document.createElement('span');
    n.textContent = nome;
    s.textContent = detto;
    s.className = 'nota';
    li.append(n, s);
    elenco.append(li);
    return { riga: li, stato: s };
  };
  const sbaglia = (r: { riga: HTMLElement; stato: HTMLElement }, detto: string) => {
    r.riga.classList.add('no');
    r.stato.textContent = detto;
    errori++;
  };

  const fila = async () => {
    attive++;
    for (let c = coda.shift(); c; c = coda.shift()) {
      c.stato.textContent = 'La alleggerisco…';
      c.riga.classList.add('va');
      const corpo = new FormData();
      corpo.set('foto', c.file);
      try {
        const r = await fetch('/admin/foto/carica.json', { method: 'POST', body: corpo });
        const e = (await r.json()) as { errore?: string; riusata?: boolean; byte?: number; foto?: { id: string } };
        if (!e.foto) throw new Error(e.errore?.replace(`${c.file.name}: `, ''));
        nuove.add(e.foto.id);
        if (e.riusata) gia++;
        c.riga.classList.add('si');
        const ora = e.byte ?? 0;
        c.stato.textContent = e.riusata ? 'C’era già' : ora < c.file.size ? `Da ${peso(c.file.size)} a ${peso(ora)}` : `Pronta, ${peso(ora)}`;
      } catch (e) {
        sbaglia(c, (e instanceof Error && !(e instanceof TypeError || e instanceof SyntaxError) && e.message) || 'Non è arrivata: controlla la connessione e riprova.');
      }
      c.riga.classList.remove('va');
    }
    attive--;
    if (attive === 0) arrivate();
  };

  const arrivate = () => {
    removeEventListener('beforeunload', resta);
    const href = `/admin/foto/?nuove=${[...nuove].join(',')}&gia=${String(gia)}`;
    if (errori === 0 && nuove.size) {
      location.assign(href);
      return;
    }
    // qualcosa non è andato: resta scritto finché non si va avanti
    fine.hidden = false;
    const avanti = fine.querySelector('a')!;
    avanti.hidden = nuove.size === 0;
    avanti.href = href;
    avanti.focus();
  };

  const metti = (file: File[]) => {
    if (!file.length) return;
    elenco.hidden = false;
    if (attive === 0) {
      errori = 0;
      elenco.querySelectorAll('.no').forEach((e) => e.remove());
    }
    fine.hidden = true;
    for (const f of file) {
      const r = riga(f.name, 'In attesa');
      if (!/^image\/(jpeg|png|webp|avif)$/.test(f.type)) sbaglia(r, 'Non è una foto JPEG, PNG, WebP o AVIF.');
      else if (f.size > MASSIMO) sbaglia(r, `Pesa ${peso(f.size)}: il massimo è 20 MB.`);
      else coda.push({ file: f, ...r });
    }
    if (coda.length) addEventListener('beforeunload', resta);
    else if (attive === 0) arrivate();
    while (attive < 2 && coda.length > 0) void fila();
  };

  campo.addEventListener('change', () => {
    const scelti = [...(campo.files ?? [])];
    if (!scelti.length) return;
    // il campo torna vuoto, e la sua scritta quella di prima (./campi.ts)
    campo.value = '';
    campo.dispatchEvent(new Event('change'));
    metti(scelti);
  });
  modulo.addEventListener('submit', (e) => e.preventDefault());

  // ── trascinate da una cartella, in tutta la pagina ──
  const conFile = (e: DragEvent) => e.dataTransfer?.types.includes('Files') ?? false;
  let dentro = 0;
  const sopra = (si: boolean) => document.body.classList.toggle('lascia-qui', si);
  document.addEventListener('dragenter', (e) => {
    if (!conFile(e)) return;
    dentro++;
    sopra(true);
  });
  document.addEventListener('dragleave', (e) => {
    if (conFile(e) && --dentro <= 0) sopra(false);
  });
  document.addEventListener('dragover', (e) => {
    if (conFile(e)) e.preventDefault();
  });
  document.addEventListener('drop', (e) => {
    if (!conFile(e)) return;
    e.preventDefault();
    dentro = 0;
    sopra(false);
    metti([...(e.dataTransfer?.files ?? [])]);
  });
}
