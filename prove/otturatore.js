// Otturatore tra le pagine: righe di blocchi che si chiudono e si riaprono in
// versi alterni, come le lamelle di una macchina fotografica. Idea dal
// passaggio di pagina a griglia di Codegrid, riscritto senza Next.js.
const { gsap } = window;
const RIGHE = 4;
const COLONNE = 16;
const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Crea l'otturatore. `chiuso`: parte già chiuso (si arriva da un'altra pagina). */
export function creaOtturatore({ chiuso = false } = {}) {
  const box = document.createElement('div');
  box.className = 'otturatore';
  box.setAttribute('aria-hidden', 'true');
  document.body.append(box);
  let blocchi = [];

  const costruisci = (valore) => {
    box.textContent = '';
    blocchi = [];
    const w = innerWidth / COLONNE;
    const h = innerHeight / RIGHE;
    for (let r = 0; r < RIGHE; r++) {
      for (let c = 0; c < COLONNE; c++) {
        const b = document.createElement('i');
        // i blocchi si sovrappongono di qualche pixel: chiusi non lasciano fughe a nessuno zoom
        const x = Math.floor(c * w) - 1;
        const y = Math.floor(r * h) - 1;
        b.style.cssText = `left:${x}px;top:${y}px;width:${Math.ceil((c + 1) * w) - x + 2}px;height:${Math.ceil((r + 1) * h) - y + 2}px;transform-origin:${r % 2 === 0 ? 'left' : 'right'} center`;
        box.append(b);
        blocchi.push(b);
      }
    }
    gsap.set(blocchi, { scaleX: valore });
  };
  costruisci(chiuso ? 1 : 0);
  addEventListener('resize', () => costruisci(gsap.getProperty(blocchi[0], 'scaleX')));

  const riga = (r) => blocchi.slice(r * COLONNE, (r + 1) * COLONNE);
  const muovi = (valore) =>
    new Promise((fatto) => {
      if (ridotto) {
        gsap.set(blocchi, { scaleX: valore });
        return fatto();
      }
      const tl = gsap.timeline({ onComplete: fatto });
      for (let r = 0; r < RIGHE; r++) {
        tl.to(riga(r), { scaleX: valore, duration: 0.6, ease: 'power3.inOut', stagger: { each: 0.025, from: r % 2 === 0 ? 'start' : 'end' } }, 0);
      }
    });

  return { chiudi: () => muovi(1), apri: () => muovi(0) };
}

/** I link con `data-otturatore` chiudono l'otturatore prima di cambiare pagina. */
export function collegaUscite(otturatore, primaDiUscire = () => {}) {
  document.addEventListener('click', async (e) => {
    const a = e.target.closest('a[data-otturatore]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    primaDiUscire();
    await otturatore.chiudi();
    location.href = a.href;
  });
  // tornando indietro col browser la pagina può riaprirsi dalla cache con l'otturatore chiuso
  addEventListener('pageshow', (e) => { if (e.persisted) otturatore.apri(); });
}
