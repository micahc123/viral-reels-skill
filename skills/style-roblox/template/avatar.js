// Blocky avatars for the viral-reels "roblox" style (MIT).
// A figure is six chunky parts (a rounded-cylinder head, a block torso, two arms, two legs) on pivots,
// with a face drawn on a canvas and an optional glowing number printed on the chest. All built in code.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- looks ----------
export const SKINS = ["#f5cd30", "#f2c7a5", "#d9a37e", "#a8714f", "#6e4630", "#ffe0bd"];
export const COLORS = { green: "#3dff4a", red: "#ff2b2b", gold: "#ffcf3a", blue: "#3ab8ff", white: "#ffffff", pink: "#ff5fc8", purple: "#a65bff", orange: "#ff8a1f" };
const colorOf = (c) => COLORS[c] || c || "#ffffff";
const FOLK = [
  { shirt: "#e8443a", pants: "#2c3e66", hair: "short", hairColor: "#3a2414" },
  { shirt: "#3aa0ff", pants: "#333a44", hair: "long", hairColor: "#f0c050", skin: SKINS[1] },
  { shirt: "#35c46a", pants: "#4a3a2a", hair: "cap", capColor: "#1f3c8c", skin: SKINS[2] },
  { shirt: "#ffcf3a", pants: "#3b3b4f", hair: "spiky", hairColor: "#222", skin: SKINS[3] },
  { shirt: "#a65bff", pants: "#222838", hair: "bun", hairColor: "#5b2d14", skin: SKINS[1] },
  { shirt: "#ff8a1f", pants: "#2e5a8a", hair: "short", hairColor: "#c7682b", skin: SKINS[0] },
  { shirt: "#f4f4f4", pants: "#1d1d24", hair: "spiky", hairColor: "#e0e0e0", skin: SKINS[4] },
  { shirt: "#ff5fc8", pants: "#40306a", hair: "long", hairColor: "#2a1a10", skin: SKINS[5] },
  { shirt: "#2bb3a3", pants: "#3c2f2f", hair: "cap", capColor: "#d02a2a", skin: SKINS[0] },
  { shirt: "#5c6bc0", pants: "#2b2b2b", hair: "bald", skin: SKINS[3] },
];
/** a ready-made look number i (0, 1, 2 ...) */
export const folk = (i) => ({ ...FOLK[((i % FOLK.length) + FOLK.length) % FOLK.length] });
export const lookOf = (o = {}) => ({ skin: SKINS[0], shirt: "#3a7bd5", pants: "#2c2f3a", shoes: "#1c1c22", hair: "short", hairColor: "#3a2414", capColor: "#d03030", sleeves: "short", height: 1, ...o });

// ---------- shared geometry ----------
const BOX = new RoundedBoxGeometry(0.4, 0.8, 0.4, 3, 0.05);
const TORSO = new RoundedBoxGeometry(0.8, 0.8, 0.4, 3, 0.05);
const SHOE = new RoundedBoxGeometry(0.42, 0.16, 0.44, 2, 0.04);
const HAND = new RoundedBoxGeometry(0.4, 0.22, 0.4, 2, 0.05);
const HEAD = (() => { // a cylinder with soft top and bottom edges, the classic blocky-avatar head
  const r = 0.27, h = 0.5, b = 0.07, pts = [new THREE.Vector2(0, -h / 2)];
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; pts.push(new THREE.Vector2(r - b + Math.sin(a) * b, -h / 2 + b - Math.cos(a) * b)); }
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; pts.push(new THREE.Vector2(r - b + Math.cos(a) * b, h / 2 - b + Math.sin(a) * b)); }
  pts.push(new THREE.Vector2(0, h / 2));
  return new THREE.LatheGeometry(pts, 40);
})();
const FACE = new THREE.CylinderGeometry(0.274, 0.274, 0.36, 32, 1, true, -1.15, 2.3);
const CHEST = new THREE.PlaneGeometry(0.74, 0.56);

const mats = new Map();
const plastic = (c) => { const k = "p" + c; if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0 })); return mats.get(k); };

// ---------- faces (drawn on a canvas, cached) ----------
const faceCache = new Map();
function ellipse(g, x, y, rx, ry, rot = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill(); }
function eyes(g, kind) {
  g.fillStyle = "#111";
  const L = 196, R = 316, Y = 128;
  if (kind === "closed") { g.lineWidth = 12; g.lineCap = "round"; g.strokeStyle = "#111"; for (const x of [L, R]) { g.beginPath(); g.arc(x, Y - 6, 22, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); } return; }
  if (kind === "x") { g.lineWidth = 12; g.lineCap = "round"; g.strokeStyle = "#111"; for (const x of [L, R]) { g.beginPath(); g.moveTo(x - 20, Y - 20); g.lineTo(x + 20, Y + 20); g.moveTo(x + 20, Y - 20); g.lineTo(x - 20, Y + 20); g.stroke(); } return; }
  if (kind === "happy") { g.lineWidth = 13; g.lineCap = "round"; g.strokeStyle = "#111"; for (const x of [L, R]) { g.beginPath(); g.arc(x, Y + 8, 22, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); } return; }
  const big = kind === "wide" ? 1.35 : 1;
  for (const x of [L, R]) {
    g.fillStyle = kind === "wide" ? "#fff" : "#111";
    if (kind === "wide") { ellipse(g, x, Y, 30 * big, 36 * big); g.lineWidth = 6; g.strokeStyle = "#111"; g.stroke(); g.fillStyle = "#111"; ellipse(g, x, Y, 11, 13); }
    else { ellipse(g, x, Y, 17, 26); g.fillStyle = "#fff"; ellipse(g, x + 5, Y - 10, 5, 7); }
  }
}
function brows(g, kind) {
  if (!kind) return;
  g.lineWidth = 11; g.lineCap = "round"; g.strokeStyle = "#111";
  const set = { angry: [[160, 82, 228, 100], [352, 82, 284, 100]], sad: [[166, 98, 226, 80], [346, 98, 286, 80]], worried: [[166, 92, 226, 78], [346, 92, 286, 78]], up: [[168, 70, 226, 64], [344, 70, 286, 64]], smug: [[166, 92, 226, 92], [290, 78, 348, 86]] }[kind];
  if (!set) return;
  for (const [a, b, c, d] of set) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
}
function mouth(g, kind) {
  g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = "#111"; g.fillStyle = "#111"; g.lineWidth = 11;
  const X = 256, Y = 214;
  switch (kind) {
    case "smile": g.beginPath(); g.arc(X, Y - 40, 56, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); break;
    case "grin": g.beginPath(); g.moveTo(X - 62, Y - 14); g.quadraticCurveTo(X, Y + 62, X + 62, Y - 14); g.closePath(); g.fill(); g.fillStyle = "#fff"; g.fillRect(X - 44, Y - 10, 88, 12); break;
    case "open": g.beginPath(); g.ellipse(X, Y + 2, 34, 26, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = "#e05a6a"; g.beginPath(); g.ellipse(X, Y + 14, 20, 10, 0, 0, Math.PI * 2); g.fill(); break;
    case "o": g.beginPath(); g.ellipse(X, Y + 4, 22, 30, 0, 0, Math.PI * 2); g.fill(); break;
    case "scream": g.beginPath(); g.ellipse(X, Y + 10, 36, 46, 0, 0, Math.PI * 2); g.fill(); break;
    case "sad": g.beginPath(); g.arc(X, Y + 34, 44, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); break;
    case "flat": g.beginPath(); g.moveTo(X - 38, Y); g.lineTo(X + 38, Y); g.stroke(); break;
    case "wobble": g.beginPath(); g.moveTo(X - 46, Y + 4); for (let i = 1; i <= 6; i++) g.lineTo(X - 46 + i * 15.3, Y + (i % 2 ? -8 : 8)); g.stroke(); break;
    case "smirk": g.beginPath(); g.moveTo(X - 40, Y + 6); g.quadraticCurveTo(X + 10, Y + 18, X + 48, Y - 16); g.stroke(); break;
    case "teeth": g.beginPath(); g.roundRect(X - 56, Y - 24, 112, 46, 14); g.fill(); g.fillStyle = "#fff"; g.fillRect(X - 46, Y - 16, 92, 30); g.fillStyle = "#111"; g.fillRect(X - 2, Y - 16, 4, 30); break;
    default: g.beginPath(); g.arc(X, Y - 30, 40, 0.25 * Math.PI, 0.75 * Math.PI); g.stroke();
  }
}
// expression -> [eyes, brows, closed mouth, open mouth (for talking)]
export const EXPR = {
  neutral: ["dot", null, "default", "open"], smile: ["dot", null, "smile", "open"], grin: ["happy", "up", "grin", "grin"],
  laugh: ["happy", "up", "open", "grin"], shock: ["wide", "up", "o", "scream"], scared: ["wide", "worried", "wobble", "scream"],
  sad: ["dot", "sad", "sad", "o"], worried: ["dot", "worried", "wobble", "o"], angry: ["dot", "angry", "teeth", "teeth"],
  smug: ["dot", "smug", "smirk", "smirk"], think: ["dot", "smug", "flat", "o"], cry: ["closed", "sad", "sad", "open"],
  dead: ["x", null, "flat", "flat"], blink: ["closed", null, "default", "open"], sleep: ["closed", null, "flat", "o"], scream: ["wide", "angry", "scream", "scream"],
};
export const EXPRESSIONS = Object.keys(EXPR);
function faceTex(expr, open, blink) {
  const k = `${expr}|${open}|${blink}`;
  if (faceCache.has(k)) return faceCache.get(k);
  const [e, b, m0, m1] = EXPR[expr] || EXPR.neutral;
  const c = document.createElement("canvas"); c.width = 512; c.height = 320;
  const g = c.getContext("2d");
  eyes(g, blink && e !== "x" ? "closed" : e); brows(g, b); mouth(g, open ? m1 : m0);
  if (expr === "cry") { g.fillStyle = "#4fb8ff"; for (const x of [178, 334]) { g.beginPath(); g.moveTo(x, 150); g.quadraticCurveTo(x - 16, 210, x, 222); g.quadraticCurveTo(x + 16, 210, x, 150); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  faceCache.set(k, t);
  return t;
}

// ---------- chest print (the glowing number, or any short text) ----------
const chestCache = new Map();
function chestTex(text, color) {
  const k = text + "|" + color;
  if (chestCache.has(k)) return chestCache.get(k);
  const c = document.createElement("canvas"); c.width = 512; c.height = 390;
  const g = c.getContext("2d");
  const s = String(text);
  let fs = 250; g.font = `700 ${fs}px Fredoka, "Arial Black", sans-serif`;
  while (g.measureText(s).width > 470 && fs > 60) { fs -= 10; g.font = `700 ${fs}px Fredoka, "Arial Black", sans-serif`; }
  g.textAlign = "center"; g.textBaseline = "middle";
  g.lineJoin = "round"; g.lineWidth = fs * 0.12; g.strokeStyle = "rgba(0,0,0,0.85)"; g.strokeText(s, 256, 205);
  g.fillStyle = "#fff"; g.fillText(s, 256, 205);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  chestCache.set(k, t);
  return t;
}

// ---------- hair and hats ----------
function hair(head, L) {
  const g = new THREE.Group(), hm = plastic(L.hairColor), add = (geo, x, y, z, m = hm, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = true; g.add(o); return o; };
  const cap = new RoundedBoxGeometry(0.6, 0.18, 0.6, 2, 0.06);
  switch (L.hair) {
    case "bald": case "none": break;
    case "short": add(cap, 0, 0.27, -0.02); add(new RoundedBoxGeometry(0.58, 0.3, 0.14, 2, 0.05), 0, 0.14, -0.23); break;
    case "spiky": add(cap, 0, 0.26, 0); for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; add(new THREE.ConeGeometry(0.09, 0.26, 4), Math.sin(a) * 0.18, 0.4, Math.cos(a) * 0.18 - 0.03, hm, -Math.cos(a) * 0.5, Math.sin(a) * 0.5); } break;
    case "long": add(cap, 0, 0.27, -0.02); add(new RoundedBoxGeometry(0.62, 0.7, 0.18, 2, 0.06), 0, 0.0, -0.24); add(new RoundedBoxGeometry(0.12, 0.5, 0.4, 2, 0.04), -0.29, 0.06, -0.06); add(new RoundedBoxGeometry(0.12, 0.5, 0.4, 2, 0.04), 0.29, 0.06, -0.06); break;
    case "bun": add(cap, 0, 0.27, -0.02); add(new THREE.SphereGeometry(0.15, 16, 12), 0, 0.42, -0.14); break;
    case "cap": { const m = plastic(L.capColor); add(new RoundedBoxGeometry(0.6, 0.2, 0.6, 2, 0.07), 0, 0.29, 0, m); add(new RoundedBoxGeometry(0.46, 0.04, 0.26, 1, 0.02), 0, 0.22, 0.38, m); break; }
    default: add(cap, 0, 0.27, -0.02);
  }
  g.position.y = 0.27; // offsets above are from the centre of the head
  head.add(g);
}

// ---------- build one avatar ----------
export function makeAvatar(look) {
  const L = lookOf(look);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = plastic(L.skin), shirt = plastic(L.shirt), pants = plastic(L.pants), shoes = plastic(L.shoes);
  const mesh = (geo, m, parent, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };
  const torso = mesh(TORSO, shirt, body, 0, 1.2, 0);
  const pivot = (x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); body.add(p); return p; };
  const legR = pivot(-0.2, 0.8), legL = pivot(0.2, 0.8), armR = pivot(-0.6, 1.55), armL = pivot(0.6, 1.55), head = pivot(0, 1.6);
  for (const lg of [legR, legL]) { mesh(BOX, pants, lg, 0, -0.4, 0); mesh(SHOE, shoes, lg, 0, -0.72, 0.02); }
  for (const ar of [armR, armL]) {
    if (L.sleeves === "long") { mesh(BOX, shirt, ar, 0, -0.35, 0).scale.set(1, 0.74, 1); ar.children[0].position.y = -0.27; mesh(HAND, skin, ar, 0, -0.64, 0); }
    else { mesh(BOX, skin, ar, 0, -0.35, 0); mesh(new RoundedBoxGeometry(0.42, 0.3, 0.42, 2, 0.05), shirt, ar, 0, -0.1, 0); }
  }
  const skull = mesh(HEAD, skin, head, 0, 0.27, 0);
  const faceMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, toneMapped: false });
  const face = new THREE.Mesh(FACE, faceMat); face.position.y = 0.26; face.renderOrder = 2; head.add(face);
  hair(head, L);
  if (L.glasses) { const gm = plastic("#111"); for (const x of [-0.1, 0.1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.016, 8, 20), gm); r.position.set(x, 0.33, 0.27); head.add(r); } }
  const chestMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, toneMapped: false });
  const chest = new THREE.Mesh(CHEST, chestMat); chest.position.set(0, 1.22, 0.205); chest.visible = false; body.add(chest);
  root.scale.setScalar(L.height);
  root.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
  return { root, body, torso, legR, legL, armR, armL, head, face, chest, look: L, faceKey: "", chestKey: "" };
}

/** set the face: expr name, mouth open (talking), eyes blinking */
export function setFace(A, expr, open, blink) {
  const k = `${expr}|${open}|${blink}`;
  if (k === A.faceKey) return;
  A.face.material.map = faceTex(expr, open, blink); A.face.material.needsUpdate = true; A.faceKey = k;
}
/** set the chest print: text (or null), colour name or hex, glow 0..3, pop 0..1 */
export function setChest(A, text, color, glow = 1.6, pop = 0) {
  if (text === null || text === undefined || text === "") { A.chest.visible = false; return; }
  const k = `${text}|${color}`;
  if (k !== A.chestKey) { A.chest.material.map = chestTex(text, color); A.chest.material.needsUpdate = true; A.chestKey = k; }
  A.chest.visible = true;
  const c = new THREE.Color(colorOf(color)), gl = glow * (1 + pop * 1.5);
  A.chest.material.color.setRGB(c.r * gl, c.g * gl, c.b * gl);
  A.chest.scale.setScalar(1 + pop * 0.35);
}

// ---------- poses ----------
// A pose is joint angles in radians: aR/aL (arm [x forward-, z out]), lR/lL (leg [x]), h (head [x nod down+, y turn, z tilt]),
// b (body [x lean, y turn, z tilt]), y (hop height in m), drop (sink in m).
const P0 = () => ({ aR: [0, 0], aL: [0, 0], lR: 0, lL: 0, h: [0, 0, 0], b: [0, 0, 0], y: 0, drop: 0 });
const sn = Math.sin;
export const ANIMS = {
  idle: (t) => ({ ...P0(), aR: [sn(t * 1.6) * 0.04, -0.06], aL: [-sn(t * 1.6) * 0.04, 0.06], h: [sn(t * 0.9) * 0.03, sn(t * 0.5) * 0.06, 0], b: [0, 0, sn(t * 1.1) * 0.012] }),
  talk: (t) => ({ ...P0(), aR: [-0.5 + sn(t * 5) * 0.25, -0.18], aL: [-0.15 + sn(t * 3.3) * 0.12, 0.1], h: [sn(t * 6) * 0.05, sn(t * 1.7) * 0.12, sn(t * 2.3) * 0.04], b: [0.02, sn(t * 1.3) * 0.06, 0] }),
  walk: (t) => { const s = sn(t * 8.5); return { ...P0(), aR: [-s * 0.6, -0.05], aL: [s * 0.6, 0.05], lR: s * 0.6, lL: -s * 0.6, y: Math.abs(sn(t * 8.5)) * 0.05, h: [0, 0, 0], b: [0.04, 0, 0] }; },
  run: (t) => { const s = sn(t * 14); return { ...P0(), aR: [-s * 1.1, -0.12], aL: [s * 1.1, 0.12], lR: s * 0.95, lL: -s * 0.95, y: Math.abs(sn(t * 14)) * 0.12, b: [0.16, 0, 0], h: [-0.08, 0, 0] }; },
  wave: (t) => ({ ...P0(), aR: [-0.2, -2.5 + sn(t * 11) * 0.35], aL: [0, 0.06], h: [0, 0, sn(t * 3) * 0.06] }),
  point: (t) => ({ ...P0(), aR: [-1.55, -0.1], aL: [0, 0.06], h: [0, 0, 0.04], b: [0.03, 0.12, 0] }),
  cheer: (t) => { const s = Math.abs(sn(t * 7)); return { ...P0(), aR: [-0.15, -2.75 + s * 0.2], aL: [-0.15, 2.75 - s * 0.2], y: s * 0.32, h: [-0.12, 0, 0] }; },
  shock: (t) => ({ ...P0(), aR: [-0.6, -1.15 + sn(t * 30) * 0.03], aL: [-0.6, 1.15 - sn(t * 30) * 0.03], h: [-0.16, 0, 0], b: [-0.08, 0, 0] }),
  scared: (t) => { const j = sn(t * 40) * 0.04; return { ...P0(), aR: [-2.2 + j, -0.35], aL: [-2.2 - j, 0.35], h: [0.1, j, 0], b: [0.08, 0, j * 0.5], drop: 0.06 }; },
  sad: (t) => ({ ...P0(), aR: [0.05, 0.05], aL: [0.05, -0.05], h: [0.42 + sn(t * 1.2) * 0.02, 0, 0], b: [0.1, 0, 0], drop: 0.03 }),
  angry: (t) => { const j = sn(t * 26) * 0.05; return { ...P0(), aR: [-0.3 + j, -0.35], aL: [-0.3 - j, 0.35], h: [0.08, j, 0], b: [0.12, 0, 0] }; },
  think: (t) => ({ ...P0(), aR: [-2.05, 0.55], aL: [-0.5, -0.6], h: [-0.06, 0.18, 0.14 + sn(t * 1.4) * 0.03] }),
  facepalm: (t) => ({ ...P0(), aR: [-2.55, 0.48], aL: [0.05, 0.05], h: [0.3, 0, 0.05], b: [0.06, 0, 0] }),
  shrug: (t) => ({ ...P0(), aR: [-0.9, -0.55], aL: [-0.9, 0.55], h: [0, 0, 0.16], y: 0.02 }),
  cross: (t) => ({ ...P0(), aR: [-1.25, 0.85], aL: [-1.15, -0.85], h: [-0.05, 0, sn(t) * 0.03], b: [-0.04, 0, 0] }),
  lookdown: (t) => ({ ...P0(), aR: [-0.25, -0.35], aL: [-0.25, 0.35], h: [0.55, 0, 0], b: [0.06, 0, 0] }),
  stretch: (t) => { const s = clamp(sn(t * 1.8) * 0.5 + 0.5, 0, 1); return { ...P0(), aR: [0, -2.4 - s * 0.4], aL: [0, 2.4 + s * 0.4], h: [-0.25, 0, 0], b: [-0.06, 0, 0], y: 0 }; },
  dance: (t) => { const s = sn(t * 9); return { ...P0(), aR: [-1.2 + s * 0.6, -0.8], aL: [-1.2 - s * 0.6, 0.8], lR: s * 0.3, lL: -s * 0.3, b: [0, s * 0.35, s * 0.08], y: Math.abs(s) * 0.12, h: [0, -s * 0.2, 0] }; },
  jump: (t) => { const s = Math.abs(sn(t * 5.5)); return { ...P0(), aR: [-0.2, -1.6], aL: [-0.2, 1.6], lR: -0.3 * s, lL: 0.2 * s, y: s * 0.9 }; },
  sit: (t) => ({ ...P0(), aR: [-0.35, -0.04], aL: [-0.35, 0.04], lR: -1.57, lL: -1.57, drop: 0.32, h: [sn(t * 0.9) * 0.03, sn(t * 0.6) * 0.08, 0] }),
  sitsad: (t) => ({ ...P0(), aR: [-0.5, 0.1], aL: [-0.5, -0.1], lR: -1.57, lL: -1.57, drop: 0.32, h: [0.45, 0, 0], b: [0.18, 0, 0] }),
  lie: (t) => ({ ...P0(), aR: [0, -0.1], aL: [0, 0.1], b: [-1.5708, 0, 0], drop: 0, y: 0.22, h: [sn(t * 0.8) * 0.02, 0, 0], lie: 1 }),
  laugh: (t) => { const s = sn(t * 16); return { ...P0(), aR: [0.15, -0.35 - s * 0.05], aL: [0.15, 0.35 + s * 0.05], h: [-0.25 + s * 0.06, 0, 0], b: [-0.1 + s * 0.03, 0, 0], y: Math.abs(s) * 0.03 }; },
};
export const ANIM_NAMES = Object.keys(ANIMS);
const mix = (a, b, u) => {
  const m = (x, y) => (Array.isArray(x) ? x.map((v, i) => lerp(v, y[i], u)) : lerp(x || 0, y || 0, u));
  const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = m(a[k] ?? (Array.isArray(b[k]) ? b[k].map(() => 0) : 0), b[k] ?? (Array.isArray(a[k]) ? a[k].map(() => 0) : 0));
  return o;
};
export function poseAt(prevName, name, t, since, blend = 0.2) {
  const cur = (ANIMS[name] || ANIMS.idle)(t);
  if (!prevName || prevName === name || t - since >= blend) return cur;
  const u = clamp((t - since) / blend, 0, 1), e = u * u * (3 - 2 * u);
  return mix((ANIMS[prevName] || ANIMS.idle)(t), cur, e);
}
export function applyPose(A, p) {
  A.armR.rotation.set(p.aR[0], 0, p.aR[1]); A.armL.rotation.set(p.aL[0], 0, p.aL[1]);
  A.legR.rotation.set(p.lR, 0, 0); A.legL.rotation.set(p.lL, 0, 0);
  A.head.rotation.set(p.h[0], p.h[1], p.h[2]);
  // lean and turn around the hips; lying rotates the whole body around its feet
  A.body.rotation.set(p.b[0], p.b[1], p.b[2]);
  A.body.position.set(0, p.y - p.drop, 0);
  if (p.lie) A.body.position.z = 1.0 * p.lie; // a lying figure is centred on its `at` point (head toward -z)
}
