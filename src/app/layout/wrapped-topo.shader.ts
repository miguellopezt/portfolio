/* Fondo topográfico (WebGL), reconstrucción del fondo de Spotify Wrapped Party adaptada a la paleta
   teal del portfolio. Mapa de alturas con 3 cuencas gaussianas que derivan despacio + pendiente +
   warp de baja frecuencia; las curvas de nivel se colorean con una rampa de 5 paradas en vaivén
   (coseno, sin aristas) y los anillos salen despacio de cada cuenca. Mismo motor que el Hub. */

export const FONDO_VERT = `attribute vec2 a_pos; void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

export const FONDO_FRAG = `precision highp float;
uniform float u_time;      // deriva lenta (escalada por speed)
uniform float u_clock;     // segundos reales: flujo y respiración
uniform vec2  u_res;
uniform vec2  u_mouse;     // 0..1, origen abajo-izquierda
uniform float u_react;     // 0 en móvil
uniform vec3  u_ripple;    // x, y (0..1), edad en s (0 = sin onda)
uniform float u_ripAmp, u_ripAttack, u_ripDur, u_ripSpeed, u_ripEchoes, u_ripLag, u_ripDecay, u_ripChop, u_ripSwell;
uniform float u_breathe, u_breathePer;
// Focos de onda (cuencas), dispuestos en JS al azar con distancia mínima (máx. 8)
uniform vec4  u_w[8];      // x, y, escala de separación, desfase de anillos
uniform vec4  u_f[8];      // elongación, ángulo, exponente de superelipse, fase 0..1
uniform float u_n;
uniform float u_scale, u_bands, u_warp, u_wellR, u_depth, u_tilt, u_flow, u_soft, u_fringe;
uniform float u_mask, u_maskY, u_grain;
uniform vec3  u_bg, u_c0, u_c1, u_c2, u_c3, u_c4;

// Simplex 2D (Ashima Arts / Stefan Gustavson, MIT)
vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m; m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
// Mínimo suave polinómico: donde se encuentran dos focos los anillos se funden en curva
float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

// Campo de DISTANCIA (no suma de cuencas): cada foco da su distancia al centro y se combinan con
// smin. Así la separación entre anillos es constante en toda la pantalla (nada se amontona).
float heightAt(vec2 p, float t) {
  vec2 q = p / u_scale;
  q += u_warp * vec2(snoise(q * 0.45 + vec2(t * 0.030, 1.7)), snoise(q * 0.45 + vec2(4.3, -t * 0.028)));
  float h = 1e3;
  for (int i = 0; i < 8; i++) {
    if (float(i) >= u_n) break;
    vec4 w = u_w[i], f = u_f[i];
    float ph = f.w * 6.2831853;
    vec2 c = w.xy + 0.06 * vec2(sin(t * (0.07 + 0.04 * f.w) + ph), cos(t * (0.06 + 0.03 * f.w) + ph * 1.7));
    vec2 d = q - c;
    float ca = cos(f.y), sa = sin(f.y);
    d = vec2(ca * d.x + sa * d.y, -sa * d.x + ca * d.y);
    d.x /= f.x;                                                   // elipse girada (leve)
    d = abs(d) + 1e-4;
    float r = pow(pow(d.x, f.z) + pow(d.y, f.z), 1.0 / f.z);    // superelipse: círculo ↔ cuadrado redondeado
    r = r * w.z + w.w / max(u_bands, 0.1)                         // desfase: los focos no van sincronizados
      + u_breathe * 0.12 * sin(u_clock * 6.2831853 / u_breathePer + ph);
    h = smin(h, r, u_wellR);
  }
  return h * u_depth + u_tilt * (q.y * 0.8 + q.x * 0.25);
}

vec3 ramp(float x) {               // 5 paradas: c0 (fondo de cuenca) … c4 (cresta)
  x = clamp(x, 0.0, 1.0) * 4.0;
  vec3 c = mix(u_c0, u_c1, clamp(x, 0.0, 1.0));
  c = mix(c, u_c2, clamp(x - 1.0, 0.0, 1.0));
  c = mix(c, u_c3, clamp(x - 2.0, 0.0, 1.0));
  return mix(c, u_c4, clamp(x - 3.0, 0.0, 1.0));
}
float tri(float x) {               // vaivén 0→1→0 por banda en coseno (sin aristas en cresta ni valle)
  float v = 0.5 - 0.5 * cos(x * 6.2831853);
  return mix(smoothstep(0.0, 1.0, v), v, u_soft);   // soft=1: coseno puro; menos: más contraste
}

void main() {
  float minRes = min(u_res.x, u_res.y);
  vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / minRes;
  vec2 m = (u_mouse * u_res - 0.5 * u_res) / minRes;
  float t = u_time;

  // Onda al tocar (clip 06): crece despacio, rompe los anillos en manchas, se retira y deja
  // rezagos amortiguados. Frente principal + ecos que salen detrás con retraso y menos fuerza.
  float wave = 0.0; vec2 wdir = vec2(0.0);
  if (u_ripple.z > 0.0 && u_ripple.z < u_ripDur) {
    vec2 rc = (u_ripple.xy * u_res - 0.5 * u_res) / minRes;
    float a = u_ripple.z;
    float att = smoothstep(0.0, u_ripAttack, a); att *= att;                       // entrada lenta (ease-in)
    float rel = 1.0 - smoothstep(u_ripAttack, u_ripDur, a); rel *= rel;            // salida larga (ease-out) → 0 exacto
    vec2 dv = p - rc; float d = length(dv);
    float wsum = 0.0, amp = 1.0;
    for (int k = 0; k < 5; k++) {
      if (float(k) > u_ripEchoes) break;
      float ak = a - float(k) * u_ripLag;
      if (ak > 0.0) {
        float R = u_ripSpeed * ak;
        float g = exp(-pow((d - R) * 2.6, 2.0));
        wsum += amp * g * cos((d - R) * 6.0);
      }
      amp *= u_ripDecay;
    }
    // Crecida: abultamiento ancho que llena las cuencas (todo se vuelve cresta) y se extiende
    float rad = 0.35 + u_ripSpeed * a;
    float swell = u_ripSwell * exp(-d * d / (rad * rad));
    wave = att * rel * (swell + u_ripAmp * wsum);
    wdir = dv / (d + 0.05);
  }
  // Refracción: la onda desplaza el dominio (agua) y además levanta el relieve
  vec2 pw = p - wdir * wave * 0.12;
  pw += u_ripChop * abs(wave) * vec2(snoise(p * 1.7 + u_clock * 0.5), snoise(p * 1.7 - u_clock * 0.45)) * 0.1;
  float h = heightAt(pw, t) + wave;

  // Puntero (solo escritorio): un relieve suave que curva las líneas alrededor, sin empujones
  vec2 dm = p - m;
  h += u_react * 0.35 * exp(-dot(dm, dm) / 0.06);

  float x = h * u_bands - u_clock * u_flow;   // flujo en tiempo real: anillos hacia fuera
  vec3 col = vec3(ramp(tri(x + u_fringe)).r, ramp(tri(x)).g, ramp(tri(x - u_fringe)).b);

  // Legibilidad: oscurece por encima de u_maskY (bandas abajo, como en el frame 14)
  float y = gl_FragCoord.y / u_res.y;
  float vis = mix(1.0 - u_mask, 1.0, smoothstep(u_maskY + 0.25, u_maskY - 0.25, y));
  col = mix(u_bg, col, vis);

  col += (hash12(gl_FragCoord.xy + fract(t)) - 0.5) * u_grain;
  gl_FragColor = vec4(col, 1.0);
}`;

/** oklch → '#rrggbb' (Björn Ottosson, OKLab; recorta al gamut sRGB). */
export function oklchHex(L: number, C: number, h: number): string {
  const a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  return '#' + lin.map((x) => {
    const v = x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(Math.max(x, 0), 1 / 2.4) - 0.055;
    return Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0');
  }).join('');
}

/**
 * Rampa TONAL (no multicolor): un solo tono con poca croma y saltos de luminosidad pequeños.
 * Lo multicolor y los saltos grandes entre bandas vecinas son lo que la hace «psicodélica»
 * (Material, tema oscuro: los colores menos saturados mejoran la legibilidad y evitan la vibración).
 * `deriva` gira el tono unos grados hacia las crestas (análogo, nunca complementario).
 */
export function rampaTonal(h: number, Lbg: number, paso = 0.021, croma = 0.035, deriva = 12) {
  const c = (k: number) => oklchHex(Lbg + paso * (k + 0.5), croma * (0.45 + 0.14 * k), h + deriva * k / 4);
  return { bg: oklchHex(Lbg, 0.012, h), c0: c(0), c1: c(1), c2: c(2), c3: c(3), c4: c(4) };
}

export interface FondoParams {
  scale: number; bands: number; warp: number; wellR: number; depth: number; tilt: number;
  flow: number; speed: number; soft: number; fringe: number;
  mask: number; maskY: number; grain: number;
  react: number; ripAmp: number; ripAttack: number; ripDur: number; ripSpeed: number; ripEchoes: number;
  ripLag: number; ripDecay: number; ripChop: number; ripSwell: number; breathe: number; breathePer: number;
  ondasMin: number; ondasMax: number; distMin: number; elong: number; tactilMovil: boolean;
  bg: string; c0: string; c1: string; c2: string; c3: string; c4: string;
}

export const FONDO_DEFAULTS: FondoParams = {
  scale: 1.0, bands: 5.0, warp: 0.08, wellR: 0.3, depth: 1.0, tilt: 0.0,
  flow: 0.14, speed: 0.2, soft: 1.0, fringe: 0.0, breathe: 0.04, breathePer: 7,
  ondasMin: 3, ondasMax: 5, distMin: 0.6, elong: 0.3,
  mask: 0.7, maskY: 0.5, grain: 0.01,
  react: 0.35, ripAmp: 0.12, ripAttack: 1.6, ripDur: 4.5, ripSpeed: 0.4, ripEchoes: 2, ripLag: 0.6, ripDecay: 0.55, ripChop: 0.12,
  ripSwell: 0.4, tactilMovil: false,
  // Paleta del portfolio (--bg-0 #041416, --accent-3 #0d9488, --accent-2 #14b8a6, --accent #5eead4), apagada
  ...rampaTonal(192, 0.17), bg: '#041416',
};

/** '#rrggbb' → [r, g, b] en 0..1 */
function rgb(hex: string): [number, number, number] {
  const m = hex.trim().match(/^#([0-9a-f]{6})$/i);
  if (!m) return [0, 0, 0];
  const n = parseInt(m[1], 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
}

/** Reparte focos al azar en la pantalla (+ margen) con distancia mínima (muestreo por rechazo). */
export function disponerOndas(P: FondoParams, aspecto: number): { w: Float32Array; f: Float32Array; n: number } {
  const w = new Float32Array(32), f = new Float32Array(32);
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const lo = Math.min(P.ondasMin, P.ondasMax), hi = Math.max(P.ondasMin, P.ondasMax);
  const objetivo = Math.min(8, Math.round(rnd(lo - 0.49, hi + 0.49)));
  // p se normaliza por el lado corto: medio ancho = aspecto/2 si es apaisado; margen para que
  // algún foco quede fuera de pantalla y se vean solo sus arcos
  const hx = (Math.max(aspecto, 1) * 0.5 + 0.1) / P.scale, hy = (Math.max(1 / aspecto, 1) * 0.5 + 0.1) / P.scale;
  const pts: [number, number][] = [];
  const lejania = (x: number, y: number) => pts.reduce((m, [a, b]) => Math.min(m, Math.hypot(x - a, y - b)), Infinity);
  // Mejor candidato (Mitchell): de 20 candidatos, el más alejado de los ya puestos → reparto uniforme
  while (pts.length < objetivo) {
    let mejor: [number, number] = [0, 0], dMejor = -1;
    for (let k = 0; k < 20; k++) {
      const x = rnd(-hx, hx), y = rnd(-hy, hy), d = lejania(x, y);
      if (d > dMejor) { dMejor = d; mejor = [x, y]; }
    }
    if (pts.length && dMejor < P.distMin) break;   // no cabe otro sin apretarse
    pts.push(mejor);
  }
  pts.forEach(([x, y], i) => {
    w.set([x, y, rnd(0.9, 1.1), Math.random()], i * 4);
    f.set([1 + rnd(0, P.elong), rnd(0, Math.PI), rnd(1.8, 2.8), Math.random()], i * 4);
  });
  return { w, f, n: pts.length };
}

export interface FondoRender {
  /** Nueva disposición aleatoria de focos (número, posición y forma). */
  barajar(): void;
  /** Pausa/reanuda el movimiento (WCAG 2.2.2: control visible para parar la animación). */
  pausar(p: boolean): void;
  /** Cambia parámetros en caliente (los no dados se mantienen). */
  set(p: Partial<FondoParams>): void;
  /** Onda desde un punto en px de cliente (si el dispositivo lo permite). */
  ripple(clientX: number, clientY: number): void;
  /** Para el bucle y suelta los listeners. */
  stop(): void;
}

/** Táctil sin hover: en móvil no hay reacción al puntero (y la onda solo si `tactilMovil`). */
export const esTactil = () => typeof matchMedia === 'function' && matchMedia('(hover: none) and (pointer: coarse)').matches;

/**
 * Pinta el fondo en `canvas` (WebGL 1, ~30 fps, DPR ≤ 1,5, pausa con la pestaña oculta).
 * Devuelve null si no hay WebGL. `onLost` se llama si el contexto se pierde.
 */
export interface FondoOpciones {
  /** true = no avanza ni repinta (p. ej. fuera del hero). */
  pausa?: () => boolean;
  /** Movimiento reducido: pinta un fotograma y no arranca el bucle. */
  estatico?: boolean;
  onLost?: () => void;
}

export function crearFondo(canvas: HTMLCanvasElement, inicial: FondoParams, op: FondoOpciones = {}): FondoRender | null {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const compilar = (tipo: number, src: string) => {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('shader: ' + gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram()!;
  try {
    gl.attachShader(prog, compilar(gl.VERTEX_SHADER, FONDO_VERT));
    gl.attachShader(prog, compilar(gl.FRAGMENT_SHADER, FONDO_FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(prog));
  } catch (e) {
    console.warn('[fondo] WebGL no disponible', e);
    return null;
  }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'a_pos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  const U = (n: string) => gl.getUniformLocation(prog, n);

  const tactil = esTactil();
  let P: FondoParams = { ...inicial };
  const aplicar = () => {
    const f: (keyof FondoParams)[] = ['scale', 'bands', 'warp', 'wellR', 'depth', 'tilt', 'flow', 'soft', 'fringe', 'mask', 'maskY', 'grain', 'ripAttack', 'ripDur', 'ripSpeed', 'ripEchoes', 'ripLag', 'ripDecay', 'ripChop', 'ripSwell', 'breathe', 'breathePer'];
    for (const k of f) gl.uniform1f(U('u_' + k), P[k] as number);
    gl.uniform1f(U('u_ripAmp'), tactil && !P.tactilMovil ? 0 : P.ripAmp);
    for (const k of ['bg', 'c0', 'c1', 'c2', 'c3', 'c4'] as const) gl.uniform3fv(U('u_' + k), rgb(P[k]));
  };
  aplicar();

  const barajar = () => {
    const d = disponerOndas(P, (canvas.clientWidth || innerWidth) / (canvas.clientHeight || innerHeight));
    gl.uniform4fv(U('u_w'), d.w); gl.uniform4fv(U('u_f'), d.f); gl.uniform1f(U('u_n'), d.n);
  };
  barajar();

  const s = { t: Math.random() * 60, clock: 0, mx: 0.5, my: 0.3, tmx: 0.5, tmy: 0.3, react: 0, rip: { x: 0.5, y: 0.5, t0: -1e9 } };
  let raf = 0, last = 0, W = 0, H = 0, pausado = false;
  const pintar = () => {
    const edad = (performance.now() - s.rip.t0) / 1000;   // mismo reloj que t0 (el de rAF puede ir desfasado)
    gl.uniform1f(U('u_time'), s.t);
    gl.uniform1f(U('u_clock'), s.clock);
    gl.uniform2f(U('u_mouse'), s.mx, s.my);
    gl.uniform1f(U('u_react'), s.react);
    gl.uniform3f(U('u_ripple'), s.rip.x, s.rip.y, edad > 0 && edad < P.ripDur ? edad : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = canvas.clientWidth || window.innerWidth; H = canvas.clientHeight || window.innerHeight;
    const escala = W * H * dpr * dpr > 2_000_000 ? 0.7 : 1;   // campo blando: no se nota y ahorra GPU
    canvas.width = Math.max(1, Math.round(W * dpr * escala));
    canvas.height = Math.max(1, Math.round(H * dpr * escala));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U('u_res'), canvas.width, canvas.height);
    pintar();
  };
  let dentro = false;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    if (pausado || document.hidden || op.pausa?.()) { last = now; return; }   // al volver, sin salto de dt
    if (now - last < 1000 / 30) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    s.t += dt * P.speed;
    s.clock = (s.clock + dt) % 3600;   // acotado: evita perder precisión en float del shader
    // Todo con suavizado exponencial: nada entra ni sale de golpe
    const k = 1 - Math.exp(-dt * 3);
    s.mx += (s.tmx - s.mx) * k; s.my += (s.tmy - s.my) * k;
    s.react += ((dentro && !tactil ? P.react : 0) - s.react) * (1 - Math.exp(-dt * 1.5));
    pintar();
  };
  const mover = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const r = canvas.getBoundingClientRect();
    s.tmx = (e.clientX - r.left) / r.width; s.tmy = 1 - (e.clientY - r.top) / r.height; dentro = true;
  };
  const salir = () => { dentro = false; };
  const perdido = (e: Event) => { e.preventDefault(); cancelAnimationFrame(raf); op.onLost?.(); };

  resize();
  window.addEventListener('resize', resize, { passive: true });
  if (!tactil && !op.estatico) {
    window.addEventListener('pointermove', mover, { passive: true });
    document.documentElement.addEventListener('pointerleave', salir);
  }
  canvas.addEventListener('webglcontextlost', perdido);
  if (!op.estatico) raf = requestAnimationFrame(loop);

  return {
    barajar() { barajar(); pintar(); },
    pausar(p) { pausado = p; },
    set(p) { P = { ...P, ...p }; aplicar(); },
    ripple(cx, cy) {
      if (tactil && !P.tactilMovil) return;
      const r = canvas.getBoundingClientRect();
      // Una onda en curso no se corta: se ignoran toques hasta que esté en la cola (rezagos)
      if ((performance.now() - s.rip.t0) / 1000 < P.ripDur * 0.7) return;
      s.rip = { x: (cx - r.left) / r.width, y: 1 - (cy - r.top) / r.height, t0: performance.now() };
    },
    stop() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', mover);
      document.documentElement.removeEventListener('pointerleave', salir);
      canvas.removeEventListener('webglcontextlost', perdido);
    },
  };
}
