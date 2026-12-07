// BLASI Stage — motor 3D original del hero.
// Principios estudiados (ver docs/investigacion-tecnica-lusion.md), implementación 100 % propia:
//  · Un canvas WebGL fijo detrás del DOM; la escena se ve a través de una máscara SDF de rectángulo
//    redondeado sincronizada con un elemento del DOM (.scene-frame).
//  · "Pigmento líquido": una sola gota de laca borgoña, esfera desplazada en el vertex shader por un
//    campo de flujo propio (dominio deformado + ondas), con normales recalculadas por diferencias
//    finitas. El cursor la atrae y la hace ondular; el color se veta entre borgoña y laca.
//  · "Pigment Paint": campo de velocidad pintado por el cursor (ping-pong a 1/4 de resolución) que
//    distorsiona la escena y deja un velo de pigmento.
//  · Coreografía por etapas que controla la página: la máscara se expande a pantalla completa, la gota
//    gana tamaño y fluidez, gira y tiembla con la velocidad del scroll; luego el Manifiesto la cubre.
// Three.js (MIT) por import map. Sin código, modelos ni texturas de terceros.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/* ---- Perfiles de calidad ----
   detail: subdivisiones de la esfera (indexada: ~10·detail² vértices únicos)
   samples: MSAA del render target · maxDpr: tope de densidad · paint: pintura de pigmento del cursor */
const TIERS = [
  { name: 'low',    detail: 40, samples: 0, maxDpr: 1,    paint: false },
  { name: 'medium', detail: 56, samples: 2, maxDpr: 1.25, paint: true },
  { name: 'high',   detail: 96, samples: 4, maxDpr: 1.5,  paint: true },
];
/** Perfil inicial según el dispositivo; luego se ajusta con el tiempo real de cada frame. */
function initialTier(renderer, isMobile) {
  const gl = renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).toLowerCase();
  if (/swiftshader|llvmpipe|software|basic render/.test(gpu)) return 0;      // sin GPU real
  const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 8;
  const saveData = navigator.connection?.saveData;
  if (saveData || cores <= 4 || mem <= 3) return isMobile ? 0 : 1;
  return isMobile ? 1 : 2;
}

const BRAND = '#641D35';
const IVORY = '#F4EFE6';
const BLUSH = '#E8D6D5';
const LACQUER = '#7D2845'; // borgoña de marca aclarado para que la laca se lea sobre el fondo borgoña

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const damp = (dt, lambda) => 1 - Math.exp(-lambda * dt);

/** Estudio propio para los reflejos: sala borgoña oscura con softboxes blancos y una franja blush.
 *  Sustituye al RoomEnvironment gris, que lavaba la laca. */
function studioEnvironment() {
  const s = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color("#2A0A15"), side: THREE.BackSide }));
  s.add(room);
  const panel = (w, h, color, intensity, pos, look) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(...look); s.add(m);
  };
  panel(6, 3, "#ffffff", 6, [0, 8, 3], [0, 0, 0]);      // softbox cenital
  panel(2, 7, "#ffffff", 3, [8, 1, 4], [0, 0, 0]);      // tira lateral derecha
  panel(2, 8, BLUSH, 2.2, [-8, 0, -2], [0, 0, 0]);     // contraluz blush
  panel(10, 2, "#7D2845", 1.2, [0, -8, 0], [0, 0, 0]); // rebote borgoña desde abajo
  return s;
}

/* ---------------------------------------------------------------- Shaders */
const FULLSCREEN_VERT = /* glsl */`
varying vec2 vUv;
void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const PAINT_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D uPrev;
uniform vec2 uRes;          // resolución de la simulación (px)
uniform vec2 uA, uB;        // segmento del pincel (px de simulación)
uniform vec2 uVel;          // velocidad del puntero (px de simulación por frame)
uniform float uRadius, uStrength, uAdvect;
float sdSegment(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-4),0.0,1.0); return length(pa-ba*h); }
void main(){
  vec2 px = 1.0 / uRes;
  vec4 here = texture2D(uPrev, vUv);
  // Advección semi-lagrangiana: el pigmento viaja con su propia velocidad.
  vec4 c = texture2D(uPrev, vUv - here.xy * px * uAdvect);
  c.xy *= 0.955;          // la velocidad se disipa
  c.z  *= 0.972;          // el pigmento se desvanece despacio
  float d = sdSegment(vUv * uRes, uA, uB);
  float brush = (1.0 - smoothstep(uRadius * 0.15, uRadius, d)) * uStrength;
  c.xy += uVel * brush;
  c.xy = clamp(c.xy, vec2(-40.0), vec2(40.0));
  c.z = min(1.0, c.z + brush * 0.35);
  gl_FragColor = c;
}`;

const COMPOSITE_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D uScene, uPaint;
uniform vec2 uRes;       // px del drawing buffer
uniform vec4 uRect;      // x, y (origen abajo-izquierda), w, h en px
uniform float uRadius;   // radio de esquina (px)
uniform float uTime, uDistort, uVignette, uPaintOn;
uniform vec3 uVeil;      // color del velo de pigmento (lineal)
uniform vec3 uBg;        // borgoña de marca (lineal): se fija exacto para que no haya costura con el CSS
float sdRoundRect(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 frag = vUv * uRes;
  vec2 c = uRect.xy + uRect.zw * 0.5;
  float sd = sdRoundRect(frag - c, uRect.zw * 0.5, uRadius);
  float mask = 1.0 - smoothstep(-0.75, 0.75, sd);
  if (mask <= 0.0) { gl_FragColor = vec4(0.0); return; }

  vec4 paint = texture2D(uPaint, vUv) * uPaintOn;
  vec2 off = paint.xy / uRes * uDistort;
  float ca = clamp(length(paint.xy) * 0.015, 0.0, 0.6);
  vec3 col;
  col.r = texture2D(uScene, vUv - off * (1.0 + ca)).r;
  col.g = texture2D(uScene, vUv - off).g;
  col.b = texture2D(uScene, vUv - off * (1.0 - ca)).b;
  col = mix(col, uVeil, clamp(paint.z, 0.0, 1.0) * 0.05);

  // Píxeles de fondo: se fijan al borgoña exacto (la precisión del render target y el dither lo desplazaban).
  float onPiece = smoothstep(0.0008, 0.004, distance(col, uBg));
  col = mix(uBg, col, onPiece);

  vec2 rp = (frag - uRect.xy) / uRect.zw - 0.5;
  col *= 1.0 - dot(rp, rp) * 0.28 * uVignette;

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (hash(frag + fract(uTime) * 61.0) - 0.5) / 255.0 * max(onPiece, uVignette); // dither anti-banding (no en el fondo plano)
  gl_FragColor = vec4(gl_FragColor.rgb * mask, mask);
}`;

/* ---- Gota de pigmento: fragmentos inyectados en MeshPhysicalMaterial ---- */
const DROP_VERT_HEAD = /* glsl */`
uniform float uTime, uAmp, uPull, uWob, uMorph;
uniform vec3 uPtr;           // dirección del cursor en espacio objeto
uniform vec3 uVel;           // velocidad de la gota en espacio objeto (inercia líquida)
uniform vec4 uRipple;        // xyz = punto de contacto (dirección), w = edad de la onda (s)
varying float vFlow;
varying float vCase;
float flowField(vec3 d){
  float t = uTime;
  vec3 q = d * 1.05;
  q += 0.32 * vec3(sin(q.y * 1.6 + t * 0.50), sin(q.z * 1.4 + t * 0.42), sin(q.x * 1.7 + t * 0.47)); // dominio deformado
  float f = sin(q.x * 1.9 + t * 0.6) * sin(q.y * 1.7 - t * 0.45) * sin(q.z * 1.6 + t * 0.4);
  f += 0.25 * sin(dot(q, vec3(2.3, -1.9, 1.7)) + t * 0.8);
  return f;
}
// ondulación fina: tensión superficial viva (segunda octava, más rápida y de poca amplitud)
float detail(vec3 d){
  float t = uTime;
  return sin(d.x * 5.3 + t * 1.7 + sin(d.y * 4.1 - t * 1.3)) * sin(d.z * 4.7 - t * 1.5 + sin(d.x * 3.9 + t));
}
// Labial completo = bala + estuche. Cada pieza es convexa y contiene el centro, así que su unión es
// "estrellada" desde el centro: para cada dirección d la superficie está a max(t_bala, t_estuche),
// donde t es la intersección rayo-semiespacios de cada pieza (suavizada para redondear aristas).
float smin3(float a, float b, float c, float k){ return -k * log(exp(-a / k) + exp(-b / k) + exp(-c / k)); }
float bulletT(vec3 d){
  const float R = 0.44, BOTTOM = 0.1;
  vec3 n = normalize(vec3(0.8, 1.0, 0.0));
  float c = dot(n, vec3(-R, 1.05, 0.0));   // corte diagonal: punta alta en -x
  float rxz = length(d.xz);
  float tc = rxz > 1e-4 ? min(R / rxz, 50.0) : 50.0;
  float tb = d.y < -1e-4 ? min(BOTTOM / -d.y, 50.0) : 50.0;
  float nd = dot(n, d);
  float ts = nd > 1e-4 ? min(c / nd, 50.0) : 50.0;
  return smin3(tc, tb, ts, 0.028);
}
float caseT(vec3 d){
  const float R = 0.56, BOTTOM = 1.3, TOP = 0.05;
  float rxz = length(d.xz);
  float tc = rxz > 1e-4 ? min(R / rxz, 50.0) : 50.0;
  float tb = d.y < -1e-4 ? min(BOTTOM / -d.y, 50.0) : 50.0;
  float tt = d.y > 1e-4 ? min(TOP / d.y, 50.0) : 50.0;
  return smin3(tc, tb, tt, 0.02);
}
float lipstickR(vec3 d){ return max(bulletT(d), caseT(d)); }
vec3 dropPoint(vec3 d){
  float k = max(dot(d, uPtr), 0.0);
  float pull = pow(k, 7.0) * uPull;                                   // la laca se estira hacia el cursor
  float wob = sin(dot(d, vec3(3.6, 2.8, 2.2)) - uTime * 6.0) * uWob;    // temblor tras un gesto rápido
  // inercia: se alarga en la dirección del movimiento y deja una cola detrás
  float sp = length(uVel);
  vec3 vd = sp > 1e-4 ? uVel / sp : vec3(0.0);
  float ahead = dot(d, vd);
  float stretch = sp * (0.55 * ahead * ahead + 0.5 * pow(max(-ahead, 0.0), 3.0));
  // onda que viaja desde el punto de contacto y se apaga
  float ang = acos(clamp(dot(d, uRipple.xyz), -1.0, 1.0));
  float age = uRipple.w;
  float ring = sin(ang * 7.0 - age * 8.0) * exp(-age * 1.6) * exp(-pow(ang - age * 1.4, 2.0) * 3.0);
  float liquid = 1.0 + flowField(d) * uAmp + detail(d) * 0.018;
  // pigmento → labial: la gota toma la forma de la bala; queda un leve temblor líquido en la superficie
  float base = mix(liquid, lipstickR(d) * (1.0 + detail(d) * 0.006), uMorph);
  float live = 1.0 - 0.75 * uMorph;
  return d * (base + (pull + wob * 0.03 + stretch + ring * 0.03) * live);
}`;
const DROP_VERT_NORMAL = /* glsl */`
vec3 dN = normalize(normal);
vec3 dT = normalize(cross(dN, abs(dN.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
vec3 dB = normalize(cross(dN, dT));
vec3 dP = dropPoint(dN);
vec3 dPT = dropPoint(normalize(dN + dT * 0.012));
vec3 dPB = dropPoint(normalize(dN + dB * 0.012));
vec3 objectNormal = normalize(cross(dPT - dP, dPB - dP));
vFlow = flowField(dN * 1.3 + 0.7);
vCase = smoothstep(-0.004, 0.004, caseT(dN) - bulletT(dN));
#ifdef USE_TANGENT
  vec3 objectTangent = vec3(tangent.xyz);
#endif`;
const DROP_FRAG_HEAD = /* glsl */`
uniform vec3 uColA, uColB, uColC, uColCase;
uniform float uMorph;
varying float vFlow;
varying float vCase;`;
const DROP_FRAG_COLOR = /* glsl */`
#include <color_fragment>
// vetas de pigmento: borgoña de marca ↔ laca, sin líneas ni acentos
diffuseColor.rgb = mix(uColA, uColB, smoothstep(-0.6, 0.9, vFlow));
// el estuche del labial se vuelve marfil a medida que el pigmento toma forma
diffuseColor.rgb = mix(diffuseColor.rgb, uColCase, vCase * smoothstep(0.55, 1.0, uMorph));`;

/* ---------------------------------------------------------------- Stage */
export function createStage(canvasHost, { reducedMotion = false, isMobile = false, forceTier = null, onFrame = null, onContextLost = null, onContextRestored = null } = {}) {
  const probe = document.createElement('canvas');
  if (!probe.getContext('webgl2')) return null;

  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NoToneMapping; // el tone mapping oscurecía el borgoña de marca (#641D35); se controla con la intensidad de luces
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvasHost.appendChild(canvas);

  const floatOK = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  const forced = TIERS.findIndex((t) => t.name === forceTier); // prueba manual: ?calidad=low|medium|high
  let tierIdx = forced >= 0 ? forced : initialTier(renderer, isMobile);
  let tier = TIERS[tierIdx];


  /* ---- Escena ---- */
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BRAND);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = studioEnvironment();
  const env = pmrem.fromScene(envScene, 0.04).texture;
  envScene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  scene.environment = env;
  scene.environmentIntensity = 1.0;
  const key = new THREE.DirectionalLight("#ffffff", 1.6); key.position.set(4, 6, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(BLUSH, 1.4); rim.position.set(-6, 2, -4); scene.add(rim);
  
  const dropU = {
    uTime: { value: 0 }, uAmp: { value: 0.16 }, uPull: { value: 0 }, uMorph: { value: 0 }, uWob: { value: 0 }, uPtr: { value: new THREE.Vector3(0, 0, 1) },
    uVel: { value: new THREE.Vector3() }, uRipple: { value: new THREE.Vector4(0, 0, 1, 99) },
    uColA: { value: new THREE.Color(BRAND) }, uColB: { value: new THREE.Color(LACQUER) }, uColC: { value: new THREE.Color(BLUSH) }, uColCase: { value: new THREE.Color(IVORY) },
  };
  const dropMat = new THREE.MeshPhysicalMaterial({
    color: LACQUER, roughness: 0.5, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, specularIntensity: 0.35,
  });
  dropMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, dropU);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${DROP_VERT_HEAD}`)
      .replace('#include <beginnormal_vertex>', DROP_VERT_NORMAL)
      .replace('#include <begin_vertex>', 'vec3 transformed = dP;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${DROP_FRAG_HEAD}`)
      .replace('#include <color_fragment>', DROP_FRAG_COLOR);
  };
  // Esfera unitaria subdividida: la forma la da el shader (position === normal).
  // IcosahedronGeometry no está indexada (cada triángulo repite sus vértices: con detail 96 eran
  // 553 000 vértices, y cada uno evalúa el campo de flujo tres veces). Al fusionar los vértices
  // compartidos la GPU reutiliza el resultado del vertex shader: misma forma, ~6× menos trabajo.
  const sphere = (detail) => {
    const geo = new THREE.IcosahedronGeometry(1, detail);
    geo.deleteAttribute('uv');
    const merged = mergeVertices(geo, 1e-5);
    geo.dispose();
    return merged;
  };
  let dropGeo = sphere(tier.detail);
  const drop = new THREE.Mesh(dropGeo, dropMat);
  drop.frustumCulled = false;
  scene.add(drop);

  /* ---- Render targets ---- */
  let W = 1, H = 1, dpr = 1;
  const makeSceneRT = (samples) => new THREE.WebGLRenderTarget(1, 1, { samples, type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace, depthBuffer: true });
  let sceneRT = makeSceneRT(tier.samples);
  const paintOpts = { type: floatOK ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  let paintA = new THREE.WebGLRenderTarget(1, 1, paintOpts);
  let paintB = new THREE.WebGLRenderTarget(1, 1, paintOpts);
  let paintEnabled = floatOK && !reducedMotion && tier.paint;

  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const paintMat = new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERT, fragmentShader: PAINT_FRAG, depthTest: false, depthWrite: false,
    uniforms: { uPrev: { value: null }, uRes: { value: new THREE.Vector2() }, uA: { value: new THREE.Vector2(-999, -999) }, uB: { value: new THREE.Vector2(-999, -999) },
      uVel: { value: new THREE.Vector2() }, uRadius: { value: 30 }, uStrength: { value: 0 }, uAdvect: { value: 1.0 } },
  });
  const paintScene = new THREE.Scene(); paintScene.add(new THREE.Mesh(tri, paintMat));

  const veil = new THREE.Color(BLUSH); // ya en lineal al construir THREE.Color
  const compMat = new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERT, fragmentShader: COMPOSITE_FRAG, depthTest: false, depthWrite: false, toneMapped: true,
    uniforms: { uScene: { value: sceneRT.texture }, uPaint: { value: paintA.texture }, uRes: { value: new THREE.Vector2() },
      uRect: { value: new THREE.Vector4() }, uRadius: { value: 24 }, uTime: { value: 0 }, uDistort: { value: 1.6 }, uVignette: { value: 1 }, uPaintOn: { value: paintEnabled ? 1 : 0 },
      uVeil: { value: new THREE.Vector3(veil.r, veil.g, veil.b) },
      uBg: { value: new THREE.Vector3(scene.background.r, scene.background.g, scene.background.b) } },
  });
  const compScene = new THREE.Scene(); compScene.add(new THREE.Mesh(tri, compMat));

  function resize() {
    W = canvasHost.clientWidth; H = canvasHost.clientHeight;
    if (W === 0 || H === 0) return;
    // DPR según el perfil (≤ 1.5) y tope de 2560×1440 píxeles
    const maxDpr = Math.min(tier.maxDpr, isMobile ? 1.25 : 1.5);
    dpr = Math.min(devicePixelRatio || 1, maxDpr, Math.sqrt((2560 * 1440) / (W * H)));
    dpr *= quality;
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    const bw = Math.round(W * dpr), bh = Math.round(H * dpr);
    sceneRT.setSize(bw, bh);
    const pw = Math.max(1, Math.round(bw / 4)), ph = Math.max(1, Math.round(bh / 4));
    paintA.setSize(pw, ph); paintB.setSize(pw, ph);
    paintMat.uniforms.uRes.value.set(pw, ph);
    compMat.uniforms.uRes.value.set(bw, bh);
    camera.aspect = W / H;
  }
  let quality = 1;
  resize();

  /** Cambia de perfil en caliente (geometría, MSAA, pintura) sin reconstruir la escena. */
  function applyTier(i) {
    tierIdx = i; tier = TIERS[i];
    const oldGeo = dropGeo; dropGeo = sphere(tier.detail); drop.geometry = dropGeo; oldGeo.dispose();
    if (sceneRT.samples !== tier.samples) {
      const old = sceneRT; sceneRT = makeSceneRT(tier.samples); compMat.uniforms.uScene.value = sceneRT.texture; old.dispose();
    }
    paintEnabled = floatOK && !reducedMotion && tier.paint;
    compMat.uniforms.uPaintOn.value = paintEnabled ? 1 : 0;
    quality = 1; resize();
    html.dataset.stageTier = tier.name;
  }
  const html = document.documentElement;
  html.dataset.stageTier = tier.name;


  /* ---- Entrada ---- */
  const ptr = { x: -1, y: -1, px: -1, py: -1, has: false, ndc: new THREE.Vector2(), world: new THREE.Vector3(), prevWorld: new THREE.Vector3(), wvel: new THREE.Vector3() };
  const onMove = (e) => { ptr.x = e.clientX; ptr.y = e.clientY; if (!ptr.has) { ptr.px = ptr.x; ptr.py = ptr.y; } ptr.has = true; };
  const onLeave = () => { ptr.has = false; };
  if (!reducedMotion) { addEventListener('pointermove', onMove, { passive: true }); document.addEventListener('pointerleave', onLeave); }

  /* ---- Coreografía (la controla la página) ---- */
  const state = {
    rect: { x: 0, y: 0, w: 1, h: 1, r: 24 },  // en px CSS, origen arriba-izquierda (viewport)
    dolly: 0, organize: 0, visible: true, shiftY: 0, shiftX: 0,      // organize = 0 gota en el marco → 1 gota protagonista
  };
  const smoothState = { dolly: 0, organize: 0, shiftY: 0, shiftX: 0 };

  /* ---- Gota: orientación, atracción del cursor, temblor ---- */
  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const Y = new THREE.Vector3(0, 1, 0);
  const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), lookQ = new THREE.Quaternion(), tmpE = new THREE.Euler();
  let time = 0, spinY = 0, pull = 0, wob = 0, scrollKick = 0, wasInside = false;
  const dvel = new THREE.Vector2(), ripple = new THREE.Vector4(0, 0, 1, 99);

  function updateDrop(dt) {
    const flood = smooth(0, 1, smoothState.organize);
    const s = 1 + flood * 0.12;             // la gota gana presencia a pantalla completa
    drop.scale.setScalar(s);
    dropU.uAmp.value = 0.16;
    const morph = smooth(0.05, 0.55, smoothState.organize); // pigmento → labial
    dropU.uMorph.value = morph;

    const live = ptr.has && !reducedMotion;
    // inercia: la gota persigue un poco al cursor con un resorte amortiguado (masa líquida)
    const follow = 0.22 * (1 - flood);
    const tx = live ? THREE.MathUtils.clamp(ptr.world.x, -2.5, 2.5) * follow : 0;
    const ty = live ? THREE.MathUtils.clamp(ptr.world.y, -2.5, 2.5) * follow : 0;
    dvel.x += ((tx - drop.position.x) * 26 - dvel.x * 7) * dt;
    dvel.y += ((ty - drop.position.y) * 26 - dvel.y * 7) * dt;
    drop.position.x += dvel.x * dt; drop.position.y += dvel.y * dt;

    // giro lento perpetuo + inclinación hacia el cursor (resorte)
    spinY += dt * 0.16 + scrollKick * 2.5;
    scrollKick = 0;
    const px = live ? ptr.ndc.x : 0, py = live ? ptr.ndc.y : 0;
    // como labial: erguido con una leve inclinación editorial; el corte diagonal gira despacio
    lookQ.setFromEuler(tmpE.set(-py * 0.35 * (1 - morph * 0.6), spinY + px * 0.45, -0.18 * morph));
    drop.quaternion.slerp(lookQ, damp(dt, 3));
    tmpQ.copy(drop.quaternion).invert();

    // velocidad en espacio objeto → estiramiento y cola
    tmpV.set(dvel.x, dvel.y, 0).multiplyScalar(0.09).clampLength(0, 0.32).applyQuaternion(tmpQ);
    dropU.uVel.value.lerp(tmpV, damp(dt, 10));

    // atracción: más fuerte cuanto más cerca está el cursor del borde de la gota
    let targetPull = 0, inside = false;
    if (live) {
      const lx = ptr.world.x - drop.position.x, ly = ptr.world.y - drop.position.y;
      const dist = Math.hypot(lx, ly);
      inside = dist < s * 1.05;
      targetPull = 0.2 * (1 - smooth(s * 0.6, s * 2.2, dist)) * (1 - flood);
      tmpV.set(lx, ly, s * 0.9).normalize().applyQuaternion(tmpQ);
      dropU.uPtr.value.copy(tmpV);
      wob = Math.min(1, wob + ptr.wvel.length() * 0.9);
      // al entrar en la gota (o con un gesto rápido sobre ella) nace una onda desde ese punto
      const speed = ptr.wvel.length();
      if ((inside && !wasInside) || (inside && speed > 0.25 && ripple.w > 0.6)) triggerRipple(tmpV);
    }
    wasInside = inside;
    ripple.w += dt;
    dropU.uRipple.value.copy(ripple);
    pull += (targetPull - pull) * damp(dt, 5);
    wob *= Math.exp(-2.2 * dt);
    dropU.uPull.value = pull;
    dropU.uWob.value = wob;
    dropU.uTime.value = time;
  }
  function triggerRipple(dirObj) { ripple.set(dirObj.x, dirObj.y, dirObj.z, 0); }
  const onDown = () => {
    if (!ptr.has || reducedMotion) return;
    tmpV.set(ptr.world.x - drop.position.x, ptr.world.y - drop.position.y, drop.scale.x * 0.9).normalize()
      .applyQuaternion(tmpQ.copy(drop.quaternion).invert());
    triggerRipple(tmpV); wob = Math.min(1, wob + 0.5);
  };
  if (!reducedMotion) addEventListener('pointerdown', onDown, { passive: true });

  /* ---- Cámara alineada a la caja del DOM ---- */
  function updateCamera() {
    const r = state.rect;
    // Encuadre sobre la parte VISIBLE del marco: en el primer pantallazo el marco asoma bajo el
    // titular y la gota se centra en lo que se ve; al hacer scroll el centro vuelve al del marco.
    const vTop = Math.max(r.y, 0), vBot = Math.min(r.y + r.h, H);
    const vis = { x: r.x, y: vTop, w: r.w, h: Math.max(vBot - vTop, Math.min(r.h, H) * 0.55) };
    const rectMin = Math.max(1, Math.min(vis.w, vis.h * 1.15));
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dropR = 1.3 + 0.45 * dropU.uMorph.value; // radio aparente (el labial es más alto que la gota)
    const fill = 0.46 - 0.15 * Math.min(1, Math.max(0, (r.h / H - 0.6) / 0.4));
    let dist = (dropR * (H / 2)) / (fill * rectMin * tan);
    dist = THREE.MathUtils.clamp(dist, 4.5, 40);
    dist *= 1 - 0.12 * smoothState.dolly;
    const px = ptr.has && !reducedMotion ? ptr.ndc.x : 0, py = ptr.has && !reducedMotion ? ptr.ndc.y : 0;
    camera.position.set(px * 0.25, py * 0.18, dist);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    // desplaza el centro óptico al centro de la caja del DOM
    const cx = ((vis.x + vis.w / 2 + smoothState.shiftX) / W) * 2 - 1;
    const cy = -(((vis.y + vis.h / 2 + smoothState.shiftY) / H) * 2 - 1); // shiftY: deja sitio al pop-up en móvil
    camera.projectionMatrix.elements[8] = -cx; // ndc.x se desplaza en -P[8]
    camera.projectionMatrix.elements[9] = -cy;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  /* ---- Pintura del cursor ---- */
  function paint() {
    if (!paintEnabled) return;
    const sx = paintMat.uniforms.uRes.value.x / W, sy = paintMat.uniforms.uRes.value.y / H;
    const ax = ptr.px * sx, ay = (H - ptr.py) * sy, bx = ptr.x * sx, by = (H - ptr.y) * sy;
    const vx = bx - ax, vy = by - ay;
    const speed = Math.hypot(vx, vy);
    paintMat.uniforms.uA.value.set(ax, ay);
    paintMat.uniforms.uB.value.set(bx, by);
    paintMat.uniforms.uVel.value.set(vx, vy);
    paintMat.uniforms.uRadius.value = Math.max(10, Math.min(46, 8 + speed * 2.2)) * (paintMat.uniforms.uRes.value.x / 480);
    paintMat.uniforms.uStrength.value = ptr.has ? Math.min(1, speed * 0.25) : 0;
    paintMat.uniforms.uPrev.value = paintA.texture;
    renderer.setRenderTarget(paintB);
    renderer.render(paintScene, orthoCam);
    [paintA, paintB] = [paintB, paintA];
    compMat.uniforms.uPaint.value = paintA.texture;
    ptr.px = ptr.x; ptr.py = ptr.y;
  }

  /* ---- Bucle ---- */
  let raf = 0, last = performance.now(), running = true, lost = false;
  function frame(dt) {
    time += dt;
    smoothState.dolly += (state.dolly - smoothState.dolly) * damp(dt, 6);
    smoothState.organize += (state.organize - smoothState.organize) * damp(dt, 5);
    smoothState.shiftY += (state.shiftY - smoothState.shiftY) * damp(dt, 4);
    smoothState.shiftX += (state.shiftX - smoothState.shiftX) * damp(dt, 4);

    updateCamera();
    // puntero en NDC/mundo
    if (ptr.has) {
      ptr.ndc.set((ptr.x / W) * 2 - 1, -(ptr.y / H) * 2 + 1);
      raycaster.setFromCamera(ptr.ndc, camera);
      if (raycaster.ray.intersectPlane(plane, ptr.world)) {
        ptr.wvel.subVectors(ptr.world, ptr.prevWorld).clampLength(0, 0.6);
        ptr.prevWorld.copy(ptr.world);
      }
    } else ptr.wvel.set(0, 0, 0);

    updateDrop(reducedMotion ? 0 : dt);

    renderer.setRenderTarget(sceneRT);
    renderer.render(scene, camera);
    paint();

    // máscara en px del drawing buffer (origen abajo-izquierda)
    const r = state.rect;
    compMat.uniforms.uRect.value.set(r.x * dpr, (H - r.y - r.h) * dpr, r.w * dpr, r.h * dpr);
    compMat.uniforms.uRadius.value = r.r * dpr;
    compMat.uniforms.uVignette.value = 1 - Math.min(1, Math.max(0, (r.h / H - 0.7) / 0.3)); // sin viñeta a pantalla completa
    compMat.uniforms.uTime.value = time;
    renderer.setRenderTarget(null);
    renderer.render(compScene, orthoCam);
  }

  // Calidad adaptativa con el tiempo real de los frames (ventanas de 90 frames):
  //  · lento (media > 22 ms, < ~45 fps): primero baja la resolución, luego el perfil
  //  · muy holgado (< 12 ms) durante varias ventanas: sube un perfil, hasta el inicial como máximo
  const startTier = tierIdx;
  let winT = 0, winN = 0, fastWins = 0, settle = 0;
  function adapt(dtMs) {
    if (forced >= 0) return;                         // perfil fijado a mano: no se adapta
    if (settle > 0) { settle--; return; }           // tras un cambio, deja que se estabilice
    if (dtMs > 100) return;                          // pestaña recién reactivada: no cuenta
    winT += dtMs; winN++;
    if (winN < 90) return;
    const avg = winT / winN; winT = 0; winN = 0;
    if (avg > 22) {
      fastWins = 0;
      if (quality > 0.75) { quality *= 0.85; resize(); }
      else if (tierIdx > 0) applyTier(tierIdx - 1);
      settle = 30;
    } else if (avg < 12 && tierIdx < startTier) {
      if (++fastWins >= 4) { fastWins = 0; applyTier(tierIdx + 1); settle = 30; }
    } else fastWins = 0;
  }

  function tick(now) {
    raf = -1;                          // "en curso": start() no programa un segundo bucle
    if (!running || lost) { raf = 0; return; }
    const dtMs = now - last;
    const dt = Math.min(dtMs / 1000, 0.05);
    last = now;
    onFrame?.();                       // la página fija rect/organize con el scroll de ESTE frame
    if (!state.visible || document.hidden) { raf = 0; return; } // fuera de vista: el bucle se detiene por completo
    frame(dt);
    adapt(dtMs);
    raf = requestAnimationFrame(tick);
  }
  // Con movimiento reducido no hay bucle: se dibuja una vez cuando algo cambia.
  let pending = 0;
  function requestStill() { if (!pending && !lost) pending = requestAnimationFrame(() => { pending = 0; if (state.visible) frame(0); }); }
  function start() {
    if (reducedMotion) { requestStill(); return; }
    if (!raf && running && !lost && state.visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  const onVis = () => { if (!document.hidden) start(); };
  document.addEventListener('visibilitychange', onVis);
  let rw = 0, rh = 0;
  const ro = new ResizeObserver(() => {
    if (canvasHost.clientWidth === rw && canvasHost.clientHeight === rh) return;
    rw = canvasHost.clientWidth; rh = canvasHost.clientHeight;
    resize(); if (reducedMotion) requestStill();
  });
  ro.observe(canvasHost);

  // Pérdida y recuperación del contexto WebGL (GPU reiniciada, memoria, pestaña en segundo plano en iOS)
  let contextWasLost = false;
  const onLost = (e) => { e.preventDefault(); lost = true; contextWasLost = true; if (raf > 0) cancelAnimationFrame(raf); raf = 0; onContextLost?.(); };
  const onRestored = () => { lost = false; onContextRestored?.(); };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  if (reducedMotion) time = 2.0; // pose estática con algo de forma
  start();

  return {
    /** Actualiza la coreografía. rect en px CSS del viewport. */
    set({ rect, dolly, organize, visible, shiftY, shiftX }) {
      if (shiftY !== undefined) state.shiftY = shiftY;
      if (shiftX !== undefined) state.shiftX = shiftX;
      if (rect) Object.assign(state.rect, rect);
      if (dolly !== undefined) state.dolly = dolly;
      if (organize !== undefined) {
        // la velocidad del scroll sacude la laca (sin secuestrar el scroll: solo lo lee)
        const d = organize - state.organize;
        scrollKick += d; wob = Math.min(1, wob + Math.abs(d) * 6);
        state.organize = organize;
      }
      if (visible !== undefined) { const was = state.visible; state.visible = visible; if (visible && !was) start(); }
      if (reducedMotion) { smoothState.dolly = state.dolly; smoothState.organize = state.organize; smoothState.shiftY = state.shiftY; smoothState.shiftX = state.shiftX; requestStill(); }
    },
    /** true mientras el bucle de render está activo (la página no necesita su propio rAF). */
    get running() { return raf !== 0; },
    get tier() { return tier.name; },
    dispose() {
      running = false; if (raf > 0) cancelAnimationFrame(raf); cancelAnimationFrame(pending); raf = 0; ro.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', onRestored);
      removeEventListener('pointermove', onMove); removeEventListener('pointerdown', onDown); document.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVis);
      // tras perder el contexto, los recursos GL ya no existen: solo se retira el canvas
      if (!contextWasLost) {
        [sceneRT, paintA, paintB].forEach((t) => t.dispose());
        [dropGeo, tri].forEach((g) => g.dispose());
        dropMat.dispose(); paintMat.dispose(); compMat.dispose();
        env.dispose(); pmrem.dispose(); renderer.dispose();
      }
      canvas.remove();
    },
  };
}
