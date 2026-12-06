/* Fondo «seda líquida» (WebGL). Fuente única: Hub (wrapped-topo.ts), laboratorio
   (public/fondo-lab.html vía `npm run fondo-lab` → public/fondo-shader.js) y portfolio (copia).

   Referencia: los fondos de pantalla de Miguel (lava, teal, carmesí, cian, azul): tinta/seda plegada,
   sin anillos. Técnica: domain warping encadenado (Íñigo Quílez, «warp»): f(p + k·g(p + k·h(p))) con
   fBm de simplex. El valor se pinta con una rampa de UN tono (casi negro → color → brillo pálido).
   El campo es muy suave, así que se pinta a media resolución y el navegador lo escala. */

export const FONDO_VERT = `attribute vec2 a_pos; void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

export const FONDO_FRAG = `precision highp float;
uniform float u_time;      // deriva (escalada por speed)
uniform float u_clock;     // segundos reales
uniform vec2  u_res;
uniform vec2  u_seed;      // composición distinta en cada visita
uniform vec2  u_mouse;     // 0..1, origen abajo-izquierda
uniform float u_react;     // 0 en móvil
uniform vec3  u_ripple;    // x, y (0..1), edad en s (0 = sin onda)
uniform float u_ripAmp, u_ripAttack, u_ripDur, u_ripSpeed;
uniform float u_scale, u_warp, u_stretch, u_angle, u_contrast, u_dark, u_light, u_sheen;
uniform float u_bands, u_wmin, u_edge, u_flow, u_presence, u_detail;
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
// fBm de 3 octavas con rotación entre octavas (evita artefactos alineados)
float fbm(vec2 p) {
  const mat2 R = mat2(0.8, -0.6, 0.6, 0.8);
  float s = 0.5 * snoise(p); p = R * p * 2.03;
  s += 0.25 * snoise(p); p = R * p * 2.01;
  s += 0.125 * snoise(p);
  return s / 0.875;
}
// Ruido suave: una octava + un poco de la segunda según u_detail (más octavas = picos y grumos)
float suave(vec2 p) {
  const mat2 R = mat2(0.8, -0.6, 0.6, 0.8);
  return mix(snoise(p), 0.7 * snoise(p) + 0.3 * snoise(R * p * 1.9), u_detail);
}
vec3 ramp(float x) {               // 5 paradas de un mismo tono: sombra … brillo
  x = clamp(x, 0.0, 1.0) * 4.0;
  vec3 c = mix(u_c0, u_c1, clamp(x, 0.0, 1.0));
  c = mix(c, u_c2, clamp(x - 1.0, 0.0, 1.0));
  c = mix(c, u_c3, clamp(x - 2.0, 0.0, 1.0));
  return mix(c, u_c4, clamp(x - 3.0, 0.0, 1.0));
}

// Campo plegado (domain warping encadenado) en coordenadas de pantalla p
float campo(vec2 p, float t) {
  // Orientación y estiramiento: las sedas son vetas alargadas, no manchas redondas
  float ca = cos(u_angle), sa = sin(u_angle);
  p = vec2(ca * p.x + sa * p.y, -sa * p.x + ca * p.y);
  p.x /= u_stretch;
  vec2 q = p * u_scale + u_seed;

  // Domain warping encadenado
  vec2 a = vec2(suave(q + t * vec2(0.10, 0.03)),
                suave(q + vec2(5.2, 1.3) - t * vec2(0.04, 0.09)));
  vec2 b = vec2(suave(q + u_warp * a + vec2(1.7, 9.2) + t * 0.05),
                suave(q + u_warp * a + vec2(8.3, 2.8) - t * 0.06));
  return suave(q + u_warp * b);
}

void main() {
  float minRes = min(u_res.x, u_res.y);
  vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / minRes;
  vec2 m = (u_mouse * u_res - 0.5 * u_res) / minRes;
  float t = u_time;

  // Puntero (solo escritorio): arrastra la tinta un poco alrededor
  vec2 dm = p - m;
  p -= u_react * 0.06 * dm * exp(-dot(dm, dm) / 0.05);

  // Onda al tocar: empuja la tinta hacia fuera con entrada y salida suaves (llega a 0 exacto)
  if (u_ripple.z > 0.0 && u_ripple.z < u_ripDur) {
    vec2 rc = (u_ripple.xy * u_res - 0.5 * u_res) / minRes;
    float a = u_ripple.z;
    float env = smoothstep(0.0, u_ripAttack, a); env *= env;
    float rel = 1.0 - smoothstep(u_ripAttack, u_ripDur, a); env *= rel * rel;
    vec2 dv = p - rc; float d = length(dv);
    float front = exp(-pow((d - u_ripSpeed * a) * 3.0, 2.0));
    p -= dv / (d + 0.05) * u_ripAmp * env * front * 0.15;
  }

  float eps = 2.0 / minRes;                 // 2 px: pendiente local por diferencias finitas
  float v = campo(p, t), vx = campo(p + vec2(eps, 0.0), t), vy = campo(p + vec2(0.0, eps), t);
  float grad = length(vec2(vx - v, vy - v)) / eps;

  // Estelas = bandas a lo largo de las curvas de nivel del campo: mitad estela, mitad hueco
  // (mismo ritmo que los anillos). Ancho real de una banda en pantalla = 0,5 / (N · pendiente).
  // Donde quedaría por debajo de u_wmin, estela y hueco confluyen (se funden) en vez de afinarse:
  // así ninguna estela ni ningún hueco baja nunca del mismo grosor mínimo.
  float ancho = 0.5 / (u_bands * max(grad, 1e-4));
  float visible = smoothstep(0.75, 1.0, ancho / u_wmin);          // 0 = confluencia
  float fase = fract(v * u_bands - u_clock * u_flow);
  float onda = 0.5 + 0.5 * cos(6.2831853 * fase);                 // 1 en el centro de la estela
  // Antialias: el borde nunca baja de ~1,5 px de transición (a media resolución se notaría el escalón)
  float aa = 1.5 * 3.14159265 * u_bands * grad / minRes;
  float e = min(max(u_edge, aa), 0.5);
  float estela = smoothstep(0.5 - e, 0.5 + e, onda);
  float x = mix(0.72, estela * mix(0.6, 1.0, onda), visible);     // confluencia: tono medio continuo
  // Presencia: zonas amplias donde las estelas se apagan hacia el fondo (respiro visual)
  float pres = mix(1.0, smoothstep(-0.35, 0.45, snoise(p * 0.6 + u_seed * 0.1 + t * 0.03)), u_presence);
  x *= pres;
  vec3 col = mix(u_bg, ramp(x * u_light), smoothstep(0.0, 0.2, x));
  col = mix(col, u_c4, u_sheen * estela * onda * visible * pres);

  // Legibilidad: oscurece por encima de u_maskY
  float y = gl_FragCoord.y / u_res.y;
  float vis = mix(1.0 - u_mask, 1.0, smoothstep(u_maskY + 0.25, u_maskY - 0.25, y));
  col = mix(u_bg, col, vis);

  col += (hash12(gl_FragCoord.xy + fract(u_clock)) - 0.5) * u_grain;
  gl_FragColor = vec4(col, 1.0);
}`;

export interface FondoParams {
  bands: number; wmin: number; edge: number; flow: number; presence: number; detail: number;
  scale: number; warp: number; stretch: number; angle: number; contrast: number; dark: number; light: number; sheen: number;
  sat: number; speed: number; mask: number; maskY: number; grain: number;
  react: number; ripAmp: number; ripAttack: number; ripDur: number; ripSpeed: number; tactilMovil: boolean;
  bg: string; c0: string; c1: string; c2: string; c3: string; c4: string;
}

/** Paletas sacadas de los fondos de pantalla de Miguel (un tono cada una). Mismas claves que
    :root[data-tema] en styles.css y public/tema.js. */
export const FONDO_TEMAS: Record<string, Pick<FondoParams, 'bg' | 'c0' | 'c1' | 'c2' | 'c3' | 'c4'>> = {
  lava:    { bg: '#140302', c0: '#2a0503', c1: '#6e0f08', c2: '#b02b17', c3: '#e0744c', c4: '#f9cfb0' },
  teal:    { bg: '#031011', c0: '#052021', c1: '#0c4542', c2: '#1d8a83', c3: '#4fd6cc', c4: '#a2fbf2' },
  carmesi: { bg: '#080a07', c0: '#11140f', c1: '#3a1614', c2: '#a8392f', c3: '#e05a51', c4: '#ebe5e3' },
  cian:    { bg: '#020404', c0: '#041110', c1: '#0e3a39', c2: '#2b8a7e', c3: '#4fcdd6', c4: '#84ecf0' },
  azul:    { bg: '#02030f', c0: '#050a30', c1: '#132378', c2: '#2c55c6', c3: '#5c92ee', c4: '#aacbff' },
};
export const temaActual = (): string => {
  const t = typeof document !== 'undefined' ? document.documentElement.dataset['tema'] : undefined;
  return t && t in FONDO_TEMAS ? t : 'azul';
};

export const FONDO_DEFAULTS: FondoParams = {
  bands: 1.5, wmin: 0.07, edge: 0.28, flow: 0.03, presence: 0.35, detail: 0.05,
  scale: 0.3, warp: 0.6, stretch: 1.5, angle: 0.35, contrast: 1.0, dark: 1.2, light: 1.0, sheen: 0.06,
  sat: 0.55, speed: 0.18, mask: 0.72, maskY: 0.5, grain: 0.012,
  react: 0.6, ripAmp: 0.6, ripAttack: 1.2, ripDur: 3.6, ripSpeed: 0.45, tactilMovil: false,
  ...FONDO_TEMAS['azul'],
};

/** Clave de localStorage: el laboratorio guarda aquí y el Hub (mismo origen) la lee al arrancar. */
export const FONDO_LS = 'hub.fondo.seda';

/** '#rrggbb' → [r, g, b] en 0..1 */
function rgb(hex: string): [number, number, number] {
  const m = hex.trim().match(/^#([0-9a-f]{6})$/i);
  if (!m) return [0, 0, 0];
  const n = parseInt(m[1], 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
}

/**
 * Baja la saturación conservando tono y luminosidad: en OKLab escala (a, b) hacia 0 (cartesiano,
 * sin pasar por ángulo de tono, así no hay deriva de matiz). k = 1 deja el color igual.
 */
function sobrio([r, g, b]: [number, number, number], k: number): [number, number, number] {
  const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  const A = (1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s) * k;
  const Bb = (0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s) * k;
  const l2 = (L + 0.3963377774 * A + 0.2158037573 * Bb) ** 3;
  const m2 = (L - 0.1055613458 * A - 0.0638541728 * Bb) ** 3;
  const s2 = (L - 0.0894841775 * A - 1.2914855480 * Bb) ** 3;
  const out = [4.0767416621 * l2 - 3.3077115913 * m2 + 0.2309699292 * s2,
    -1.2684380046 * l2 + 2.6097574011 * m2 - 0.3413193965 * s2,
    -0.0041960863 * l2 - 0.7034186147 * m2 + 1.7076147010 * s2];
  const gam = (v: number) => Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(Math.max(v, 0), 1 / 2.4) - 0.055));
  return [gam(out[0]), gam(out[1]), gam(out[2])];
}

export interface FondoRender {
  /** Nueva composición aleatoria (otra zona del campo). */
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
 * Pinta el fondo en `canvas` (WebGL 1, ~30 fps, a media resolución, pausa con la pestaña oculta).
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
  const U = (n: string) => gl.getUniformLocation(prog, n);

  const tactil = esTactil();
  let P: FondoParams = { ...inicial };
  const ondaPermitida = () => !tactil || P.tactilMovil || !!op.forzarOnda;
  const aplicar = () => {
    const f: (keyof FondoParams)[] = ['bands', 'wmin', 'edge', 'flow', 'presence', 'detail', 'scale', 'warp', 'stretch', 'angle', 'contrast', 'dark', 'light', 'sheen', 'mask', 'maskY', 'grain', 'ripAttack', 'ripDur', 'ripSpeed'];
    for (const k of f) gl.uniform1f(U('u_' + k), P[k] as number);
    gl.uniform1f(U('u_ripAmp'), ondaPermitida() ? P.ripAmp : 0);
    for (const k of ['bg', 'c0', 'c1', 'c2', 'c3', 'c4'] as const) gl.uniform3fv(U('u_' + k), sobrio(rgb(P[k]), P.sat));
  };
  aplicar();
  const barajar = () => gl.uniform2f(U('u_seed'), Math.random() * 40 - 20, Math.random() * 40 - 20);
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
    const W = canvas.clientWidth || window.innerWidth, H = canvas.clientHeight || window.innerHeight;
    // Campo muy blando: media resolución CSS (menos en pantallas grandes); no se aprecia y ahorra GPU
    const escala = W * H > 1_500_000 ? 0.4 : 0.5;
    canvas.width = Math.max(1, Math.round(W * escala));
    canvas.height = Math.max(1, Math.round(H * escala));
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
      // Una onda en curso no se corta: se ignoran toques hasta que esté en la cola
      if ((performance.now() - s.rip.t0) / 1000 < P.ripDur * 0.7) return;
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
