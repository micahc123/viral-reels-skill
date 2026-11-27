// Shot engine for the viral-reels "roblox" style (MIT): blocky avatars acting in a blocky 3D world, filmed by
// moving cameras, with glowing chest numbers, chat bubbles, pop-up text and game effects.
// Every frame is a pure function of time, so HyperFrames can render any frame in any order.
//
// A reel's story.js does:   import { R } from "./_toon/engine.js";
//   R.place("street", "town");                                          build a set
//   R.shot("hook", { place: "street", frame: { on: [0, 0], size: "ms" }, cast: [...] });   film one scene id
// The page then calls start(). Every option is in the skill's docs/api.md.
import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction, VignetteEffect, HueSaturationEffect, BrightnessContrastEffect } from "postprocessing";
import { LensBlur } from "./lensblur.js";
import * as A from "./avatar.js";
import { SETS, PROPS, M, INDOOR } from "./world.js";

export const FPS = 30;
const WIDTH = 1080, HEIGHT = 1920, D2R = Math.PI / 180;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smoother = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
const backOut = (t) => { t = clamp(t, 0, 1) - 1; const s = 2.4; return t * t * ((s + 1) * t + s) + 1; };
const hh = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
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
const cam = new THREE.PerspectiveCamera(40, WIDTH / HEIGHT, 0.1, 1500);
const fx = {
  lens: new LensBlur({ maxCoC: 22, nearScale: 1.0 }),
  bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.85, luminanceThreshold: 0.95, luminanceSmoothing: 0.25, mipmapBlur: true, levels: 6, radius: 0.65 }),
  tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
  sat: new HueSaturationEffect({ saturation: 0.14 }),
  bc: new BrightnessContrastEffect({ brightness: 0.0, contrast: 0.07 }),
  vig: new VignetteEffect({ offset: 0.32, darkness: 0.42 }),
};
const composer = new EffectComposer(renderer, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
composer.addPass(new RenderPass(scene, cam));
composer.addPass(new EffectPass(cam, fx.lens.pre));
composer.addPass(new EffectPass(cam, fx.lens.main));
composer.addPass(new EffectPass(cam, fx.bloom));
composer.addPass(new EffectPass(cam, fx.tone, fx.sat, fx.bc, fx.vig));
composer.setSize(WIDTH, HEIGHT, false);

// ---------------- light presets ----------------
// sky [horizon, top], sun [colour, intensity, elevation deg, azimuth deg], hemi [sky, ground, intensity], fog [colour, near, far]
export const LIGHTS = {
  day: { sky: ["#cfeaff", "#3d8bff"], sun: ["#fff3e0", 2.9, 52, 35], hemi: ["#e3f1ff", "#6f8f55", 1.05], fog: ["#cfe6ff", 45, 260], exposure: 1.0 },
  sunset: { sky: ["#ffc27a", "#4b5bb3"], sun: ["#ffad66", 2.6, 14, 55], hemi: ["#ffd9b8", "#5a4a6a", 0.85], fog: ["#f6b78a", 35, 220], exposure: 1.0 },
  night: { sky: ["#25356e", "#050a26"], sun: ["#a8b8ff", 0.9, 40, -30], hemi: ["#5466a8", "#161a2c", 0.75], fog: ["#1b2550", 25, 160], exposure: 1.1 },
  indoor: { sky: ["#cfeaff", "#7fb6ff"], sun: ["#fff0d8", 1.8, 48, 25], hemi: ["#fff6ea", "#8f7f70", 1.35], fog: null, exposure: 1.05 },
  red: { sky: ["#ff6a4a", "#5a0d14"], sun: ["#ff7050", 2.2, 30, 40], hemi: ["#ff9a8a", "#3a1018", 0.8], fog: ["#a8352c", 25, 180], exposure: 1.0 },
};
const skyMat = new THREE.ShaderMaterial({
  uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() } },
  vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: "uniform vec3 c0, c1; varying vec3 vP; void main(){ float e = clamp(vP.y, 0.0, 1.0); gl_FragColor = vec4(mix(c0, c1, pow(e, 0.6)), 1.0); }",
  side: THREE.BackSide, depthWrite: false, fog: false,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 16), skyMat);
sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);
const hemi = new THREE.HemisphereLight("#fff", "#888", 1);
const sun = new THREE.DirectionalLight("#fff", 2.5);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 120 });
scene.add(hemi, sun, sun.target);
// blocky clouds: flat white slabs high in the sky
const clouds = new THREE.Group(); scene.add(clouds);
const cloudMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.05, 1.05, 1.08), fog: false });
for (let i = 0; i < 14; i++) {
  const c = new THREE.Group(), a = (i / 14) * Math.PI * 2 + 0.4, d = 320 + hh(i, 1) * 180, y = 90 + hh(i, 2) * 90;
  for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(40 + hh(i, k + 3) * 50, 10 + hh(i, k + 6) * 8, 26 + hh(i, k + 9) * 24), cloudMat); m.position.set((k - 1) * 30, k === 1 ? 6 : 0, hh(i, k) * 10); c.add(m); }
  c.position.set(Math.sin(a) * d, y, -Math.abs(Math.cos(a)) * d - 60); c.lookAt(0, y, 0); clouds.add(c);
}

// ---------------- places ----------------
const places = new Map();
const root = new THREE.Group(); scene.add(root);
const castRoot = new THREE.Group(); scene.add(castRoot);
export const R = {
  THREE, W, M, PROPS, FPS, LIGHTS,
  get duration() { return DUR; },
  /** build a set. kind: baseplate | town | park | room | hallway | obby | empty. Returns the place (.add(prop, opts), .custom(fn)). */
  place(name, kind = "town", opts = {}) {
    if (!SETS[kind]) throw new Error(`R.place: unknown set "${kind}" (sets: ${Object.keys(SETS).join(", ")})`);
    const g = new THREE.Group(); g.name = name; g.visible = false; root.add(g);
    const light = opts.light || (INDOOR.has(kind) ? "indoor" : "day");
    const P = { name, kind, group: g, opts, light, sky: !INDOOR.has(kind),
      add(k, o = {}) { if (!PROPS[k]) throw new Error(`place.add: unknown prop "${k}" (props: ${Object.keys(PROPS).join(", ")})`); PROPS[k](g, o); return P; },
      custom(fn) { fn(g, { THREE, M, PROPS }); return P; } };
    SETS[kind](g, { ...opts, light }, P);
    places.set(name, P);
    return P;
  },
  /** a look: { skin, shirt, pants, shoes, hair: short|spiky|long|bun|cap|bald, hairColor, capColor, sleeves: short|long, glasses, height } */
  look(o) { return A.lookOf(o); },
  /** ready-made look number i (0, 1, 2 ...) */
  folk(i) { return A.folk(i); },
  shot(id, spec) { shots.push({ id, spec }); return R; },
  /** run fn(t, ctx) every frame. ctx = { shot, place, cam, THREE, group } */
  onFrame(fn) { hooks.push(fn); return R; },
  anims: A.ANIM_NAMES, faces: A.EXPRESSIONS,
};
const hooks = [];
const shots = [];

// ---------------- time helpers ----------------
// `at`: a spoken word ("zero"), seconds after the shot starts (1.2), { w: "zero", d: -0.1 }, or { t: 0.5 } (half way through the shot)
const atTime = (v, S) => {
  if (v === undefined || v === null) return S.s;
  if (typeof v === "object" && typeof v.t === "number") return S.s + clamp(v.t, 0, 1) * (S.e - S.s);
  if (typeof v === "number") return S.s + v;
  if (typeof v === "string") return W(v, S.s - 0.3);
  if (typeof v === "object" && v.w) return W(v.w, S.s - 0.3) + (v.d || 0);
  return S.s;
};
const keyTime = (k, S) => (k.at !== undefined ? atTime(k.at, S) : S.s + clamp(k.t ?? 0, 0, 1) * (S.e - S.s));

// ---------------- framing helper ----------------
// frame: { on: [x, z] or [x, y, z] or a cast index, size, angle, height, move, amt, side, fov }
const SIZES = { ews: [18, 1.5], ws: [9, 1.2], fs: [6.5, 1.1], ms: [4.8, 1.35], mcu: [3.5, 1.55], cu: [2.5, 1.72], ecu: [1.6, 1.82], chest: [2.7, 1.3] };
function frameKeys(f, spec) {
  let on = f.on ?? [0, 0];
  if (typeof on === "number") { const c = (spec.cast || [])[on]; on = c ? (c.path ? c.path[c.path.length - 1] : c.at || [0, 0]) : [0, 0]; }
  const [x, z, y0] = on.length === 3 ? [on[0], on[2], on[1]] : [on[0], on[1], 0];
  const [d0, ly0] = SIZES[f.size || "ms"] || SIZES.ms;
  const sc = f.scale || 1, d = d0 * sc * (f.dist || 1), ly = y0 + ly0 * sc + (f.lift || 0);
  const amt = f.amt ?? 0.25, ang = (f.angle || 0) * D2R;
  const hy = (h, dd) => (typeof h === "number" ? y0 + h : h === "low" ? y0 + 0.35 * sc : h === "high" ? ly + dd * 0.6 : h === "top" ? ly + dd * 1.4 : ly + 0.12);
  const P = (dd, a, h) => [x + Math.sin(a) * dd, hy(h, dd), z + Math.cos(a) * dd];
  const look = [x + (f.side || 0), ly, z];
  const h = f.height || "eye", mv = f.move || "push";
  let k0, k1;
  switch (mv) {
    case "pull": k0 = P(d, ang, h); k1 = P(d * (1 + amt), ang, h); break;
    case "left": k0 = P(d, ang + amt * 0.6, h); k1 = P(d, ang - amt * 0.6, h); break;
    case "right": k0 = P(d, ang - amt * 0.6, h); k1 = P(d, ang + amt * 0.6, h); break;
    case "orbit": k0 = P(d, ang - amt * 1.2, h); k1 = P(d, ang + amt * 1.2, h); break;
    case "rise": k0 = P(d, ang, h); k1 = P(d, ang, h); k0[1] -= d * amt * 0.5; k1[1] += d * amt * 0.5; break;
    case "crash": k0 = P(d * (1 + amt * 3), ang, h); k1 = P(d, ang, h); break;
    case "still": k0 = k1 = P(d, ang, h); break;
    default: k0 = P(d * (1 + amt), ang, h); k1 = P(d, ang, h);
  }
  const fov = f.fov ?? 40;
  if (mv === "crash") return [{ t: 0, pos: k0, look, fov }, { t: 0.12, pos: k1, look, fov }, { t: 1, pos: P(d * 0.94, ang, h), look, fov }];
  return [{ t: 0, pos: k0, look, fov }, { t: 1, pos: k1, look, fov }];
}

// ---------------- shot preparation ----------------
let prepared = [];
function prepare() {
  const byId = new Map(shots.map((s) => [s.id, s.spec]));
  for (const sc of SCENES) if (!byId.has(sc.id)) console.warn(`story.js has no R.shot("${sc.id}"): it will hold the previous shot`);
  for (const id of byId.keys()) if (!SCENES.some((s) => s.id === id)) console.warn(`R.shot("${id}") is not a scene id in reel.json`);
  let prev = null;
  prepared = SCENES.map((sc, i) => {
    const spec = byId.get(sc.id) || (prev && prev.spec) || { place: [...places.keys()][0], frame: { size: "ws" } };
    const P = places.get(spec.place);
    if (!P) throw new Error(`R.shot("${sc.id}"): unknown place "${spec.place}"`);
    const S = { id: sc.id, i, s: sc.s, e: sc.e, spec, P };
    S.light = LIGHTS[spec.light || P.light] ? spec.light || P.light : "day";
    const keys = spec.cam || frameKeys(spec.frame || {}, spec);
    S.keys = keys.map((k) => ({ time: keyTime(k, S), pos: V3(k.pos), look: V3(k.look), fov: k.fov ?? 40, roll: k.roll ?? 0 })).sort((a, b) => a.time - b.time);
    S.creep = spec.creep ?? 0.1;
    S.kicks = [].concat(spec.kick || []).map((k) => atTime(k, S));
    S.flash = spec.flash ? (spec.flash === true ? S.s : atTime(spec.flash, S)) : null;
    S.dof = spec.dof ?? 8;
    S.focus = spec.focus ? V3(spec.focus) : null;
    S.cast = expandCast(spec, S);
    S.fx = [].concat(spec.fx || []).map((f, j) => ({ n: 40, dur: 1.6, ...f, t0: atTime(f.at, S), pos: f.pos || [0, 1.5, 0], seed: j * 17 + i * 101 + 3 }));
    S.boards = [].concat(spec.boards || []).map((b) => ({ ...b, t0: atTime(b.at, S), t1: b.until !== undefined ? atTime(b.until, S) : Infinity, pos: b.pos || [0, 3, 0] }));
    S.update = spec.update || null;
    prev = S;
    return S;
  });
}
function expandCast(spec, S) {
  const out = [];
  for (const c of [].concat(spec.cast || [])) out.push(castEntry(c, S, out.length));
  for (const cr of [].concat(spec.crowd || [])) {
    const cnt = cr.n ?? 8, [cx, cz] = cr.at || [0, -2], [w, d] = cr.size || [8, 4], seed = cr.seed ?? 1, cols = Math.max(1, Math.ceil(Math.sqrt((cnt * w) / Math.max(d, 0.1))));
    const rows = Math.ceil(cnt / cols);
    for (let i = 0; i < cnt; i++) {
      const col = i % cols, row = Math.floor(i / cols);
      const x = cx - w / 2 + ((col + 0.5) / cols) * w + (hh(seed + i, 3) - 0.5) * (w / cols) * 0.5;
      const z = cz - d / 2 + ((row + 0.5) / rows) * d + (hh(seed + i, 4) - 0.5) * (d / rows) * 0.5;
      const pick = (v, k) => (Array.isArray(v) ? v[(i + k) % v.length] : v);
      const anims = cr.anims || ["idle", "talk", "idle", "cross", "idle", "talk"];
      const e = { who: cr.looks ? pick(cr.looks, 0) : A.folk(seed * 3 + i), at: [x, z], anim: pick(anims, Math.floor(hh(seed + i, 5) * 6)), expr: pick(cr.expr || "neutral", i),
        yaw: cr.yaw ?? (hh(seed + i, 9) - 0.5) * 50, chest: cr.chests ? pick(cr.chests, 0) : undefined, chestColor: cr.chestColors ? pick(cr.chestColors, 0) : cr.chestColor,
        path: cr.walk ? [[x, z], [x + cr.walk[0], z + cr.walk[1]]] : undefined, run: cr.run, scale: cr.scale, crowd: true };
      out.push(castEntry(e, S, out.length));
    }
  }
  return out;
}
const hashStr = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
const parseChest = (v, color) => (v === undefined || v === null ? null : typeof v === "object" ? { text: String(v.text), color: v.color || color || "green" } : { text: String(v), color: color || "green" });
function castEntry(c, S, i) {
  const t0 = c.from !== undefined ? atTime(c.from, S) : S.s, t1 = c.to !== undefined ? atTime(c.to, S) : S.e - 0.25;
  const acts = [].concat(c.act || []).map((a) => ({ ...a, t: atTime(a.at, S) })).sort((a, b) => a.t - b.t);
  const chestAt = [].concat(c.chestAt || []).map((k) => ({ ...k, t: atTime(k.at, S) })).sort((a, b) => a.t - b.t);
  const says = [].concat(c.say || []).map((k) => ({ ...k, t: atTime(k.at, S), t1: k.until !== undefined ? atTime(k.until, S) : atTime(k.at, S) + (k.dur ?? 1.8) }));
  let talk = null;
  if (c.talk === true) talk = [S.s, S.e];
  else if (Array.isArray(c.talk)) talk = [atTime(c.talk[0], S), atTime(c.talk[1], S)];
  const seed = c.seed ?? (hashStr(JSON.stringify(c.who || {}) + i) % 997) + 1;
  return { ...c, i, t0, t1, acts, chestAt, says, talk, seed, chest0: parseChest(c.chest, c.chestColor), key: `${S.i}_${i}` };
}
const shotAt = (t) => { let k = 0; for (let i = 0; i < prepared.length; i++) if (t >= prepared[i].s - 1e-4) k = i; return prepared[k]; };

// ---------------- camera ----------------
const _p = new THREE.Vector3(), _l = new THREE.Vector3();
function camAt(S, t) {
  const K = S.keys;
  let a = K[0], b = K[0], u = 0;
  if (t > K[0].time && t < K[K.length - 1].time) {
    for (let i = 0; i < K.length - 1; i++) if (t >= K[i].time && t <= K[i + 1].time) { a = K[i]; b = K[i + 1]; u = smoother((t - a.time) / Math.max(1e-3, b.time - a.time)); break; }
  } else if (t >= K[K.length - 1].time) a = b = K[K.length - 1];
  _p.lerpVectors(a.pos, b.pos, u); _l.lerpVectors(a.look, b.look, u);
  const n = Math.max(0, (t - S.s) * FPS), push = Math.min(0.25, (S.creep / 100) * n);
  _p.sub(_l).multiplyScalar(1 - push).add(_l);
  return { pos: _p, look: _l, fov: lerp(a.fov, b.fov, u), roll: lerp(a.roll, b.roll, u) };
}
function kickAt(S, t) {
  let k = 0;
  for (const tk of S.kicks) { const f = Math.floor((t - tk) * FPS + 1e-4); if (f >= 0 && f < 9) k += (f % 2 ? -1 : 1) * (1 - f / 9); }
  return k;
}

// ---------------- lights per shot ----------------
let curLight = "";
function applyLight(S, focus) {
  const L = LIGHTS[S.light];
  if (curLight !== S.light + S.P.name) {
    curLight = S.light + S.P.name;
    skyMat.uniforms.c0.value.set(L.sky[0]); skyMat.uniforms.c1.value.set(L.sky[1]);
    hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2];
    sun.color.set(L.sun[0]); sun.intensity = L.sun[1];
    scene.fog = L.fog ? new THREE.Fog(L.fog[0], L.fog[1], L.fog[2]) : null;
    sky.visible = S.P.sky; clouds.visible = S.P.sky && S.light !== "night";
    fx.tone.exposure = L.exposure;
  }
  const el = L.sun[2] * D2R, az = L.sun[3] * D2R;
  sun.position.set(focus.x + Math.sin(az) * Math.cos(el) * 50, focus.y + Math.sin(el) * 50, focus.z + Math.cos(az) * Math.cos(el) * 50);
  sun.target.position.copy(focus); sun.target.updateMatrixWorld();
}

// ---------------- text sprites (boards, chat bubbles, name tags) ----------------
const texCache = new Map();
function textTex(key, w, h, draw) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texCache.set(key, t); return t;
}
const FONT = (px, wt = 700) => `${wt} ${px}px Fredoka, "Arial Black", sans-serif`;
function fitFont(g, s, px, maxW) { g.font = FONT(px); while (g.measureText(s).width > maxW && px > 20) { px -= 4; g.font = FONT(px); } return px; }
const boardTex = (text, color) => textTex(`b|${text}|${color}`, 1024, 300, (g, w, h) => {
  const px = fitFont(g, text, 190, w - 80); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.lineWidth = px * 0.2; g.strokeStyle = "#0b0b12"; g.strokeText(text, w / 2, h / 2 + 8);
  g.fillStyle = A.COLORS[color] || color || "#fff"; g.fillText(text, w / 2, h / 2 + 8);
});
const bubbleTex = (text) => textTex(`s|${text}`, 1024, 300, (g, w, h) => {
  const px = fitFont(g, text, 92, w - 140), tw = g.measureText(text).width, bw = tw + 90, bh = px + 70, x0 = (w - bw) / 2, y0 = 24;
  g.fillStyle = "rgba(0,0,0,0.25)"; g.beginPath(); g.roundRect(x0 + 6, y0 + 10, bw, bh, 34); g.fill();
  g.fillStyle = "#ffffff"; g.beginPath(); g.roundRect(x0, y0, bw, bh, 34); g.fill();
  g.beginPath(); g.moveTo(w / 2 - 26, y0 + bh - 2); g.lineTo(w / 2, y0 + bh + 46); g.lineTo(w / 2 + 26, y0 + bh - 2); g.fill();
  g.fillStyle = "#1b1b22"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, y0 + bh / 2 + 4);
});
const tagTex = (text) => textTex(`t|${text}`, 512, 128, (g, w, h) => {
  g.font = FONT(64, 600); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 10; g.strokeStyle = "rgba(0,0,0,0.75)"; g.strokeText(text, w / 2, h / 2); g.fillStyle = "#fff"; g.fillText(text, w / 2, h / 2);
});
const sprites = [];
let spriteN = 0;
function sprite(map, pos, w, h, op = 1) {
  if (!sprites[spriteN]) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.renderOrder = 10; scene.add(s); sprites.push(s); }
  const s = sprites[spriteN++];
  s.material.map = map; s.material.opacity = op; s.material.needsUpdate = true; s.material.depthTest = true;
  s.position.copy(pos); s.scale.set(w, h, 1); s.visible = true; return s;
}

// ---------------- cast ----------------
const avatars = new Map();
const _v = new THREE.Vector3();
function actorPos(c, t) {
  if (!c.path || c.path.length < 2) return { x: c.at ? c.at[0] : 0, z: c.at ? c.at[1] : 0, moving: false, dir: null };
  const segs = []; let total = 0;
  for (let i = 0; i < c.path.length - 1; i++) { const [ax, az] = c.path[i], [bx, bz] = c.path[i + 1], l = Math.hypot(bx - ax, bz - az); segs.push([ax, az, bx, bz, l]); total += l; }
  const u0 = clamp((t - c.t0) / Math.max(0.05, c.t1 - c.t0), 0, 1), ew = c.ease === false ? 0 : typeof c.ease === "number" ? c.ease : 0.35, u = lerp(u0, smoother(u0), ew);
  let dd = u * total;
  for (const [ax, az, bx, bz, l] of segs) { if (dd <= l || l === segs[segs.length - 1][4]) { const k = l > 0 ? clamp(dd / l, 0, 1) : 1; return { x: lerp(ax, bx, k), z: lerp(az, bz, k), moving: t >= c.t0 && t < c.t1, dir: Math.atan2(bx - ax, bz - az) }; } dd -= l; }
  const [, , bx, bz] = segs[segs.length - 1]; return { x: bx, z: bz, moving: false, dir: null };
}
function castFrame(S, t) {
  const live = new Set();
  for (const c of S.cast) {
    let Av = avatars.get(c.key);
    if (!Av) { Av = A.makeAvatar(c.who || {}); avatars.set(c.key, Av); castRoot.add(Av.root); }
    live.add(c.key);
    const p = actorPos(c, t);
    Av.root.position.set(p.x, c.y || 0, p.z);
    // facing: walking direction, else `face` target [x, z], else yaw (0 = toward the camera side, +z)
    let yaw = c.face ? Math.atan2(c.face[0] - p.x, c.face[1] - p.z) : (c.endYaw ?? c.yaw ?? 0) * D2R;
    if (c.path && c.path.length > 1) {
      const n = c.path.length, dir = Math.atan2(c.path[n - 1][0] - c.path[n - 2][0], c.path[n - 1][1] - c.path[n - 2][1]);
      if (p.moving) yaw = p.dir;
      else if (t >= c.t1) { const u = smoother((t - c.t1) / 0.35); let dd = yaw - dir; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); yaw = dir + dd * u; }
    }
    Av.root.rotation.y = yaw;
    Av.root.scale.setScalar((c.scale || 1) * Av.look.height);
    // animation: walking/running while on a path, else the latest `act` anim, else c.anim
    let anim = c.anim || "idle", since = S.s, prevA = null, expr = c.expr || "neutral";
    for (const a of c.acts) if (t >= a.t) { if (a.anim) { prevA = anim; anim = a.anim; since = a.t; } if (a.expr) expr = a.expr; }
    if (p.moving) { prevA = null; anim = c.run ? "run" : "walk"; }
    else if (c.path && c.path.length > 1 && t >= c.t1 && t - c.t1 < 0.25 && since < c.t1) { prevA = c.run ? "run" : "walk"; since = c.t1; }
    const local = t - S.s + c.seed * 0.37;
    A.applyPose(Av, A.poseAt(prevA, anim, local, t - S.s + c.seed * 0.37 - (t - since), 0.22));
    // face: talking flaps the mouth on spoken words, blinks every few seconds
    let open = false;
    if (c.talk && t >= c.talk[0] && t <= c.talk[1]) { const w = WORDS.find(([, a, b]) => t >= a && t < b); if (w) open = ((t - w[1]) / Math.max(0.05, w[2] - w[1])) % 1 < 0.6; }
    const bp = 2.6 + hh(c.seed, 2) * 2.2, blink = (local % bp) < 0.12 && !["dead", "sleep", "cry", "blink"].includes(expr);
    A.setFace(Av, expr, open, blink);
    // chest number: fixed, switched on a word, or counted up/down
    let ch = c.chest0, pop = 0;
    for (const k of c.chestAt) if (t >= k.t) {
      const color = k.color || (ch && ch.color) || "green";
      if (k.count) { const u = clamp((t - k.t) / (k.dur ?? 0.8), 0, 1), v = Math.round(lerp(k.count[0], k.count[1], u)); ch = { text: (k.prefix || "") + v + (k.suffix || ""), color }; pop = u < 1 ? 0.4 : Math.max(0, 1 - (t - k.t - (k.dur ?? 0.8)) / 0.3); }
      else { ch = { text: String(k.text), color }; pop = Math.max(0, 1 - (t - k.t) / 0.3); }
    }
    A.setChest(Av, ch ? ch.text : null, ch ? ch.color : null, c.glow ?? 1.7, pop);
    // chat bubble and name tag above the head
    const top = (c.y || 0) + 2.35 * (c.scale || 1) * Av.look.height + Av.body.position.y;
    if (c.tag) sprite(tagTex(c.tag), _v.set(p.x, top + 0.12, p.z), 0.9, 0.225);
    for (const s of c.says) if (t >= s.t && t < s.t1) {
      const k = backOut((t - s.t) / 0.22), fade = clamp((s.t1 - t) / 0.15, 0, 1);
      sprite(bubbleTex(s.text), _v.set(p.x, top + (c.tag ? 0.55 : 0.4) + 0.06 * (1 - k), p.z), 1.7 * k, 0.5 * k, fade);
    }
  }
  for (const [k, Av] of avatars) Av.root.visible = live.has(k);
}

// ---------------- effects: confetti, coins, poof, sparkle, hearts ----------------
const fxPool = [];
const FXGEO = { box: new THREE.BoxGeometry(1, 1, 1), coin: new THREE.CylinderGeometry(0.5, 0.5, 0.18, 20), heart: (() => { const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.9, 0.05, -0.45, 0.75, 0, 0.3); s.bezierCurveTo(0.45, 0.75, 0.9, 0.05, 0, -0.5); return new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: false }); })() };
let fxN = 0;
function fxMesh(geo) {
  if (!fxPool[fxN]) { const m = new THREE.Mesh(FXGEO.box, new THREE.MeshStandardMaterial({ roughness: 0.5, transparent: true })); m.castShadow = false; m.frustumCulled = false; scene.add(m); fxPool.push(m); }
  const m = fxPool[fxN++]; m.geometry = geo; m.visible = true; return m;
}
const CONF = ["#ff4757", "#ffa502", "#2ed573", "#1e90ff", "#a55eea", "#ffdd59"];
function fxFrame(S, t) {
  for (const f of S.fx) {
    const tt = t - f.t0; if (tt < 0 || tt > f.dur) continue;
    const [px, py, pz] = f.pos, k = f.kind || "confetti";
    for (let i = 0; i < f.n; i++) {
      const r1 = hh(f.seed + i, 1), r2 = hh(f.seed + i, 2), r3 = hh(f.seed + i, 3), r4 = hh(f.seed + i, 4);
      if (k === "confetti") {
        const m = fxMesh(FXGEO.box); m.material.color.set(CONF[i % 6]); m.material.emissive?.set("#000"); m.material.opacity = clamp((f.dur - tt) / 0.4, 0, 1);
        const a = r1 * Math.PI * 2, sp = 1.5 + r2 * 3;
        m.position.set(px + Math.cos(a) * sp * tt, py + 1.2 + (2.5 + r3 * 2) * tt - 4.5 * tt * tt * 0.5 * (0.6 + r4 * 0.4), pz + Math.sin(a) * sp * tt * 0.6);
        m.rotation.set(tt * (4 + r1 * 8), tt * (3 + r2 * 6), tt * r3 * 5); m.scale.set(0.09, 0.14, 0.02);
      } else if (k === "coins") {
        const m = fxMesh(FXGEO.coin); m.material.color.set("#ffcf3a"); m.material.emissive?.set("#7a5300"); m.material.opacity = 1;
        const a = r1 * Math.PI * 2, sp = 1 + r2 * 2.2, vy = 4 + r3 * 3;
        m.position.set(px + Math.cos(a) * sp * tt, Math.max(0.1, py + vy * tt - 9.8 * tt * tt * 0.5), pz + Math.sin(a) * sp * tt);
        m.rotation.set(Math.PI / 2, 0, tt * 12 + r4 * 6); m.scale.setScalar(0.42);
      } else if (k === "poof") {
        const m = fxMesh(FXGEO.box); m.material.color.set(f.color || "#ffffff"); m.material.emissive?.set("#000"); const u = clamp(tt / f.dur, 0, 1); m.material.opacity = (1 - u) * 0.95;
        const a = r1 * Math.PI * 2, sp = 1.2 + r2 * 1.5;
        m.position.set(px + Math.cos(a) * sp * u * 1.4, py + (r3 - 0.3) * 1.2 * u + 0.3 * u, pz + Math.sin(a) * sp * u); m.rotation.set(r1 * 3, r2 * 3 + u, 0); m.scale.setScalar(0.25 + u * 0.55 * (0.6 + r4));
      } else if (k === "sparkle" || k === "hearts") {
        const m = fxMesh(k === "hearts" ? FXGEO.heart : FXGEO.box); const u = clamp(tt / f.dur, 0, 1);
        m.material.color.set(k === "hearts" ? "#ff4f7a" : f.color || "#fff6a0"); m.material.emissive?.set(k === "hearts" ? "#6a0018" : f.color || "#b8a000").multiplyScalar(k === "hearts" ? 1 : 0.6); m.material.opacity = Math.sin(Math.PI * clamp(u * 1.2 - r1 * 0.2, 0, 1));
        const a = r1 * Math.PI * 2, rr = 0.5 + r2 * 1.1;
        m.position.set(px + Math.cos(a) * rr, py + (r3 - 0.4) * 1.6 + u * (k === "hearts" ? 1.2 : 0.4), pz + Math.sin(a) * rr * 0.5);
        if (k === "hearts") { m.rotation.set(0, Math.sin(tt * 3 + r1 * 6) * 0.4, 0); m.scale.setScalar(0.3 + r4 * 0.15); } else { m.rotation.set(0.6, 0.8, tt * 5 + r4 * 3); m.scale.setScalar((0.08 + r4 * 0.08) * (1 + Math.sin(tt * 9 + r3 * 6) * 0.3)); }
      }
    }
  }
}
function boardFrame(S, t) {
  for (const b of S.boards) {
    if (t < b.t0 || t >= b.t1) continue;
    const k = backOut((t - b.t0) / 0.25), w = (b.size || 2.4) * k, wob = 1 + Math.sin((t - b.t0) * 6) * 0.015;
    const s = sprite(boardTex(b.text, b.color || "white"), _v.set(...b.pos), w * wob, w * 0.293 * wob);
    if (b.front !== false) s.material.depthTest = false;
  }
}

// ---------------- one frame ----------------
const flashEl = document.getElementById("toonflash");
const _fwd = new THREE.Vector3(), _fp = new THREE.Vector3();
let lastShot = -1;
function renderAt(t) {
  t = clamp(t, 0, DUR);
  const S = shotAt(t);
  if (!S) return;
  if (S.i !== lastShot) { for (const P of places.values()) P.group.visible = P === S.P; lastShot = S.i; }
  const c = camAt(S, t);
  cam.position.copy(c.pos); cam.up.set(0, 1, 0); cam.lookAt(c.look);
  const kk = kickAt(S, t);
  cam.rotateZ((c.roll + kk * 1.8) * D2R); cam.rotateX(kk * 1.0 * D2R);
  cam.fov = c.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const focus = S.focus || c.look;
  applyLight(S, c.look.clone());
  for (const h of hooks) h(t, { shot: S.id, place: S.P.name, cam, THREE, group: S.P.group });
  if (S.update) S.update(t, { cam, THREE, group: S.P.group, u: (t - S.s) / (S.e - S.s) });
  spriteN = 0; fxN = 0;
  castFrame(S, t);
  fxFrame(S, t);
  boardFrame(S, t);
  for (let i = spriteN; i < sprites.length; i++) sprites[i].visible = false;
  for (let i = fxN; i < fxPool.length; i++) fxPool[i].visible = false;
  cam.getWorldDirection(_fwd);
  fx.lens.focus = Math.max(0.3, _fp.copy(focus).sub(cam.position).dot(_fwd));
  fx.lens.cInf = S.dof;
  composer.render();
  if (flashEl) { const f = S.flash !== null ? Math.floor((t - S.flash) * FPS + 1e-4) : -1; flashEl.style.opacity = f >= 0 && f < 4 ? [0.9, 0.6, 0.35, 0.15][f] : 0; }
}

// ---------------- start ----------------
export async function start() {
  try { await Promise.all([document.fonts.load('700 120px "Fredoka"'), document.fonts.load('600 60px "Fredoka"')]); } catch (e) { /* falls back to Arial Black */ }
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
