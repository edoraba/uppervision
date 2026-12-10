/**
 * Visore di panorami sferici (equirettangolari 2:1, come li esporta l'app DJI).
 * Niente librerie 3D: un triangolo a tutto schermo e un fragment shader che,
 * per ogni pixel, calcola la direzione di sguardo e legge la foto.
 *
 * `pianeta` va da 1 a 0: a 1 la proiezione è stereografica guardando in giù
 * (il "pianeta piccolo" delle app dei droni), a 0 è la vista normale. In
 * mezzo le due si fondono: è il passaggio da drone a "dentro la sfera".
 *
 * Disegna solo quando gli si chiede (disegna()), così il ritmo lo dà il
 * ticker di GSAP, come nel sito.
 */
const VS = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;
const FS = `
precision highp float;
uniform sampler2D uFoto;
uniform vec2 uRis;
uniform float uYaw, uPitch, uFov, uPianeta;
const float PI = 3.14159265359;
void main() {
  vec2 p = (2.0 * gl_FragCoord.xy - uRis) / min(uRis.x, uRis.y);
  float r = length(p);
  float tr = atan(r * tan(uFov * 0.5));
  float ts = 2.0 * atan(r * 1.75);
  float t = mix(tr, ts, uPianeta);
  vec2 q = r > 1e-5 ? p / r : vec2(0.0);
  vec3 d = vec3(sin(t) * q.x, sin(t) * q.y, cos(t));
  float pt = mix(uPitch, -PI * 0.5, uPianeta);
  float cp = cos(pt), sp = sin(pt);
  d = vec3(d.x, d.y * cp + d.z * sp, -d.y * sp + d.z * cp);
  float cy = cos(uYaw), sy = sin(uYaw);
  d = vec3(d.x * cy + d.z * sy, d.y, -d.x * sy + d.z * cy);
  float lon = atan(d.x, d.z);
  float lat = asin(clamp(d.y, -1.0, 1.0));
  vec2 uv = vec2(fract(0.5 + lon / (2.0 * PI)), 0.5 - lat / PI);
  gl_FragColor = texture2D(uFoto, uv);
}`;

export function visore(canvas, { dpr = Math.min(devicePixelRatio, 1.5) } = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false });
  if (!gl) return null;
  const sh = (tipo, src) => {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, 'a');
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['uFoto', 'uRis', 'uYaw', 'uPitch', 'uFov', 'uPianeta'].map((n) => [n, gl.getUniformLocation(prog, n)]));

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([200, 205, 210]));
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  /** Lo stato che il resto della pagina anima: angoli in radianti. */
  const stato = { yaw: 0, pitch: 0, fov: 1.35, pianeta: 0 };
  let pronto = false;

  function misura() {
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  function disegna() {
    misura();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.uRis, canvas.width, canvas.height);
    gl.uniform1f(u.uYaw, stato.yaw);
    gl.uniform1f(u.uPitch, Math.max(-1.45, Math.min(1.45, stato.pitch)));
    gl.uniform1f(u.uFov, stato.fov);
    gl.uniform1f(u.uPianeta, stato.pianeta);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  async function carica(src) {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    await img.decode();
    const max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    let sorgente = img;
    if (img.naturalWidth > max) {
      // telefoni vecchi: si rimpicciolisce su un canvas prima di caricarla
      const c = document.createElement('canvas');
      c.width = max; c.height = max / 2;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      sorgente = c;
    }
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, sorgente);
    pronto = true;
    disegna();
    canvas.classList.add('pronta');
  }
  return { stato, disegna, carica, get pronto() { return pronto; } };
}

/**
 * Dove guarda la fotocamera posteriore del telefono, da alpha, beta e gamma.
 * Non si legge alpha da solo: con il telefono dritto davanti agli occhi
 * (beta vicino a 90°) alpha e gamma saltano di 180° insieme, e la vista
 * scattava indietro. Si ruota invece il vettore "dietro lo schermo" con la
 * rotazione completa (Z-X'-Y'', come da specifica W3C) e se ne prendono
 * direzione e inclinazione: così non ci sono angoli in cui salta.
 * Assi del mondo: x est, y nord, z in alto.
 */
export function sguardo({ alpha, beta, gamma }) {
  if (alpha == null || beta == null || gamma == null) return null;
  const r = Math.PI / 180;
  const a = alpha * r, b = beta * r, g = gamma * r;
  const sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b), sg = Math.sin(g), cg = Math.cos(g);
  const x = -sg * ca - cg * sb * sa;
  const y = -sg * sa + cg * sb * ca;
  const z = -cg * cb;
  const piano = Math.hypot(x, y);
  return {
    // verso est è a destra: girarsi a destra fa crescere yaw
    yaw: piano < 0.12 ? null : Math.atan2(x, y),
    pitch: Math.atan2(z, piano),
  };
}

/**
 * La vista insegue gli obiettivi con uno smorzamento esponenziale, sul
 * ticker: `tau` in millisecondi. Morbido per il dito (200), pronto per il
 * giroscopio (60): lì la vista deve stare con la mano, il sensore è già
 * abbastanza pulito.
 */
export function insegui(stato, meta, dt, tau) {
  const k = 1 - Math.exp(-dt / tau);
  stato.yaw += (meta.yaw - stato.yaw) * k;
  stato.pitch += (meta.pitch - stato.pitch) * k;
}

/**
 * Comandi: trascinare con il dito o il mouse, le frecce e (se chiesto) il
 * giroscopio. Tutti SOMMANO passi a `meta`, nessuno lo riscrive da capo:
 * così dito, giroscopio e rotazione a riposo convivono senza riportare la
 * vista indietro. La pagina insegue `meta` con gsap.quickTo.
 * `spia` (facoltativa) riceve i valori grezzi del giroscopio, per il debug.
 */
export function comandi(el, meta, { dopo = () => {}, spia = null } = {}) {
  const giro = 2 * Math.PI;
  let prima = null;
  const su = (e) => {
    if (!prima) return;
    const k = 1.9 / Math.min(el.clientWidth, el.clientHeight);
    meta.yaw -= (e.clientX - prima.x) * k;
    // con il giroscopio acceso l'inclinazione la decide il telefono
    if (!acceso) meta.pitch = Math.max(-1.4, Math.min(1.4, meta.pitch + (e.clientY - prima.y) * k));
    prima = { x: e.clientX, y: e.clientY };
    dopo();
  };
  const fine = () => { prima = null; el.classList.remove('tiene'); };
  const inizio = (e) => {
    prima = { x: e.clientX, y: e.clientY };
    el.classList.add('tiene');
    el.setPointerCapture?.(e.pointerId);
  };
  el.addEventListener('pointerdown', inizio);
  el.addEventListener('pointermove', su);
  el.addEventListener('pointerup', fine);
  el.addEventListener('pointercancel', fine);

  // tastiera: le frecce girano lo sguardo
  const tasti = (e) => {
    const passo = 0.12;
    if (e.key === 'ArrowLeft') meta.yaw -= passo;
    else if (e.key === 'ArrowRight') meta.yaw += passo;
    else if (e.key === 'ArrowUp') meta.pitch = Math.min(1.4, meta.pitch + passo);
    else if (e.key === 'ArrowDown') meta.pitch = Math.max(-1.4, meta.pitch - passo);
    else return;
    e.preventDefault();
    dopo();
  };
  el.addEventListener('keydown', tasti);

  let acceso = false;
  let ultimo = null;
  const gira = (e) => {
    const v = sguardo(e);
    if (!v) return;
    let passo = 0;
    // vicino alla verticale la direzione non ha un verso: si tiene l'ultima
    if (v.yaw !== null) {
      if (ultimo !== null) {
        // il passo più corto: da 359° a 1° sono 2°, non -358°
        passo = v.yaw - ultimo;
        passo -= Math.round(passo / giro) * giro;
        meta.yaw += passo;
      }
      ultimo = v.yaw;
    }
    meta.pitch = Math.max(-1.4, Math.min(1.4, v.pitch));
    spia?.({ alpha: e.alpha, beta: e.beta, gamma: e.gamma, yaw: v.yaw, pitch: v.pitch, passo });
    dopo();
  };
  async function giroscopio() {
    const D = window.DeviceOrientationEvent;
    if (!D) return false;
    if (typeof D.requestPermission === 'function') {
      try { if ((await D.requestPermission()) !== 'granted') return false; } catch { return false; }
    }
    ultimo = null;
    acceso = true;
    addEventListener('deviceorientation', gira);
    return true;
  }
  function spegni() {
    acceso = false;
    removeEventListener('deviceorientation', gira);
  }
  return { giroscopio, spegni, get acceso() { return acceso; } };
}
