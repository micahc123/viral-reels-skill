// toon3d engine for the viral-reels "ricks" style (MIT).
// Flat 2D cartoon people (drawn on canvases) standing in a painted, ink-outlined three.js world,
// filmed by gliding cameras. Everything is a pure function of time, so HyperFrames can render any frame.
//
// A reel's story.js does:   import { R } from "./_toon/engine.js";
//   R.place("street", "town", { light: "day" });         build a set
//   R.shot("hook", { place: "street", cam: [...], cast: [...] });   film one scene id from reel.json
// The page then calls start(). See the skill's docs/api.md for every option.
import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { InkPass, NOINK, noInkFallback } from "./ink.js";
import { LensBlur } from "./lensblur.js";
import { GradeEffect, gradeFor } from "./grade.js";
import { LIGHTS, LOOK } from "./lights.js";
import { TONE, CHAR, untone } from "./shade.js";
import * as T from "./toon.js";
import { cardShade, blobMaterial, CARD_K } from "./cardshade.js";
import { cloudHD } from "./paint.js";
import { SETS, PROPS, M } from "./sets.js";

export const FPS = 30;
const WIDTH = 1080, HEIGHT = 1920, SLOT = 600, D2R = Math.PI / 180;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smoother = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
const backOut = (t) => { t = clamp(t, 0, 1) - 1; const s = 2.2; return t * t * ((s + 1) * t + s) + 1; };
const hh = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const q = (v, n = 100) => Math.round(v * n) / n;
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

const WORDS = window.WORDS || [], SCENES = window.SCENES || [], DUR = window.D || 10;
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9'%$.-]/g, "");
/** W("word", from) -> start time (s) of the first spoken word that begins with "word", at or after `from` */
export const W = (txt, from = 0) => {
  const k = norm(txt), w = WORDS.find(([x, t]) => t >= from - 0.001 && norm(x).startsWith(k));
  if (!w) { console.warn(`W(): no spoken word "${txt}" after ${from.toFixed(2)} s`); return from; }
  return w[1];
};

// ---------------- renderer + post ----------------
const canvas = document.getElementById("toon");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, depth: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setPixelRatio(1);
renderer.setSize(WIDTH, HEIGHT, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const root = new THREE.Group();
scene.add(root);
const cam = new THREE.PerspectiveCamera(40, WIDTH / HEIGHT, 0.2, 1500);
cam.layers.enable(NOINK);

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w, h) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
let INK_OPTS = { widthNear: 6.4, widthFar: 4.2 };
const fx = {
  ink: new InkPass(scene, cam, INK_OPTS),
  lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
  bloom: makeBloom(),
  tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
  grade: new GradeEffect({ ky: [0, 0.1, 0.28, 0.6, 0.835, 0.945, 1], sat: [1, 1, 1], tintS: [0, 0], tintM: [0, 0], tintH: [0, 0], vig: [0, 0.5] }),
};
const composer = new EffectComposer(renderer, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
composer.addPass(new RenderPass(scene, cam));
composer.addPass(fx.ink);
composer.addPass(new EffectPass(cam, fx.lens.pre));
composer.addPass(new EffectPass(cam, fx.lens.main));
composer.addPass(new EffectPass(cam, fx.bloom));
composer.addPass(new EffectPass(cam, fx.tone, fx.grade));
composer.setSize(WIDTH, HEIGHT, false);

// ---------------- sky, sun, clouds, fog ----------------
const skyMat = new THREE.ShaderMaterial({
  uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
  vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
    void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
      vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
      c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c, 1.0); }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), skyMat);
sky.renderOrder = -1; sky.frustumCulled = false; sky.layers.set(NOINK); scene.add(sky);
const hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 0.5);
const sun = new THREE.DirectionalLight("#fff0d6", 2.6);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
scene.add(hemi, sun, sun.target);
const fog = new THREE.Fog("#b8d0ec", 25, 300);
const discTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "#fff"); gr.addColorStop(0.55, "#fff"); gr.addColorStop(0.62, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex, color: new THREE.Color(6, 4.4, 2.4), fog: false, depthWrite: false, transparent: true }));
sunDisc.renderOrder = -0.5; sunDisc.layers.set(NOINK); sunDisc.frustumCulled = false; scene.add(sunDisc);
const clouds = [];
const cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
for (let i = 0; i < 10; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
  const w = 140 + (i % 4) * 35; m.scale.set(w, w * 0.45, 1); m.layers.set(NOINK); m.renderOrder = -0.8; m.frustumCulled = false;
  m.userData.a = (i / 10) * Math.PI * 2 + 0.3; m.userData.d = 640 + (i % 3) * 70; m.userData.y = 95 + (i % 5) * 32;
  clouds.push(m); scene.add(m);
}

// ---------------- places (sets) ----------------
const places = new Map();
let slotN = 0;
export const R = {
  THREE, W, T, M, PROPS, FPS,
  get duration() { return DUR; },
  /** build a set. kind: town | field | river | room | stage | empty. Returns the place (use .add(kind, opts) for props). */
  place(name, kind = "town", opts = {}) {
    if (!SETS[kind]) throw new Error(`R.place: unknown set "${kind}" (sets: ${Object.keys(SETS).join(", ")})`);
    const g = new THREE.Group(); g.name = name; g.position.x = slotN++ * SLOT; g.visible = false; root.add(g);
    const P = { name, kind, group: g, opts, light: opts.light || "day", sky: kind !== "room" && kind !== "stage", fogFar: opts.fogFar,
      add(k, o = {}) { if (!PROPS[k]) throw new Error(`R.place(...).add: unknown prop "${k}" (props: ${Object.keys(PROPS).join(", ")})`); PROPS[k](g, o); return P; },
      custom(fn) { fn(g, { THREE, M, PROPS }); return P; } };
    SETS[kind](g, opts, P);
    places.set(name, P);
    return P;
  },
  /** a look (outfit) for T.bodyFront: { jacket, pants, boots, skin, hat: tophat|cap|hair|bonnet|shako|null, hair, cap, dress, moustache, build: adult|stout|kid, buttons, belt, sash } */
  look(o) { return { jacket: "#3f6fb5", pants: "#3b3f52", boots: "#4a3426", skin: T.SKINS[0], ...o }; },
  /** ready-made townsfolk look number i (0, 1, 2 ...) */
  folk(i) { return T.townsfolk(i); },
  shot(id, spec) { shots.push({ id, spec }); return R; },
  /** run fn(t, ctx) every frame (animate custom props). ctx = { shot, place, cam, THREE } */
  onFrame(fn) { hooks.push(fn); return R; },
  /** tune the world ink: { widthNear, widthFar, color } */
  ink(o) { INK_OPTS = { ...INK_OPTS, ...o }; fx.ink.set(o); return R; },
};
const hooks = [];
const shots = [];

// ---------------- time helpers ----------------
// `at` in a shot: a spoken word ("bridge"), seconds after the shot starts (1.2), or { w: "bridge", d: -0.1 }
const atTime = (v, S) => {
  if (v === undefined || v === null) return S.s;
  if (typeof v === "number") return S.s + v;
  if (typeof v === "string") return W(v, S.s - 0.3);
  if (typeof v === "object" && v.w) return W(v.w, S.s - 0.3) + (v.d || 0);
  return S.s;
};
// camera keys: { t: 0..1 of the shot } or { at: word | seconds }
const keyTime = (k, S) => (k.at !== undefined ? atTime(k.at, S) : S.s + clamp(k.t ?? 0, 0, 1) * (S.e - S.s));

// ---------------- shot preparation ----------------
let prepared = [];
function prepare() {
  const byId = new Map(shots.map((s) => [s.id, s.spec]));
  for (const sc of SCENES) if (!byId.has(sc.id)) console.warn(`story.js has no R.shot("${sc.id}"): it will hold the previous shot`);
  for (const id of byId.keys()) if (!SCENES.some((s) => s.id === id)) console.warn(`R.shot("${id}") is not a scene id in reel.json`);
  let prev = null;
  prepared = SCENES.map((sc, i) => {
    const spec = byId.get(sc.id) || (prev && prev.spec) || { place: [...places.keys()][0], cam: [{ pos: [0, 2, 8], look: [0, 1.2, 0] }] };
    const P = places.get(spec.place);
    if (!P) throw new Error(`R.shot("${sc.id}"): unknown place "${spec.place}"`);
    const S = { id: sc.id, i, s: sc.s, e: sc.e, spec, P, ox: P.group.position.x };
    const off = (a) => [a[0] + S.ox, a[1], a[2]];
    S.light = spec.light || P.light;
    S.keys = (spec.cam || [{ pos: [0, 2, 8], look: [0, 1.2, 0] }]).map((k) => ({ time: keyTime(k, S), pos: V3(off(k.pos)), look: V3(off(k.look)), fov: k.fov ?? 40, roll: k.roll ?? 0 }))
      .sort((a, b) => a.time - b.time);
    S.creep = spec.creep ?? 0.2;
    S.kicks = (spec.kick || []).map((k) => atTime(k, S));
    S.flash = spec.flash ? S.s : null;
    S.dof = spec.dof ?? 0;
    S.focus = spec.focus ? V3(off(spec.focus)) : null;
    S.cast = expandCast(spec, S);
    S.fx = (spec.fx || []).map((f) => ({ ...f, t0: atTime(f.at, S), pos: off(f.pos || [0, 1.5, 0]) }));
    S.boards = (spec.boards || []).map((b, j) => ({ ...b, t0: atTime(b.at, S), t1: b.until !== undefined ? atTime(b.until, S) : Infinity, pos: off(b.pos || [0, 2.5, 0]), key: `${sc.id}_${j}` }));
    S.cards = (spec.cards || []).map((c, j) => ({ ...c, t0: c.at !== undefined ? atTime(c.at, S) : -Infinity, t1: c.until !== undefined ? atTime(c.until, S) : Infinity, pos: off(c.pos || [0, 1, 0]), key: `${sc.id}_c${j}` }));
    S.update = spec.update || null;
    prev = S;
    return S;
  });
}

function expandCast(spec, S) {
  const out = [];
  let n = 0;
  for (const c of spec.cast || []) out.push(castEntry(c, S, n++));
  for (const cr of [].concat(spec.crowd || [])) {
    const cnt = cr.n ?? 8, [cx, cz] = cr.at || [0, 0], [w, d] = cr.size || [6, 3], seed = cr.seed ?? 1, cols = Math.ceil(Math.sqrt(cnt * w / Math.max(d, 0.1)));
    for (let i = 0; i < cnt; i++) {
      const col = i % cols, row = Math.floor(i / cols), rows = Math.ceil(cnt / cols);
      const x = cx - w / 2 + (cols > 1 ? (col + 0.5) / cols : 0.5) * w + (hh(seed + i, 3) - 0.5) * (w / cols) * 0.6;
      const z = cz - d / 2 + (rows > 1 ? (row + 0.5) / rows : 0.5) * d + (hh(seed + i, 4) - 0.5) * (d / Math.max(rows, 1)) * 0.6;
      const who = cr.looks ? cr.looks[i % cr.looks.length] : T.townsfolk(seed * 7 + i);
      const e = { who, at: [x, z], mode: cr.mode || "stand", expr: Array.isArray(cr.expr) ? cr.expr[i % cr.expr.length] : cr.expr || "neutral", act: cr.act, scale: cr.scale,
        path: cr.walk ? [[x, z], [x + cr.walk[0], z + cr.walk[1]]] : undefined, look: cr.look ?? (hh(seed + i, 9) - 0.5) };
      out.push(castEntry(e, S, n++));
    }
  }
  return out;
}
function castEntry(c, S, i) {
  const off = (p) => [p[0] + S.ox, p[1]];
  const path = c.path ? c.path.map(off) : null;
  const t0 = c.from !== undefined ? atTime(c.from, S) : S.s, t1 = c.to !== undefined ? atTime(c.to, S) : S.e;
  const acts = (c.act || []).map((a) => ({ ...a, t: atTime(a.at, S) })).sort((a, b) => a.t - b.t);
  const seed = c.seed ?? (hashStr(JSON.stringify(c.who || {})) % 997) + 1;
  return { ...c, i, path, at: c.at ? off(c.at) : [S.ox, 0], t0, t1, acts, seed, okey: JSON.stringify(c.who || {}) };
}
const hashStr = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };

const shotAt = (t) => { let k = 0; for (let i = 0; i < prepared.length; i++) if (t >= prepared[i].s - 1e-4) k = i; return prepared[k]; };

// ---------------- camera ----------------
const _p = new THREE.Vector3(), _l = new THREE.Vector3();
function camAt(S, t) {
  const K = S.keys;
  let a = K[0], b = K[0], u = 0;
  if (t <= K[0].time) { a = b = K[0]; } else if (t >= K[K.length - 1].time) { a = b = K[K.length - 1]; } else {
    for (let i = 0; i < K.length - 1; i++) if (t >= K[i].time && t <= K[i + 1].time) { a = K[i]; b = K[i + 1]; u = smoother((t - a.time) / Math.max(1e-3, b.time - a.time)); break; }
  }
  _p.lerpVectors(a.pos, b.pos, u); _l.lerpVectors(a.look, b.look, u);
  // creep: every shot keeps pushing in a little (creep % of the distance per frame), capped at 30 %
  const n = Math.max(0, (t - S.s) * FPS), push = Math.min(0.3, (S.creep / 100) * n);
  _p.sub(_l).multiplyScalar(1 - push).add(_l);
  return { pos: _p, look: _l, fov: lerp(a.fov, b.fov, u), roll: lerp(a.roll, b.roll, u) };
}
function kickAt(S, t) {
  let k = 0;
  for (const tk of S.kicks) { const f = Math.floor((t - tk) * FPS + 1e-4); if (f >= 0 && f < 8) k += (f % 2 ? -1 : 1) * (1 - f / 8); }
  return k;
}

// ---------------- light rig ----------------
const sunCache = new Map();
function shotSun(S, L) {
  if (sunCache.has(S.i)) return sunCache.get(S.i);
  let fxs = 0, fzs = 0;
  for (let t = S.s; t < S.e; t += 0.1) { const c = camAt(S, t), x = c.look.x - c.pos.x, z = c.look.z - c.pos.z, n = Math.hypot(x, z) || 1; fxs += x / n; fzs += z / n; }
  const n = Math.hypot(fxs, fzs) || 1, fx0 = fxs / n, fz0 = fzs / n;
  const az = (S.spec.sunAz ?? L.az) * D2R, el = (S.spec.sunEl ?? L.el) * D2R;
  const hx = fx0 * Math.cos(az) - fz0 * Math.sin(az), hz = fz0 * Math.cos(az) + fx0 * Math.sin(az);
  const v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
  sunCache.set(S.i, v);
  return v;
}
let lastLight = null;
function lightRig(S, focus, dist) {
  const L = LIGHTS[S.light] || LIGHTS.day, K = LOOK[S.light] || LOOK.day, sd = shotSun(S, L);
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemiI;
  sun.color.set(L.sunCol); sun.intensity = L.sunI;
  let Rr = clamp(dist * 1.15 + 7, 12, 95);
  if (S.light === "golden") Rr = Math.max(Rr, 30);
  sun.position.copy(focus).addScaledVector(sd, 220); sun.target.position.copy(focus);
  const sc = sun.shadow.camera;
  sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
  sun.shadow.bias = L.bias; sun.shadow.normalBias = L.normalBias * (Rr / 12);
  TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
  TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
  CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
  const su = skyMat.uniforms;
  K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
  const e = K.sky.e.map((deg) => deg * D2R); su.e.value.set(e[1], e[2], e[3], e[4]);
  sky.position.copy(cam.position);
  sky.visible = S.P.sky;
  untone(L.fog, fog.color); fog.near = S.spec.fogNear ?? L.fogNear; fog.far = S.spec.fogFar ?? S.P.fogFar ?? L.fogFar;
  scene.fog = fog; scene.background = S.P.sky ? null : new THREE.Color(S.P.opts.bg || (S.P.kind === "stage" ? S.P.opts.color || "#e9c46a" : "#2a2026"));
  const showSun = S.light === "golden" && S.P.sky;
  sunDisc.visible = showSun;
  if (showSun) { sunDisc.position.copy(cam.position).addScaledVector(sd, 900); sunDisc.scale.setScalar(2 * 900 * Math.tan(1.7 * D2R)); }
  clouds.forEach((m, i) => {
    m.visible = S.P.sky && S.P.opts.clouds !== false;
    const a = m.userData.a; m.position.set(cam.position.x + Math.cos(a) * m.userData.d, m.userData.y, cam.position.z + Math.sin(a) * m.userData.d);
    m.lookAt(cam.position.x, m.position.y, cam.position.z); m.material.map = cloudMaps[S.light === "golden" ? "golden" : "day"][i % 4];
  });
  if (lastLight !== S.light) { gradeFor(fx.grade, S.light === "golden" ? "golden" : "day"); lastLight = S.light; }
  return { L, sd };
}

// ---------------- canvas cards (characters, effects, boards) ----------------
const CARDS = new Map(); // key -> { cv, tex, used }
let frameNo = 0;
function cardTex(key, w, h, k, draw) {
  let e = CARDS.get(key);
  if (!e) {
    if (CARDS.size > 220) { const old = [...CARDS.entries()].sort((a, b) => a[1].used - b[1].used).slice(0, 60); for (const [kk, v] of old) { v.tex.dispose(); CARDS.delete(kk); } }
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const g = cv.getContext("2d"); g.setTransform(k, 0, 0, k, 0, 0); draw(new T.Pen(g), g);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    e = { cv, tex, used: 0 }; CARDS.set(key, e);
  }
  e.used = frameNo;
  return e.tex;
}
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
const SU = 0.00216;
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const UNIT = new THREE.PlaneGeometry(1, 1);
const FLAT = (() => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; })();

class Actor {
  constructor() {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(BODY, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.receiveShadow = true; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    this.blob = new THREE.Mesh(FLAT, blobMaterial(blank)); this.blob.layers.set(NOINK); this.blob.renderOrder = 0.5;
    this.tail = new THREE.Mesh(FLAT, blobMaterial(blank)); this.tail.layers.set(NOINK); this.tail.renderOrder = 0.4;
    scene.add(this.mesh, this.blob, this.tail);
  }
  hide() { this.mesh.visible = this.blob.visible = this.tail.visible = false; }
}
class Flat {
  constructor(lit = false) {
    this.mat = lit ? cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }))
      : new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide, fog: false });
    this.mesh = new THREE.Mesh(UNIT, this.mat); this.mesh.layers.set(NOINK); this.mesh.renderOrder = 2;
    scene.add(this.mesh);
  }
  hide() { this.mesh.visible = false; }
}
const pools = { actor: [], fx: [], board: [], card: [] };
const take = (kind, n, make) => { while (pools[kind].length <= n) pools[kind].push(make()); return pools[kind][n]; };

const tier = (d) => (d < 3.2 ? [1200, 2000, 2.0] : d < 6.5 ? [900, 1500, 1.5] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4]);
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t, seed, swaps) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - 2 / FPS) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(seed, 9));
  for (let n = 0; s <= f && n < 600; n++) { const k = f - s; if (k >= 0 && k < 4) return LID[k]; s += Math.round(15 + 54 * hh(seed * 31 + n, 13)); }
  return 0;
};
const fkey = (o) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
const CONTACT = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] }, TAIL = [0.42, 0.44, 0.62];
const toSrgb = (v) => { const c = clamp(v, 0, 1); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c, k) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const _right = new THREE.Vector3(), _fwd = new THREE.Vector3(), _tmp = new THREE.Vector3();

function castFrame(S, t, sd, L) {
  let n = 0;
  cam.getWorldDirection(_fwd); _right.crossVectors(_fwd, cam.up).normalize();
  const lname = S.light === "golden" ? "golden" : "day";
  for (const c of S.cast) {
    if (t < (c.show !== undefined ? atTime(c.show, S) : -Infinity) || t >= (c.hide !== undefined ? atTime(c.hide, S) : Infinity)) continue;
    // state at time t: base + every act that has started
    let st = { mode: c.mode || "stand", expr: c.expr || "neutral", wave: c.wave, look: c.look ?? 0, prop: c.prop ?? null, tilt: c.tilt ?? 0, headTilt: c.headTilt ?? 0 };
    const swaps = [];
    for (const a of c.acts) { if (a.expr && a.expr !== st.expr) swaps.push(a.t); if (t >= a.t) { const { at, t: _t, ...rest } = a; st = { ...st, ...rest }; } }
    // position: on the path (constant speed from t0 to t1), else fixed
    let x = c.at[0], z = c.at[1], dx = 0, dz = 0, walked = 0;
    if (c.path && c.path.length > 1) {
      const segs = []; let total = 0;
      for (let i = 0; i < c.path.length - 1; i++) { const l = Math.hypot(c.path[i + 1][0] - c.path[i][0], c.path[i + 1][1] - c.path[i][1]); segs.push(l); total += l; }
      const u = clamp((t - c.t0) / Math.max(0.01, c.t1 - c.t0), 0, 1); let d = u * total; walked = d;
      for (let i = 0; i < segs.length; i++) {
        if (d <= segs[i] || i === segs.length - 1) { const k = segs[i] ? Math.min(1, d / segs[i]) : 0; x = lerp(c.path[i][0], c.path[i + 1][0], k); z = lerp(c.path[i][1], c.path[i + 1][1], k); dx = c.path[i + 1][0] - c.path[i][0]; dz = c.path[i + 1][1] - c.path[i][1]; break; }
        d -= segs[i];
      }
      const moving = t > c.t0 && t < c.t1;
      if (moving && st.mode === "stand") st.mode = c.gait || "stroll";
      if (!moving && (st.mode === "stroll" || st.mode === "march")) st.mode = "stand";
    }
    const y = c.y ?? 0, sc = c.scale ?? 1;
    // hop / jump: act { hop: 0.5 } adds a bounce that lasts 0.4 s
    let hop = 0;
    for (const a of c.acts) if (a.hop && t >= a.t && t < a.t + 0.45) hop = Math.max(hop, a.hop * Math.sin(((t - a.t) / 0.45) * Math.PI));
    const camD = cam.position.distanceTo(_tmp.set(x, y + 1.2, z)) / sc;
    const [cw, ch, k] = tier(camD);
    // side view when the camera sees a walker from the side
    let side = false, mirror = false, fs = 1;
    if (dx || dz) {
      const l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, tx = cam.position.x - x, tz = cam.position.z - z, tl = Math.hypot(tx, tz) || 1, cosv = (tx * ux + tz * uz) / tl;
      side = c.side ?? (Math.abs(cosv) < 0.57 && (st.mode === "stroll" || st.mode === "march"));
      mirror = ux * _right.x + uz * _right.z < 0; fs = Math.round(Math.sqrt(Math.max(0, 1 - cosv * cosv)) * 20) / 20;
    } else if (c.facing === "left") { mirror = true; }
    const sx = sd.dot(_right) * (side && mirror ? -1 : 1), sy = -sd.y, light = Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
    const phase = q(((walked / 1.4) + hh(c.seed, 5)) % 1, 24);
    const blink = lidAt(t, c.seed + c.i * 7, swaps);
    // mouth flaps while a character "talks" (act { talk: true } ... { talk: false })
    let expr = st.expr;
    if (st.talk) { const f = Math.floor(t * FPS / 3) + c.i; if (f % 3 === 1) expr = "whistle"; }
    let draw, key;
    if (side) {
      const so = { phase: st.mode === "march" || st.mode === "stroll" ? phase : 0, expr, mode: st.mode === "march" || st.mode === "stroll" ? "march" : "stand", blink, stomp: st.mode === "stroll" ? 0.55 : 1, stride: (st.mode === "stroll" ? 0.875 : 1) * fs, light, seed: c.seed };
      key = `S|${c.okey}|${fkey(so)}`; draw = (p) => T.bodySide(p, c.who, so);
    } else {
      const fo = { phase: st.mode === "march" || st.mode === "stroll" ? phase : 0, expr, mode: st.mode, look: clamp(st.look, -1, 1), blink, prop: st.prop, tilt: st.tilt, headTilt: st.headTilt, light, seed: c.seed, facing: c.facing === "left" ? -1 : c.facing === "right" ? 1 : 0 };
      if (st.wave !== undefined && st.wave !== null && st.wave !== false) fo.wave = Number(st.wave);
      key = `F|${c.okey}|${fkey(fo)}`; draw = (p) => T.bodyFront(p, c.who, fo);
    }
    const a = take("actor", n++, () => new Actor());
    const tex = cardTex(`${cw}|${key}`, cw, ch, k, draw);
    a.mat.map = tex; a.dmat.map = tex; a.mat.needsUpdate = a.mat.map !== a._lastMap; a._lastMap = tex;
    a.mesh.visible = true; a.mesh.position.set(x, y + hop, z); a.mesh.scale.set(mirror && side ? -sc : sc, sc, sc);
    a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z), 0);
    a.mesh.castShadow = !!L.actorShadow;
    // contact shadow under the feet (+ a soft tail away from the sun by day)
    const hl = Math.hypot(sd.x, sd.z) || 1, ox = -sd.x / hl, oz = -sd.z / hl, rot = Math.atan2(-ox, -oz), fade = 1 - clamp(hop / 0.8, 0, 0.6);
    const cc = hexOf(CONTACT[lname], fade);
    a.blob.visible = c.shadow !== false; a.blob.material.map = cardTex(`contact|${cc}`, 128, 128, 1, (p) => T.fxContact(p, cc));
    a.blob.position.set(x + ox * 0.03 * sc, y + 0.022, z + oz * 0.03 * sc); a.blob.scale.set(0.52 * sc, 1, 0.4 * sc); a.blob.rotation.set(0, rot, 0);
    a.tail.visible = c.shadow !== false && lname === "day" && !S.P.opts.indoor;
    if (a.tail.visible) {
      const el = Math.asin(Math.min(0.99, Math.max(0.1, sd.y))), len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, cOff = 0.3 * h, tc = hexOf(TAIL, fade);
      a.tail.material.map = cardTex(`tail|${tc}`, 128, 256, 1, (p) => T.fxShadow(p, tc));
      a.tail.position.set(x + ox * cOff, y + 0.018, z + oz * cOff); a.tail.scale.set(0.72 * sc, 1, h); a.tail.rotation.set(0, rot, 0);
    }
  }
  for (let i = n; i < pools.actor.length; i++) pools.actor[i].hide();
}

// 2D effects: burst (impact star), stars (dizzy), puff (dust), ring (ripple on the ground), note (music), creak (strain ticks), splash
const FXK = {
  burst: { cw: 500, ch: 500, d: (p, u, f) => T.fxBurst(p, u, f.color || "#fff3b0") },
  stars: { cw: 420, ch: 210, d: (p, u) => T.fxStars(p, u), loop: true },
  puff: { cw: 300, ch: 300, d: (p, u) => T.fxPuff(p, u) },
  ring: { cw: 600, ch: 600, d: (p, u) => T.fxRing(p, u), flat: true },
  note: { cw: 220, ch: 260, d: (p, u, f) => T.fxNote(p, f.variant || 0) , rise: true },
  creak: { cw: 300, ch: 300, d: (p, u) => T.fxCreak(p, u), loop: true },
  splash: { cw: 800, ch: 800, d: (p, u) => T.fxSplash(p, u) },
};
function fxFrame(S, t) {
  let n = 0;
  for (const f of S.fx) {
    const dur = f.dur ?? 0.6, u = (t - f.t0) / dur;
    if (u < 0 || u >= 1) continue;
    const K = FXK[f.kind]; if (!K) continue;
    const uq = q(K.loop ? (u * 3) % 1 : u, 20), m = take("fx", n++, () => new Flat());
    m.mat.map = cardTex(`fx|${f.kind}|${uq}|${f.color || ""}|${f.variant || 0}`, K.cw, K.ch, 1, (p) => K.d(p, uq, f)); m.mat.needsUpdate = true;
    const s = f.size ?? 1.2; m.mesh.visible = true;
    m.mesh.position.set(f.pos[0], f.pos[1] + (K.rise ? 0.8 * u : 0), f.pos[2]);
    m.mesh.scale.set(s, s * K.ch / K.cw, 1);
    if (K.flat) m.mesh.rotation.set(-Math.PI / 2, 0, 0); else m.mesh.rotation.set(0, Math.atan2(cam.position.x - f.pos[0], cam.position.z - f.pos[2]), 0);
  }
  for (let i = n; i < pools.fx.length; i++) pools.fx[i].hide();
}

// painted boards: a wooden sign with big text (numbers, dates, names) that pops in on a word
const drawBoard = (b) => (p, g) => {
  const W0 = b.cw, H0 = b.ch, r = 26, inset = 14;
  g.save();
  g.beginPath(); g.roundRect(inset, inset, W0 - 2 * inset, H0 - 2 * inset, r);
  g.fillStyle = b.color || "#f2dfb4"; g.fill(); g.lineWidth = 14; g.strokeStyle = T.INK; g.stroke();
  g.globalAlpha = 0.12; g.fillStyle = "#7a4a2a";
  for (let y = inset + 30; y < H0 - inset; y += 42) g.fillRect(inset + 10, y, W0 - 2 * inset - 20, 3);
  g.globalAlpha = 1;
  g.fillStyle = b.ink || T.INK; g.textAlign = "center"; g.textBaseline = "middle";
  const lines = String(b.text).split("\n"), big = b.sub ? H0 * 0.42 : H0 * 0.6 / lines.length;
  let fs = big; g.font = `${fs}px "Archivo Black", "Arial Black", sans-serif`;
  while (Math.max(...lines.map((l) => g.measureText(l).width)) > W0 - 90 && fs > 20) { fs -= 4; g.font = `${fs}px "Archivo Black", "Arial Black", sans-serif`; }
  const top = b.sub ? H0 * 0.4 : H0 / 2 - ((lines.length - 1) * fs * 1.02) / 2;
  lines.forEach((l, i) => g.fillText(l, W0 / 2, top + i * fs * 1.02));
  if (b.sub) { g.font = `${H0 * 0.15}px "Archivo Black", "Arial Black", sans-serif`; g.fillText(b.sub, W0 / 2, H0 * 0.76); }
  for (const [nx, ny] of [[40, 40], [W0 - 40, 40], [40, H0 - 40], [W0 - 40, H0 - 40]]) { g.beginPath(); g.arc(nx, ny, 7, 0, Math.PI * 2); g.fillStyle = T.INK; g.fill(); }
  g.restore();
};
function boardFrame(S, t) {
  let n = 0;
  for (const b of S.boards) {
    if (t < b.t0 || t >= b.t1) continue;
    const w = b.w ?? 2.4, h = b.h ?? w * 0.5, cw = 1000, chh = Math.round((1000 * h) / w);
    const m = take("board", n++, () => new Flat(true));
    m.mat.map = cardTex(`board|${b.text}|${b.sub || ""}|${b.color || ""}|${cw}x${chh}`, cw, chh, 1, drawBoard({ ...b, cw, ch: chh })); m.mat.needsUpdate = true;
    const u = b.pop === false ? 1 : backOut((t - b.t0) / 0.3);
    m.mesh.visible = true; m.mesh.position.set(...b.pos); m.mesh.scale.set(w * u, h * u, 1);
    m.mesh.rotation.set(0, b.yaw !== undefined ? b.yaw * D2R : Math.atan2(cam.position.x - b.pos[0], cam.position.z - b.pos[2]), (b.tilt || 0) * D2R);
  }
  for (let i = n; i < pools.board.length; i++) pools.board[i].hide();
}
// custom cards: { draw: (pen, g, u) => {...}, cw, ch, pos, w, at, until, yaw, flat, lit, frames }
function cardFrame(S, t) {
  let n = 0;
  for (const c of S.cards) {
    if (t < c.t0 || t >= c.t1) continue;
    const cw = c.cw ?? 600, chh = c.ch ?? 600, w = c.w ?? 1, h = c.h ?? (w * chh) / cw;
    const u = c.frames ? q(clamp((t - (isFinite(c.t0) ? c.t0 : S.s)) / (c.dur ?? 1), 0, 1), c.frames) : 0;
    const m = take("card", n++, () => new Flat(true));
    m.mat.map = cardTex(`card|${c.key}|${u}`, cw, chh, 1, (p, g) => c.draw(p, g, u)); m.mat.needsUpdate = true;
    const pop = c.pop ? backOut((t - c.t0) / 0.3) : 1;
    m.mesh.visible = true; m.mesh.position.set(...c.pos); m.mesh.scale.set(w * pop, h * pop, 1);
    if (c.flat) m.mesh.rotation.set(-Math.PI / 2, 0, (c.yaw || 0) * D2R);
    else m.mesh.rotation.set(0, c.yaw !== undefined ? c.yaw * D2R : Math.atan2(cam.position.x - c.pos[0], cam.position.z - c.pos[2]), 0);
  }
  for (let i = n; i < pools.card.length; i++) pools.card[i].hide();
}

// ---------------- one frame ----------------
const flashEl = document.getElementById("toonflash");
const _fp = new THREE.Vector3();
let lastShot = -1;
function renderAt(t) {
  t = clamp(t, 0, DUR);
  frameNo++;
  const S = shotAt(t);
  if (S.i !== lastShot) { for (const P of places.values()) P.group.visible = P === S.P; lastShot = S.i; }
  const c = camAt(S, t);
  cam.position.copy(c.pos); cam.up.set(0, 1, 0); cam.lookAt(c.look);
  const kk = kickAt(S, t);
  cam.rotateZ((c.roll + kk * 1.6) * D2R); cam.rotateX(kk * 0.9 * D2R);
  cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const focus = S.focus || c.look, dist = cam.position.distanceTo(focus);
  const { L, sd } = lightRig(S, c.look.clone(), dist);
  const wt = S.P.group.userData.water; if (wt) wt.offset.set(t * 0.035, t * 0.012);
  for (const h of hooks) h(t, { shot: S.id, place: S.P.name, cam, THREE, group: S.P.group });
  if (S.update) S.update(t, { cam, THREE, group: S.P.group, u: (t - S.s) / (S.e - S.s) });
  castFrame(S, t, sd, L);
  fxFrame(S, t);
  boardFrame(S, t);
  cardFrame(S, t);
  noInkFallback(root);
  cam.getWorldDirection(_fwd);
  fx.lens.focus = Math.max(0.3, _fp.copy(focus).sub(cam.position).dot(_fwd));
  fx.lens.cInf = S.dof;
  composer.render();
  if (flashEl) { const f = S.flash !== null ? Math.floor((t - S.flash) * FPS + 1e-4) : -1; flashEl.style.opacity = f >= 0 && f < 4 ? [1, 0.75, 0.45, 0.2][f] : 0; }
}

// ---------------- start ----------------
export async function start() {
  try { await document.fonts.load('120px "Archivo Black"'); } catch (e) { /* the board falls back to Arial Black */ }
  prepare();
  renderAt(0);
  const seek = (time) => renderAt(time);
  window.addEventListener("hf-seek", (e) => seek(e.detail.time));
  window.__toonRender = seek;
  if (typeof window.__hfThreeTime === "number") seek(window.__hfThreeTime);
  // preview in a normal browser: index.html?t=12.5 shows that moment, ?play plays it
  const qs = new URLSearchParams(location.search);
  if (qs.has("t")) seek(parseFloat(qs.get("t")));
  if (qs.has("play")) { const t0 = performance.now(); const loop = () => { seek(((performance.now() - t0) / 1000) % DUR); requestAnimationFrame(loop); }; loop(); }
  if (window.__toonReady) window.__toonReady();
}
