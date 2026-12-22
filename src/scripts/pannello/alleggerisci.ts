/** Alleggerisce le foto caricate con le regole di prima, due per volta, e dice a che punto è. */
const riquadro = document.querySelector<HTMLElement>('[data-alleggerisci]');
const bottone = riquadro?.querySelector<HTMLButtonElement>('button');
const stato = riquadro?.querySelector<HTMLElement>('[data-stato]');

if (riquadro && bottone && stato) {
  const chiama = async (id: string) => {
    const corpo = new FormData();
    corpo.set('id', id);
    const r = await fetch('/admin/foto/alleggerisci.json', { method: 'POST', body: corpo });
    if (!r.ok) throw new Error();
  };
  bottone.addEventListener('click', async () => {
    const ids = (riquadro.dataset.alleggerisci ?? '').split(',').filter(Boolean);
    const quante = ids.length;
    let fatte = 0;
    let saltate = 0;
    bottone.disabled = true;
    const resta = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', resta);
    const dillo = () => (stato.textContent = `${String(fatte)} di ${String(quante)}. Non chiudere la pagina.`);
    dillo();
    const fila = async () => {
      for (let id = ids.shift(); id; id = ids.shift()) {
        await chiama(id).catch(() => saltate++);
        fatte++;
        dillo();
      }
    };
    await Promise.all([fila(), fila()]);
    await chiama('').catch(() => undefined);
    removeEventListener('beforeunload', resta);
    location.assign(`/admin/foto/?alleggerite=${String(quante - saltate)}&saltate=${String(saltate)}`);
  });
}
