// Lab: aiuti condivisi dalle tre prove. Codice usa e getta, non entra nel sito.
// Le foto sono quelle del sito attuale, collegate dal CDN di Wix (CORS aperto),
// quindi si possono anche elaborare in canvas.

export const FOTO = {
  barcaNotte: 'adfa9a_1897cdb87e1042f391a9fcec8d274e28~mv2_d_2902_2108_s_2.jpg',
  reggia: 'adfa9a_b6eab92fa32c4f9ca6eda45573ad7c91~mv2_d_2500_1429_s_2.jpg',
  fiumeOrto: 'adfa9a_bc0f3fd6bbd74444879b819a0099c859~mv2_d_2500_1215_s_2.jpg',
  landArt: 'adfa9a_69d31fafa5904d8db3f510857bca962e~mv2_d_2500_1710_s_2.jpg',
  restituzione: 'adfa9a_f9128d7bb0ce497486e4b7aa799d5230~mv2_d_2500_1488_s_2.jpg',
  cascina: 'adfa9a_aaa7acec3d1a4efcb36f392db651c25b~mv2_d_2500_1658_s_2.jpg',
  gis: 'adfa9a_3ce917fce3e949a3b9b746fe8760af4e~mv2_d_2500_1411_s_2.jpg',
  yachtZenit: 'adfa9a_2c205840c72f408c9c5b9362cba1022d~mv2_d_3283_1847_s_2.jpg',
  vela: 'adfa9a_aa1f71754ab645ef8a8f0bad79485cd2~mv2_d_2279_1273_s_2.jpg',
  yacht: 'adfa9a_b948c7faa7ec4869a99eff71123658c7~mv2_d_3283_1847_s_2.jpg',
  villa: 'adfa9a_3a88c8fcd0d54663bd77bb3a3f8e9fcf~mv2_d_2800_1867_s_2.jpg',
  capannoni: 'adfa9a_f3b900e749de417c94989da0e7cac0b3~mv2.jpg',
  neve: 'adfa9a_ffbc0e6e00fc41df8d1010f0b71e694c~mv2.jpg',
  cava: 'adfa9a_2b75b3ba7d08421a92054d8a72b3dc22~mv2_d_2500_1405_s_2.jpg',
  laguna: 'adfa9a_1fd5cf47356c40f5afe71b362ad3c955~mv2_d_2292_1284_s_2.jpg',
};

/** URL Wix ridimensionato: lato lungo massimo `w`. */
export function wix(file, w = 2000) {
  return `https://static.wixstatic.com/media/${file}/v1/fit/w_${w},h_${w},q_85/${file}`;
}

export const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Carica un'immagine con CORS, pronta per il canvas. */
export function carica(file, w = 1600) {
  return new Promise((ok, ko) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => ok(img);
    img.onerror = ko;
    img.src = wix(file, w);
  });
}

/** Avanzamento 0..1 di una sezione alta con palco sticky. */
export function avanzamento(sezione) {
  const r = sezione.getBoundingClientRect();
  const corsa = r.height - innerHeight;
  return corsa <= 0 ? 0 : Math.min(1, Math.max(0, -r.top / corsa));
}

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const tratto = (t, a, b) => clamp((t - a) / (b - a));
export const morbido = (t) => t * t * (3 - 2 * t);

/** Un solo ciclo per pagina: le prove registrano qui le loro funzioni. */
const lavori = new Set();
export function ogniFotogramma(fn) {
  lavori.add(fn);
}
(function ciclo(t) {
  lavori.forEach((fn) => fn(t));
  requestAnimationFrame(ciclo);
})(0);

/** Luminanza di un'immagine ridotta a `larghezza` px, con sfocatura leggera. */
export function luminanza(img, larghezza, sfocatura = 1.5) {
  const h = Math.round((larghezza * img.naturalHeight) / img.naturalWidth);
  const c = document.createElement('canvas');
  c.width = larghezza;
  c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.filter = `blur(${sfocatura}px)`;
  x.drawImage(img, 0, 0, larghezza, h);
  const d = x.getImageData(0, 0, larghezza, h).data;
  const l = new Float32Array(larghezza * h);
  for (let i = 0; i < l.length; i++) l[i] = (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255;
  return { l, w: larghezza, h, rgb: d };
}

/** Disegno al tratto (Sobel) dell'immagine, linee di colore `inchiostro` su fondo trasparente. */
export function disegno(img, larghezza, inchiostro = [17, 18, 20], soglia = 0.22) {
  const { l, w, h } = luminanza(img, larghezza, 1.2);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  const out = x.createImageData(w, h);
  for (let y = 1; y < h - 1; y++) {
    for (let i = 1; i < w - 1; i++) {
      const p = (k, j) => l[(y + j) * w + (i + k)];
      const gx = -p(-1, -1) - 2 * p(-1, 0) - p(-1, 1) + p(1, -1) + 2 * p(1, 0) + p(1, 1);
      const gy = -p(-1, -1) - 2 * p(0, -1) - p(1, -1) + p(-1, 1) + 2 * p(0, 1) + p(1, 1);
      const g = Math.hypot(gx, gy);
      if (g > soglia) {
        const o = (y * w + i) * 4;
        out.data[o] = inchiostro[0];
        out.data[o + 1] = inchiostro[1];
        out.data[o + 2] = inchiostro[2];
        out.data[o + 3] = Math.min(255, (g - soglia) * 900);
      }
    }
  }
  x.putImageData(out, 0, 0);
  return c;
}

/** Curve di livello dalla luminanza: `livelli` bande, linee dove cambia la banda. */
export function curve(img, larghezza, livelli = 14, colore = [232, 234, 234]) {
  const { l, w, h } = luminanza(img, larghezza, larghezza / 90);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  const out = x.createImageData(w, h);
  const banda = (v) => Math.floor(v * livelli);
  for (let y = 0; y < h - 1; y++) {
    for (let i = 0; i < w - 1; i++) {
      const b = banda(l[y * w + i]);
      if (b !== banda(l[y * w + i + 1]) || b !== banda(l[(y + 1) * w + i])) {
        const o = (y * w + i) * 4;
        const maestra = b % 5 === 0;
        out.data[o] = colore[0];
        out.data[o + 1] = colore[1];
        out.data[o + 2] = colore[2];
        out.data[o + 3] = maestra ? 255 : 120;
      }
    }
  }
  x.putImageData(out, 0, 0);
  return c;
}
