/**
 * Spia del giroscopio, solo con ?debug nell'indirizzo: mostra i valori grezzi
 * del telefono (alpha, beta, gamma), la direzione calcolata e i salti. Serve
 * a capire se uno scatto viene dal telefono o dal codice.
 * Un "salto" è una lettura che si sposta di più di 8° da quella prima: a 60
 * letture al secondo un salto così non è un movimento della mano.
 */
export function spia() {
  if (!new URLSearchParams(location.search).has('debug')) return null;
  const box = document.createElement('pre');
  box.style.cssText = 'position:fixed;left:8px;top:84px;z-index:2000;margin:0;padding:8px 10px;background:rgb(0 0 0 / 0.72);color:#fff;font:11px/1.45 ui-monospace,monospace;pointer-events:none;white-space:pre';
  document.body.append(box);
  const g = (r) => (r == null ? '  --' : ((r * 180) / Math.PI).toFixed(1).padStart(6));
  const n = (x) => (x == null ? '  --' : x.toFixed(1).padStart(6));
  let salti = 0;
  let letture = 0;
  const ultimi = [];
  let t0 = performance.now();
  let hz = 0;
  return (d) => {
    letture++;
    const ora = performance.now();
    if (ora - t0 > 1000) { hz = letture; letture = 0; t0 = ora; }
    if (Math.abs(d.passo) > (8 * Math.PI) / 180) {
      salti++;
      ultimi.unshift(`salto ${g(d.passo).trim()}°  a=${n(d.alpha).trim()} b=${n(d.beta).trim()} g=${n(d.gamma).trim()}`);
      ultimi.length = Math.min(ultimi.length, 4);
    }
    box.textContent = [
      `alpha ${n(d.alpha)}   beta ${n(d.beta)}   gamma ${n(d.gamma)}`,
      `rotta ${g(d.yaw)}   inclinazione ${g(d.pitch)}   passo ${g(d.passo)}`,
      `letture al secondo ${hz}   salti ${salti}`,
      ...ultimi,
    ].join('\n');
  };
}
