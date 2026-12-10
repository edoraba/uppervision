/**
 * Visore di panorami sferici (equirettangolari 2:1, come li esporta l'app DJI).
 * Niente librerie 3D: un triangolo a tutto schermo e un fragment shader che,
 * per ogni pixel, calcola la direzione di sguardo e legge la foto.
 *
 * `pianeta` va da 1 a 0: a 1 la proiezione è stereografica guardando in giù
 * (il "pianeta piccolo" delle app dei droni), a 0 è la vista normale. In
 * mezzo le due si fondono: è il passaggio da drone a "dentro la sfera".
 *
 * Disegna solo quando gli si chiede (`disegna()`): il ritmo lo dà il ticker
 * di GSAP, l'unico orologio del sito. Nato nel lab (prove/sfera/).
 */
const VS = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }';
const FS = `
precision highp float;
uniform sampler2D uFoto;
uniform vec2 uRis;
uniform float uYaw, uPitch, uFov, uPianeta, uZoom;
const float PI = 3.14159265359;
void main() {
  vec2 p = (2.0 * gl_FragCoord.xy - uRis) / min(uRis.x, uRis.y);
  float r = length(p);
  float tr = atan(r * tan(uFov * 0.5));
  float ts = 2.0 * atan(r * uZoom);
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

/** `zoom` stringe o allarga il pianeta piccolo: più è basso, più il pianeta è grande. */
export interface Stato { yaw: number; pitch: number; fov: number; pianeta: number; zoom: number }
export interface Visore {
  stato: Stato;
  disegna(): void;
  carica(src: string): Promise<void>;
  readonly pronto: boolean;
  distruggi(): void;
}

// giù ci si ferma prima: sotto il drone c'è il nadir, spesso ritoccato o sfocato
const stringi = (v: number) => Math.max(-1.05, Math.min(1.25, v));

export function visore(canvas: HTMLCanvasElement, dpr = Math.min(devicePixelRatio, 1.5)): Visore | null {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false });
  if (!gl) return null;
  const sh = (tipo: number, src: string) => {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, 'a');
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const U = { ris: u('uRis'), yaw: u('uYaw'), pitch: u('uPitch'), fov: u('uFov'), pianeta: u('uPianeta'), zoom: u('uZoom') };

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([200, 205, 210]));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const stato: Stato = { yaw: 0, pitch: 0, fov: 1.35, pianeta: 0, zoom: 1.75 };
  let pronto = false;
  let caricando = 0;

  function disegna() {
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl!.viewport(0, 0, w, h);
    gl!.uniform2f(U.ris, w, h);
    gl!.uniform1f(U.yaw, stato.yaw);
    gl!.uniform1f(U.pitch, stringi(stato.pitch));
    gl!.uniform1f(U.fov, stato.fov);
    gl!.uniform1f(U.pianeta, stato.pianeta);
    gl!.uniform1f(U.zoom, stato.zoom);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }

  async function carica(src: string) {
    const turno = ++caricando;
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    await img.decode();
    if (turno !== caricando || gl!.isContextLost()) return; // ne è stata chiesta un'altra nel frattempo
    const max = gl!.getParameter(gl!.MAX_TEXTURE_SIZE) as number;
    let sorgente: TexImageSource = img;
    if (img.naturalWidth > max) {
      // telefoni vecchi: si rimpicciolisce su un canvas prima di caricarla
      const c = document.createElement('canvas');
      c.width = max;
      c.height = max / 2;
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      sorgente = c;
    }
    gl!.bindTexture(gl!.TEXTURE_2D, tex);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGB, gl!.RGB, gl!.UNSIGNED_BYTE, sorgente);
    pronto = true;
    disegna();
  }

  return {
    stato,
    disegna,
    carica,
    get pronto() { return pronto; },
    // libera la GPU quando si cambia pagina: il ClientRouter non ricarica il documento
    distruggi() { gl!.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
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
export function sguardo({ alpha, beta, gamma }: Pick<DeviceOrientationEvent, 'alpha' | 'beta' | 'gamma'>) {
  if (alpha == null || beta == null || gamma == null) return null;
  const r = Math.PI / 180;
  const sa = Math.sin(alpha * r), ca = Math.cos(alpha * r);
  const sb = Math.sin(beta * r), cb = Math.cos(beta * r);
  const sg = Math.sin(gamma * r), cg = Math.cos(gamma * r);
  const x = -sg * ca - cg * sb * sa;
  const y = -sg * sa + cg * sb * ca;
  const z = -cg * cb;
  const piano = Math.hypot(x, y);
  return {
    // verso est è a destra: girarsi a destra fa crescere yaw. Vicino alla
    // verticale la direzione non ha un verso: null, si tiene l'ultima.
    yaw: piano < 0.12 ? null : Math.atan2(x, y),
    pitch: Math.atan2(z, piano),
  };
}

/**
 * La vista insegue gli obiettivi con uno smorzamento esponenziale, sul
 * ticker: `tau` in millisecondi. Morbido per il dito, pronto per il
 * giroscopio: lì la vista deve stare con la mano.
 */
export function insegui(stato: Stato, meta: { yaw: number; pitch: number }, dt: number, tau: number) {
  const k = 1 - Math.exp(-dt / tau);
  stato.yaw += (meta.yaw - stato.yaw) * k;
  stato.pitch += (meta.pitch - stato.pitch) * k;
}

/** Com'è andata la richiesta del giroscopio: acceso, negato dal browser o senza letture. */
export type EsitoGiro = 'acceso' | 'negato' | 'muto';

export interface Comandi {
  giroscopio(): Promise<EsitoGiro>;
  spegni(): void;
  readonly acceso: boolean;
  togli(): void;
}

/**
 * Comandi: trascinare con il dito o il mouse, le frecce e (se chiesto) il
 * giroscopio. Tutti SOMMANO passi a `meta`, nessuno lo riscrive da capo:
 * così dito, giroscopio e rotazione a riposo convivono senza riportare la
 * vista indietro.
 */
/** Vero solo se il browser dice chiaramente che i sensori sono bloccati (Chromium). */
async function bloccati() {
  if (!navigator.permissions) return false;
  const nomi = ['accelerometer', 'gyroscope'] as unknown as PermissionName[];
  try {
    const stati = await Promise.all(nomi.map((name) => navigator.permissions.query({ name })));
    return stati.some((s) => s.state === 'denied');
  } catch {
    return false; // nomi sconosciuti (Firefox, Safari): si prova comunque
  }
}

export function comandi(el: HTMLElement, meta: { yaw: number; pitch: number }, dopo: () => void): Comandi {
  const giro = 2 * Math.PI;
  let acceso = false;
  let prima: { x: number; y: number } | null = null;

  const muovi = (e: PointerEvent) => {
    if (!prima) return;
    const k = 1.9 / Math.min(el.clientWidth, el.clientHeight);
    meta.yaw -= (e.clientX - prima.x) * k;
    // con il giroscopio acceso l'inclinazione la decide il telefono
    if (!acceso) meta.pitch = stringi(meta.pitch + (e.clientY - prima.y) * k);
    prima = { x: e.clientX, y: e.clientY };
    dopo();
  };
  const fine = () => { prima = null; el.classList.remove('tiene'); };
  const inizio = (e: PointerEvent) => {
    if (e.button > 0) return;
    prima = { x: e.clientX, y: e.clientY };
    el.classList.add('tiene');
    el.setPointerCapture?.(e.pointerId);
  };
  const tasti = (e: KeyboardEvent) => {
    const passo = 0.14;
    if (e.key === 'ArrowLeft') meta.yaw -= passo;
    else if (e.key === 'ArrowRight') meta.yaw += passo;
    else if (e.key === 'ArrowUp') meta.pitch = stringi(meta.pitch + passo);
    else if (e.key === 'ArrowDown') meta.pitch = stringi(meta.pitch - passo);
    else return;
    e.preventDefault();
    dopo();
  };
  el.addEventListener('pointerdown', inizio);
  el.addEventListener('pointermove', muovi);
  el.addEventListener('pointerup', fine);
  el.addEventListener('pointercancel', fine);
  el.addEventListener('keydown', tasti);

  let ultimo: number | null = null;
  // quale evento ascoltare e se porta la direzione: alcuni Android danno solo beta e gamma
  let tipo: 'deviceorientation' | 'deviceorientationabsolute' = 'deviceorientation';
  let inclinazione = false;
  const gira = (e: DeviceOrientationEvent) => {
    if (inclinazione) {
      // senza direzione: l'inclinazione la dà il telefono, la rotazione si fa piegandolo di lato
      if (e.beta == null || e.gamma == null) return;
      const v = sguardo({ alpha: 0, beta: e.beta, gamma: e.gamma })!;
      const lato = Math.abs(e.gamma) < 6 ? 0 : e.gamma - Math.sign(e.gamma) * 6;
      meta.yaw += lato * 0.0006;
      meta.pitch = stringi(v.pitch);
      dopo();
      return;
    }
    const v = sguardo(e);
    if (!v) return;
    if (v.yaw !== null) {
      if (ultimo !== null) {
        // il passo più corto: da 359° a 1° sono 2°, non -358°
        let passo = v.yaw - ultimo;
        passo -= Math.round(passo / giro) * giro;
        meta.yaw += passo;
      }
      ultimo = v.yaw;
    }
    meta.pitch = stringi(v.pitch);
    dopo();
  };

  function spegni() {
    acceso = false;
    removeEventListener(tipo, gira as EventListener);
  }
  return {
    async giroscopio(): Promise<EsitoGiro> {
      const D = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
      if (!D) return 'muto';
      // iOS, e Chrome recente: il permesso si chiede dentro il tocco, prima di ogni attesa
      if (typeof D.requestPermission === 'function') {
        try { if ((await D.requestPermission()) !== 'granted') return 'negato'; } catch { return 'negato'; }
      }
      // Chrome su Android: i sensori di movimento si possono bloccare nelle impostazioni del sito
      if (await bloccati()) return 'negato';
      ultimo = null;
      // si ascoltano tutti e due gli eventi: vince il primo che porta la direzione
      // (alcuni Android la danno solo nell'assoluto, altri mai: lì si va a inclinazione).
      // Molti computer hanno l'evento ma nessun sensore: si aspetta una lettura vera.
      const scelta = await new Promise<typeof tipo | 'inclinazione' | null>((fatto) => {
        let solo = false;
        const rel = (e: Event) => leggi(e as DeviceOrientationEvent, 'deviceorientation');
        const abs = (e: Event) => leggi(e as DeviceOrientationEvent, 'deviceorientationabsolute');
        const chiudi = (v: typeof tipo | 'inclinazione' | null) => {
          clearTimeout(timer);
          removeEventListener('deviceorientation', rel);
          removeEventListener('deviceorientationabsolute', abs);
          fatto(v);
        };
        function leggi(e: DeviceOrientationEvent, t: typeof tipo) {
          if (e.alpha != null && e.beta != null) chiudi(t);
          else if (e.beta != null && e.gamma != null) solo = true;
        }
        addEventListener('deviceorientation', rel);
        addEventListener('deviceorientationabsolute', abs);
        const timer = setTimeout(() => chiudi(solo ? 'inclinazione' : null), 2500);
      });
      if (!scelta) return 'muto';
      inclinazione = scelta === 'inclinazione';
      tipo = scelta === 'inclinazione' ? 'deviceorientation' : scelta;
      acceso = true;
      addEventListener(tipo, gira as EventListener);
      return 'acceso';
    },
    spegni,
    get acceso() { return acceso; },
    togli() {
      spegni();
      el.removeEventListener('pointerdown', inizio);
      el.removeEventListener('pointermove', muovi);
      el.removeEventListener('pointerup', fine);
      el.removeEventListener('pointercancel', fine);
      el.removeEventListener('keydown', tasti);
    },
  };
}
