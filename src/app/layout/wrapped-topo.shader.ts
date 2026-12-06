/* Fondo de ondas (WebGL, una pasada, resolución completa). Fuente única: Hub (wrapped-topo.ts),
   laboratorio (public/fondo-lab.html vía `npm run fondo-lab` → public/fondo-shader.js) y portfolio (copia).

   Ondas distorsionadas con lógica de separación: el campo es la DISTANCIA a unos focos repartidos al
   azar (con distancia mínima), combinada con un mínimo suave. Así la separación entre ondas es
   constante en toda la pantalla y, donde se encuentran dos focos, las ondas se funden en curva.
   Los focos se estiran (elipses largas) y suelen caer fuera de pantalla, y un warp suave de una
   octava ondula las líneas: se ven ondas, no anillos. Las ondas se desplazan despacio hacia fuera.
   Paletas frías, luminosas y poco saturadas (OKLCH). */

export const FONDO_VERT = `attribute vec2 a_pos; void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

export const FONDO_FRAG = `precision highp float;
uniform float u_time;      // deriva (escalada por speed)
uniform float u_clock;     // segundos reales: flujo y respiración
uniform vec2  u_res;
uniform vec2  u_mouse;     // 0..1, origen abajo-izquierda
uniform float u_react;     // 0 en móvil
uniform vec3  u_ripple;    // x, y (0..1), edad en s (0 = sin onda)
uniform float u_ripAmp, u_ripAttack, u_ripDur, u_ripSpeed;
uniform float u_scale, u_warp, u_bands, u_blend, u_flow, u_soft, u_contrast, u_breathe, u_breathePer;
uniform float u_mask, u_maskY, u_grain;
uniform vec3  u_bg, u_c0, u_c1, u_c2, u_c3, u_c4;
uniform vec4  u_w[6];      // x, y, escala de separación, desfase
uniform vec4  u_f[6];      // elongación, ángulo, exponente de superelipse, fase 0..1
uniform float u_n;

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
// Mínimo suave polinómico: donde se encuentran dos focos las ondas se funden en curva
float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
// Campo de distancia a los focos (separación constante) con warp suave de una octava
float campo(vec2 p, float t) {
  vec2 q = p / u_scale;
  q += u_warp * vec2(snoise(q * 0.6 + vec2(t * 0.05, 1.7)), snoise(q * 0.6 + vec2(4.3, -t * 0.045)));
  float h = 1e3;
  for (int i = 0; i < 6; i++) {
    if (float(i) >= u_n) break;
    vec4 w = u_w[i], f = u_f[i];
    float ph = f.w * 6.2831853;
    vec2 c = w.xy + 0.08 * vec2(sin(t * (0.06 + 0.04 * f.w) + ph), cos(t * (0.05 + 0.03 * f.w) + ph * 1.7));
    vec2 d = q - c;
    float ca = cos(f.y), sa = sin(f.y);
    d = vec2(ca * d.x + sa * d.y, -sa * d.x + ca * d.y);
    d.x /= f.x;                                                   // elipse larga girada → ondas, no anillos
    d = abs(d) + 1e-4;
    float r = pow(pow(d.x, f.z) + pow(d.y, f.z), 1.0 / f.z);
    r = r * w.z + w.w / max(u_bands, 0.1)
      + u_breathe * 0.1 * sin(u_clock * 6.2831853 / u_breathePer + ph);
    h = smin(h, r, u_blend);
  }
  return h;
}
vec3 ramp(float x) {               // 5 paradas frías: valle … cresta luminosa
  x = clamp(x, 0.0, 1.0) * 4.0;
  vec3 c = mix(u_c0, u_c1, clamp(x, 0.0, 1.0));
  c = mix(c, u_c2, clamp(x - 1.0, 0.0, 1.0));
  c = mix(c, u_c3, clamp(x - 2.0, 0.0, 1.0));
  return mix(c, u_c4, clamp(x - 3.0, 0.0, 1.0));
}

void main() {
  float minRes = min(u_res.x, u_res.y);
  vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / minRes;
  vec2 m = (u_mouse * u_res - 0.5 * u_res) / minRes;
  float t = u_time;

  float h = campo(p, t);

  // Puntero (solo escritorio): curva las ondas suavemente alrededor
  vec2 dm = p - m;
  h += u_react * 0.08 * exp(-dot(dm, dm) / 0.05);

  // Onda al tocar: frente que se expande con entrada y salida suaves (llega a 0 exacto)
  if (u_ripple.z > 0.0 && u_ripple.z < u_ripDur) {
    vec2 rc = (u_ripple.xy * u_res - 0.5 * u_res) / minRes;
    float a = u_ripple.z;
    float env = smoothstep(0.0, u_ripAttack, a); env *= env;
    float rel = 1.0 - smoothstep(u_ripAttack, u_ripDur, a); env *= rel * rel;
    float d = length(p - rc);
    h += u_ripAmp * env * 0.12 * exp(-pow((d - u_ripSpeed * a) * 3.0, 2.0));
  }

  // Ondas: crestas y valles de igual anchura (separación constante), moviéndose hacia fuera
  float x = h * u_bands - u_clock * u_flow;
  float v = 0.5 - 0.5 * cos(6.2831853 * x);
  v = mix(smoothstep(0.0, 1.0, v), v, u_soft);                    // soft=1: coseno puro
  v = 0.5 + (v - 0.5) * u_contrast;
  vec3 col = ramp(v);

  // Legibilidad: oscurece por encima de u_maskY
  float y = gl_FragCoord.y / u_res.y;
  float vis = mix(1.0 - u_mask, 1.0, smoothstep(u_maskY + 0.25, u_maskY - 0.25, y));
  col = mix(u_bg, col, vis);

  col += (hash12(gl_FragCoord.xy + fract(u_clock)) - 0.5) * u_grain;
  gl_FragColor = vec4(col, 1.0);
}`;

export interface FondoParams {
  ondasMin: number; ondasMax: number; distMin: number; elong: number;
  scale: number; warp: number; bands: number; blend: number; flow: number; soft: number; contrast: number;
  breathe: number; breathePer: number; speed: number; mask: number; maskY: number; grain: number;
  react: number; ripAmp: number; ripAttack: number; ripDur: number; ripSpeed: number; tactilMovil: boolean;
  bg: string; c0: string; c1: string; c2: string; c3: string; c4: string;
}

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

/** Rampa fría y luminosa: un tono, poca croma, de valle oscuro a cresta casi blanca. */
export function rampaFria(h: number, croma = 0.04) {
  const L = [0.24, 0.40, 0.58, 0.76, 0.91];
  const C = [0.6, 0.85, 1, 0.8, 0.45].map((k) => k * croma);
  const c = (i: number) => oklchHex(L[i], C[i], h - 6 + 3 * i);    // giro leve hacia el cian en las crestas
  return { bg: oklchHex(0.15, 0.012, h), c0: c(0), c1: c(1), c2: c(2), c3: c(3), c4: c(4) };
}

/** Temas fríos (mismas claves que :root[data-tema] en styles.css y public/tema.js). */
export const FONDO_TEMAS: Record<string, Pick<FondoParams, 'bg' | 'c0' | 'c1' | 'c2' | 'c3' | 'c4'>> = {
  niebla:  rampaFria(255, 0.035),
  glaciar: rampaFria(215, 0.04),
  acero:   rampaFria(240, 0.025),
  salvia:  rampaFria(175, 0.035),
  lavanda: rampaFria(290, 0.035),
};
export const temaActual = (): string => {
  const t = typeof document !== 'undefined' ? document.documentElement.dataset['tema'] : undefined;
  return t && t in FONDO_TEMAS ? t : 'niebla';
};

export const FONDO_DEFAULTS: FondoParams = {
  ondasMin: 2, ondasMax: 4, distMin: 0.8, elong: 1.6,
  scale: 1.0, warp: 0.22, bands: 4.2, blend: 0.35, flow: 0.12, soft: 1.0, contrast: 0.9,
  breathe: 0.04, breathePer: 7, speed: 0.25, mask: 0.7, maskY: 0.5, grain: 0.01,
  react: 0.5, ripAmp: 0.6, ripAttack: 1.2, ripDur: 3.6, ripSpeed: 0.45, tactilMovil: false,
  ...FONDO_TEMAS['niebla'],
};

/** Clave de localStorage: el laboratorio guarda aquí y el Hub (mismo origen) la lee al arrancar. */
export const FONDO_LS = 'hub.fondo.ondas';

/** '#rrggbb' → [r, g, b] en 0..1 */
function rgb(hex: string): [number, number, number] {
  const m = hex.trim().match(/^#([0-9a-f]{6})$/i);
  if (!m) return [0, 0, 0];
  const n = parseInt(m[1], 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
}

/**
 * Reparte focos con distancia mínima (mejor candidato de Mitchell). El margen es amplio: muchos
 * focos caen fuera de pantalla y solo se ven sus arcos largos, que leen como ondas.
 */
export function disponerOndas(P: FondoParams, aspecto: number): { w: Float32Array; f: Float32Array; n: number } {
  const w = new Float32Array(24), f = new Float32Array(24);
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const lo = Math.min(P.ondasMin, P.ondasMax), hi = Math.max(P.ondasMin, P.ondasMax);
  const objetivo = Math.min(6, Math.round(rnd(lo - 0.49, hi + 0.49)));
  const hx = (Math.max(aspecto, 1) * 0.5 + 0.45) / P.scale, hy = (Math.max(1 / aspecto, 1) * 0.5 + 0.45) / P.scale;
  const pts: [number, number][] = [];
  const lejania = (x: number, y: number) => pts.reduce((m, [a, b]) => Math.min(m, Math.hypot(x - a, y - b)), Infinity);
  while (pts.length < objetivo) {
    let mejor: [number, number] = [0, 0], dMejor = -1;
    for (let k = 0; k < 20; k++) {
      const x = rnd(-hx, hx), y = rnd(-hy, hy), d = lejania(x, y);
      if (d > dMejor) { dMejor = d; mejor = [x, y]; }
    }
    if (pts.length && dMejor < P.distMin) break;
    pts.push(mejor);
  }
  const angBase = rnd(0, Math.PI);   // orientación común con variación: las ondas «van» en una dirección
  pts.forEach(([x, y], i) => {
    w.set([x, y, rnd(0.9, 1.1), Math.random()], i * 4);
    f.set([1 + rnd(0.4, 1) * P.elong, angBase + rnd(-0.5, 0.5), rnd(1.8, 2.6), Math.random()], i * 4);
  });
  return { w, f, n: pts.length };
}

export interface FondoRender {
  /** Nueva disposición aleatoria de focos. */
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

export interface FondoOpciones {
  /** true = no avanza ni repinta (p. ej. fuera del hero). */
  pausa?: () => boolean;
  /** Movimiento reducido: pinta un fotograma y no arranca el bucle. */
  estatico?: boolean;
  /** Permite la onda también en táctil (laboratorio). */
  forzarOnda?: boolean;
  onLost?: () => void;
}

/** Táctil sin hover: en móvil no hay reacción al puntero (y la onda solo si `tactilMovil`). */
export const esTactil = () => typeof matchMedia === 'function' && matchMedia('(hover: none) and (pointer: coarse)').matches;

/**
 * Pinta el fondo en `canvas` (WebGL 1, una pasada, ~30 fps, DPR ≤ 1,5, pausa con la pestaña oculta).
 * Devuelve null si no hay WebGL.
 */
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
  const cache = new Map<string, WebGLUniformLocation | null>();
  const U = (n: string) => { if (!cache.has(n)) cache.set(n, gl.getUniformLocation(prog, n)); return cache.get(n)!; };

  const tactil = esTactil();
  let P: FondoParams = { ...inicial };
  const ondaPermitida = () => !tactil || P.tactilMovil || !!op.forzarOnda;
  const aplicar = () => {
    for (const k of ['scale', 'warp', 'bands', 'blend', 'flow', 'soft', 'contrast', 'breathe', 'breathePer', 'mask', 'maskY', 'grain', 'ripAttack', 'ripDur', 'ripSpeed'] as const) gl.uniform1f(U('u_' + k), P[k]);
    gl.uniform1f(U('u_ripAmp'), ondaPermitida() ? P.ripAmp : 0);
    for (const k of ['bg', 'c0', 'c1', 'c2', 'c3', 'c4'] as const) gl.uniform3fv(U('u_' + k), rgb(P[k]));
  };
  aplicar();
  const barajar = () => {
    const d = disponerOndas(P, (canvas.clientWidth || innerWidth) / (canvas.clientHeight || innerHeight));
    gl.uniform4fv(U('u_w'), d.w); gl.uniform4fv(U('u_f'), d.f); gl.uniform1f(U('u_n'), d.n);
  };
  barajar();

  const s = { t: Math.random() * 60, clock: 0, mx: 0.5, my: 0.3, tmx: 0.5, tmy: 0.3, react: 0, rip: { x: 0.5, y: 0.5, t0: -1e9 } };
  let raf = 0, last = 0, pausado = false, dentro = false;
  const pintar = () => {
    const edad = (performance.now() - s.rip.t0) / 1000;   // mismo reloj que t0
    gl.uniform1f(U('u_time'), s.t);
    gl.uniform1f(U('u_clock'), s.clock);
    gl.uniform2f(U('u_mouse'), s.mx, s.my);
    gl.uniform1f(U('u_react'), s.react);
    gl.uniform3f(U('u_ripple'), s.rip.x, s.rip.y, edad > 0 && edad < P.ripDur ? edad : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const W = canvas.clientWidth || window.innerWidth, H = canvas.clientHeight || window.innerHeight;
    const escala = W * H * dpr * dpr > 2_000_000 ? 0.7 : 1;   // pantallas grandes: algo menos, no se nota
    canvas.width = Math.max(1, Math.round(W * dpr * escala));
    canvas.height = Math.max(1, Math.round(H * dpr * escala));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U('u_res'), canvas.width, canvas.height);
    pintar();
  };
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    if (pausado || document.hidden || op.pausa?.()) { last = now; return; }   // al volver, sin salto de dt
    if (now - last < 1000 / 30) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    s.t += dt * P.speed;
    s.clock = (s.clock + dt) % 3600;
    const k = 1 - Math.exp(-dt * 3);   // todo con suavizado exponencial: nada entra ni sale de golpe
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
    set(p) { P = { ...P, ...p }; aplicar(); pintar(); },
    ripple(cx, cy) {
      if (!ondaPermitida()) return;
      if ((performance.now() - s.rip.t0) / 1000 < P.ripDur * 0.7) return;   // no corta una onda en curso
      const r = canvas.getBoundingClientRect();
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

/** Parámetros guardados por el laboratorio (mismo origen), mezclados con los de serie. */
export function fondoGuardado(): FondoParams {
  let guardado: Partial<FondoParams> = {};
  try { guardado = JSON.parse(localStorage.getItem(FONDO_LS) || '{}'); } catch { /* sin localStorage o JSON roto */ }
  // La forma y el movimiento salen del laboratorio; los colores, siempre del tema de esta visita
  return { ...FONDO_DEFAULTS, ...guardado, ...FONDO_TEMAS[temaActual()] };
}
