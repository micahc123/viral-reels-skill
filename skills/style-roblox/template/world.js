// Blocky world for the viral-reels "roblox" style (MIT): smooth plastic parts, studded baseplate grass,
// simple houses, trees, roads, rooms and school halls. Everything is built from boxes in code (no models, no textures from outside).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const D2R = Math.PI / 180;
const cache = new Map();
const once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };

// ---------- canvas textures ----------
const canvasTex = (w, h, draw, rep = [1, 1]) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t;
};
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return "#" + c.getHexString(); };
/** the studded plate look: a soft circle bump on every 1x1 tile */
const studs = (color) => once("studs" + color, () => canvasTex(128, 128, (g) => {
  g.fillStyle = color; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(56, 56, 6, 64, 64, 40); gr.addColorStop(0, shade(color, 1.12)); gr.addColorStop(0.75, shade(color, 1.02)); gr.addColorStop(1, shade(color, 0.9));
  g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 38, 0, Math.PI * 2); g.fill();
  g.strokeStyle = shade(color, 0.93); g.lineWidth = 2; g.strokeRect(1, 1, 126, 126);
}));
const planks = (color) => once("planks" + color, () => canvasTex(256, 256, (g) => {
  for (let i = 0; i < 4; i++) { g.fillStyle = shade(color, 0.92 + ((i * 37) % 5) * 0.035); g.fillRect(0, i * 64, 256, 64); g.fillStyle = shade(color, 0.75); g.fillRect(0, i * 64, 256, 3); g.fillRect(((i * 97) % 200) + 20, i * 64, 3, 64); }
}));
const checker = (a, b) => once("chk" + a + b, () => canvasTex(128, 128, (g) => { g.fillStyle = a; g.fillRect(0, 0, 128, 128); g.fillStyle = b; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); g.strokeStyle = "rgba(0,0,0,0.12)"; g.strokeRect(0, 0, 64, 64); g.strokeRect(64, 64, 64, 64); }));
const asphalt = () => once("asphalt", () => canvasTex(256, 256, (g) => { g.fillStyle = "#4a4d55"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { const v = 60 + ((i * 7919) % 30); g.fillStyle = `rgb(${v},${v + 2},${v + 8})`; g.fillRect((i * 131) % 256, (i * 71) % 256, 2, 2); } }));
const windows = (wall, lit) => once("win" + wall + lit, () => canvasTex(128, 128, (g) => { g.fillStyle = wall; g.fillRect(0, 0, 128, 128); g.fillStyle = lit ? "#ffe9a8" : "#8fc6ef"; g.fillRect(24, 22, 80, 84); g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(30, 28, 22, 72); }));

// ---------- materials ----------
export const M = {
  plastic: (c, o = {}) => once(`pl${c}${JSON.stringify(o)}`, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0, ...o })),
  glow: (c, k = 1.5) => once(`gl${c}${k}`, () => { const m = new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); m.color.multiplyScalar(k); return m; }),
  tex: (map, o = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.6, metalness: 0, ...o }),
};
const mesh = (g, geo, mat, x = 0, y = 0, z = 0, cast = true) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
const rbox = (w, h, d, r = 0.06) => once(`rb${w}|${h}|${d}|${r}`, () => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)));
const box = (w, h, d) => once(`bx${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d));
const cyl = (r, h, n = 20) => once(`cy${r}|${h}|${n}`, () => new THREE.CylinderGeometry(r, r, h, n));
/** a prop's own group, placed at o.at = [x, z] (or [x, y, z]), turned by o.rot degrees, scaled by o.scale */
const holder = (g, o) => { const h = new THREE.Group(); const a = o.at || [0, 0]; if (a.length === 3) h.position.set(a[0], a[1], a[2]); else h.position.set(a[0], o.y || 0, a[1]); h.rotation.y = (o.rot || 0) * D2R; h.scale.setScalar(o.scale || 1); g.add(h); return h; };
const ground = (g, map, w, d, rep, x = 0, z = 0, y = 0, color = "#ffffff") => { map = map.clone(); map.needsUpdate = true; const m = mesh(g, new THREE.PlaneGeometry(w, d), M.tex(map, { color }), x, y, z, false); m.rotation.x = -Math.PI / 2; map.repeat.set(rep[0], rep[1]); return m; };

// ---------- props: PROPS.kind(group, opts) ----------
export const PROPS = {
  house(g, o) {
    const h = holder(g, o), w = o.w || 6, d = o.d || 5, ht = o.h || 3.4, wall = o.color || "#f2e3c6", roof = o.roof || "#c0392b";
    mesh(h, rbox(w, ht, d, 0.05), M.plastic(wall), 0, ht / 2, 0);
    const tri = new THREE.Shape(); tri.moveTo(-w / 2 - 0.3, 0); tri.lineTo(w / 2 + 0.3, 0); tri.lineTo(0, 1.9); tri.lineTo(-w / 2 - 0.3, 0);
    const rg = new THREE.ExtrudeGeometry(tri, { depth: d + 0.6, bevelEnabled: false }); rg.translate(0, 0, -(d + 0.6) / 2);
    mesh(h, rg, M.plastic(roof), 0, ht, 0);
    mesh(h, rbox(1.1, 2.1, 0.12, 0.04), M.plastic(o.door || "#6b4226"), 0, 1.05, d / 2 + 0.04);
    for (const x of [-w / 3.2, w / 3.2]) { mesh(h, rbox(1.2, 1.1, 0.1, 0.03), M.plastic("#ffffff"), x, 1.9, d / 2 + 0.03); mesh(h, box(1.0, 0.9, 0.04), o.lit ? M.glow("#ffe2a0", 1.2) : M.plastic("#8fc6ef", { roughness: 0.15 }), x, 1.9, d / 2 + 0.08); }
    if (o.chimney !== false) mesh(h, rbox(0.6, 1.2, 0.6), M.plastic("#8a5a44"), w / 4, ht + 1.3, 0);
  },
  tree(g, o) {
    const h = holder(g, o), s = o.size || 1, leaf = o.color || "#3fae3a";
    mesh(h, rbox(0.5 * s, 2.2 * s, 0.5 * s), M.plastic(o.trunk || "#7a4b2a"), 0, 1.1 * s, 0);
    mesh(h, rbox(2.2 * s, 1.5 * s, 2.2 * s, 0.25), M.plastic(leaf), 0, 2.6 * s, 0);
    mesh(h, rbox(1.5 * s, 1.1 * s, 1.5 * s, 0.22), M.plastic(shade(leaf, 1.1)), 0, 3.6 * s, 0);
  },
  pine(g, o) {
    const h = holder(g, o), s = o.size || 1, leaf = o.color || "#2f8f3a";
    mesh(h, rbox(0.45 * s, 1.4 * s, 0.45 * s), M.plastic("#6e4326"), 0, 0.7 * s, 0);
    [[2.4, 1.2], [1.8, 2.1], [1.1, 2.9]].forEach(([w, y]) => mesh(h, rbox(w * s, 0.9 * s, w * s, 0.15), M.plastic(leaf), 0, y * s, 0));
  },
  bush(g, o) { const h = holder(g, o), s = o.size || 1; mesh(h, rbox(1.4 * s, 0.9 * s, 1.1 * s, 0.25), M.plastic(o.color || "#3a9e3a"), 0, 0.45 * s, 0); },
  rock(g, o) { const h = holder(g, o), s = o.size || 1; const r = mesh(h, new THREE.DodecahedronGeometry(0.6 * s, 0), M.plastic(o.color || "#8d8f96", { flatShading: true }), 0, 0.35 * s, 0); r.rotation.set(0.4, 0.7, 0.1); },
  flowers(g, o) { const h = holder(g, o); const cs = ["#ff5f7a", "#ffd23a", "#ffffff", "#a66bff"]; for (let i = 0; i < (o.n || 6); i++) { mesh(h, box(0.06, 0.3, 0.06), M.plastic("#2f8f3a"), (i % 3) * 0.3 - 0.3, 0.15, Math.floor(i / 3) * 0.3); mesh(h, rbox(0.18, 0.12, 0.18, 0.05), M.plastic(cs[i % 4]), (i % 3) * 0.3 - 0.3, 0.33, Math.floor(i / 3) * 0.3); } },
  lamp(g, o) {
    const h = holder(g, o);
    mesh(h, cyl(0.1, 4), M.plastic("#3b3f47"), 0, 2, 0); mesh(h, rbox(0.9, 0.12, 0.3, 0.04), M.plastic("#3b3f47"), 0.35, 4, 0);
    mesh(h, rbox(0.5, 0.14, 0.34, 0.04), o.on ? M.glow("#fff1c0", 3) : M.plastic("#f8f3e0"), 0.6, 3.9, 0);
  },
  bench(g, o) {
    const h = holder(g, o), wood = o.color || "#a8683a";
    mesh(h, rbox(2.4, 0.12, 0.7, 0.03), M.plastic(wood), 0, 0.48, 0);
    mesh(h, rbox(2.4, 0.5, 0.1, 0.03), M.plastic(wood), 0, 0.85, -0.32);
    for (const x of [-1, 1]) mesh(h, box(0.12, 0.48, 0.6), M.plastic("#3b3f47"), x, 0.24, 0);
  },
  car(g, o) {
    const h = holder(g, o), c = o.color || "#d63031";
    mesh(h, rbox(4.2, 0.9, 1.9, 0.2), M.plastic(c, { roughness: 0.3 }), 0, 0.85, 0);
    mesh(h, rbox(2.3, 0.75, 1.75, 0.2), M.plastic(c, { roughness: 0.3 }), -0.2, 1.6, 0);
    mesh(h, box(2.1, 0.55, 1.8), M.plastic("#9fd2f5", { roughness: 0.1 }), -0.2, 1.62, 0);
    for (const [x, z] of [[-1.35, 0.9], [1.35, 0.9], [-1.35, -0.9], [1.35, -0.9]]) { const w = mesh(h, cyl(0.42, 0.32), M.plastic("#1d1e22"), x, 0.42, z); w.rotation.x = Math.PI / 2; }
    for (const z of [-0.6, 0.6]) mesh(h, box(0.06, 0.2, 0.36), M.glow("#fff6d0", 1.4), 2.1, 0.95, z);
  },
  fence(g, o) {
    const h = holder(g, o), n = o.n || 8, c = o.color || "#f4f1ea";
    for (let i = 0; i < n; i++) mesh(h, rbox(0.16, 1.1, 0.16, 0.04), M.plastic(c), i * 0.9 - (n - 1) * 0.45, 0.55, 0);
    for (const y of [0.4, 0.85]) mesh(h, rbox((n - 1) * 0.9 + 0.3, 0.12, 0.08, 0.03), M.plastic(c), 0, y, 0);
  },
  building(g, o) {
    const h = holder(g, o), w = o.w || 8, d = o.d || 8, ht = o.h || 24, c = o.color || "#9aa7b8";
    const t = windows(c, !!o.lit).clone(); t.needsUpdate = true; t.repeat.set(Math.round(w / 2), Math.round(ht / 2.6));
    const m = mesh(h, box(w, ht, d), [M.tex(t), M.tex(t), M.plastic(shade(c, 0.8)), M.plastic(c), M.tex(t), M.tex(t)], 0, ht / 2, 0); m.castShadow = false;
  },
  sign(g, o) {
    const h = holder(g, o), text = o.text || "SHOP", bg = o.color || "#ffffff";
    const t = canvasTex(512, 192, (c, w, hh) => { c.fillStyle = bg; c.fillRect(0, 0, w, hh); c.fillStyle = o.ink || "#1b1b22"; c.font = `700 ${text.length > 8 ? 70 : 100}px Fredoka, Arial, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, w / 2, hh / 2 + 6); });
    if (!o.wall) for (const x of [-0.9, 0.9]) mesh(h, cyl(0.06, 2.2), M.plastic("#3b3f47"), x, 1.1, 0);
    mesh(h, box(2.4, 0.9, 0.1), [M.plastic(bg), M.plastic(bg), M.plastic(bg), M.plastic(bg), M.tex(t), M.plastic(bg)], 0, o.wall ? 0 : 2.4, 0);
  },
  // ---- indoors ----
  bed(g, o) {
    const h = holder(g, o), c = o.color || "#3a7bd5";
    mesh(h, rbox(1.6, 0.4, 2.6, 0.05), M.plastic(o.frame || "#8a5a34"), 0, 0.2, 0);
    mesh(h, rbox(1.5, 0.25, 2.5, 0.08), M.plastic("#f4f4f4"), 0, 0.52, 0);
    mesh(h, rbox(1.56, 0.12, 1.7, 0.05), M.plastic(c), 0, 0.66, 0.4);
    mesh(h, rbox(1.0, 0.18, 0.5, 0.08), M.plastic("#ffffff"), 0, 0.72, -0.95);
    mesh(h, rbox(1.6, 1.1, 0.14, 0.05), M.plastic(o.frame || "#8a5a34"), 0, 0.55, -1.3);
  },
  desk(g, o) {
    const h = holder(g, o), c = o.color || "#b07a46";
    mesh(h, rbox(2.0, 0.1, 0.9, 0.03), M.plastic(c), 0, 1.0, 0);
    for (const [x, z] of [[-0.9, -0.35], [0.9, -0.35], [-0.9, 0.35], [0.9, 0.35]]) mesh(h, box(0.1, 1.0, 0.1), M.plastic(shade(c, 0.8)), x, 0.5, z);
    if (o.computer !== false) { mesh(h, rbox(0.9, 0.6, 0.08, 0.03), M.plastic("#1d1e22"), 0, 1.45, -0.2); mesh(h, box(0.8, 0.5, 0.02), M.glow(o.screen || "#5fc8ff", 1.1), 0, 1.45, -0.15); mesh(h, box(0.1, 0.3, 0.1), M.plastic("#1d1e22"), 0, 1.15, -0.2); }
  },
  chair(g, o) { const h = holder(g, o), c = o.color || "#d63031"; mesh(h, rbox(0.7, 0.1, 0.7, 0.03), M.plastic(c), 0, 0.5, 0); mesh(h, rbox(0.7, 0.8, 0.1, 0.03), M.plastic(c), 0, 0.9, -0.32); for (const [x, z] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) mesh(h, box(0.07, 0.5, 0.07), M.plastic("#3b3f47"), x, 0.25, z); },
  table(g, o) { const h = holder(g, o), c = o.color || "#c89a64", w = o.w || 2.2; mesh(h, rbox(w, 0.12, 1.2, 0.04), M.plastic(c), 0, 0.95, 0); for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) for (const z of [-0.45, 0.45]) mesh(h, box(0.1, 0.95, 0.1), M.plastic(shade(c, 0.8)), x, 0.47, z); },
  sofa(g, o) { const h = holder(g, o), c = o.color || "#6d5acf"; mesh(h, rbox(2.6, 0.5, 1.0, 0.12), M.plastic(c), 0, 0.35, 0); mesh(h, rbox(2.6, 0.8, 0.3, 0.12), M.plastic(c), 0, 0.85, -0.38); for (const x of [-1.2, 1.2]) mesh(h, rbox(0.3, 0.7, 1.0, 0.12), M.plastic(shade(c, 0.9)), x, 0.6, 0); },
  tv(g, o) { const h = holder(g, o); mesh(h, rbox(2.2, 1.3, 0.12, 0.03), M.plastic("#16171b"), 0, o.y0 || 1.8, 0); mesh(h, box(2.05, 1.15, 0.02), o.on ? M.glow(o.screen || "#4fa3ff", 1.2) : M.plastic("#22252c", { roughness: 0.2 }), 0, o.y0 || 1.8, 0.07); },
  shelf(g, o) {
    const h = holder(g, o), c = o.color || "#8a5a34"; mesh(h, rbox(1.8, 2.2, 0.5, 0.03), M.plastic(c), 0, 1.1, 0);
    const bc = ["#d63031", "#0984e3", "#00b894", "#fdcb6e", "#6c5ce7"]; for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) mesh(h, box(0.22, 0.5, 0.35), M.plastic(bc[(i + r * 2) % 5]), -0.6 + i * 0.3, 0.45 + r * 0.65, 0.1);
  },
  rug(g, o) { const h = holder(g, o); mesh(h, rbox(o.w || 3, 0.04, o.d || 2, 0.02), M.plastic(o.color || "#e17055"), 0, 0.02, 0, false); },
  window(g, o) {
    const h = holder(g, o), w = o.w || 2, ht = o.h || 1.6;
    mesh(h, rbox(w + 0.2, ht + 0.2, 0.12, 0.03), M.plastic("#ffffff"), 0, o.y0 || 2, 0);
    mesh(h, box(w, ht, 0.04), M.glow(o.sky || "#9fd8ff", o.k || 1.1), 0, o.y0 || 2, 0.05);
    mesh(h, box(0.08, ht, 0.06), M.plastic("#ffffff"), 0, o.y0 || 2, 0.08);
  },
  door(g, o) { const h = holder(g, o); mesh(h, rbox(1.3, 2.4, 0.12, 0.03), M.plastic(o.frame || "#ffffff"), 0, 1.2, 0); mesh(h, rbox(1.1, 2.2, 0.1, 0.03), M.plastic(o.color || "#8a5a34"), 0, 1.1, 0.04); mesh(h, cyl(0.05, 0.12), M.plastic("#ffd23a"), 0.4, 1.1, 0.12).rotation.x = Math.PI / 2; },
  poster(g, o) {
    const h = holder(g, o), c = o.color || "#ff7675";
    const t = canvasTex(256, 340, (x, w, hh) => { x.fillStyle = c; x.fillRect(0, 0, w, hh); x.fillStyle = "#fff"; x.beginPath(); x.arc(w / 2, hh * 0.42, 70, 0, Math.PI * 2); x.fill(); x.fillStyle = shade(c, 0.6); x.fillRect(40, hh * 0.75, w - 80, 26); });
    mesh(h, box(1.0, 1.33, 0.03), [M.plastic(c), M.plastic(c), M.plastic(c), M.plastic(c), M.tex(t), M.plastic(c)], 0, o.y0 || 2.2, 0, false);
  },
  lockers(g, o) {
    const h = holder(g, o), n = o.n || 8, c = o.color || "#2f6fd6";
    const t = canvasTex(128, 256, (x, w, hh) => { x.fillStyle = c; x.fillRect(0, 0, w, hh); x.fillStyle = shade(c, 0.7); for (let i = 0; i < 4; i++) x.fillRect(34, 26 + i * 12, 60, 5); x.fillRect(96, 120, 10, 34); x.strokeStyle = shade(c, 0.6); x.lineWidth = 6; x.strokeRect(3, 3, w - 6, hh - 6); });
    for (let i = 0; i < n; i++) mesh(h, box(0.78, 2.3, 0.6), [M.plastic(c), M.plastic(c), M.plastic(c), M.plastic(c), M.tex(t), M.plastic(c)], i * 0.8 - (n - 1) * 0.4, 1.15, 0);
  },
  // ---- game things ----
  platform(g, o) { const h = holder(g, o); mesh(h, rbox(o.w || 3, o.h || 0.6, o.d || 3, 0.08), M.plastic(o.color || "#ff4757"), 0, -(o.h || 0.6) / 2, 0); },
  pad(g, o) { const h = holder(g, o); mesh(h, cyl(1.1, 0.16, 32), M.plastic("#c8ccd4"), 0, 0.08, 0); mesh(h, cyl(0.8, 0.05, 32), M.glow(o.color || "#3ab8ff", 1.3), 0, 0.18, 0); },
  coin(g, o) { const h = holder(g, o); const c = mesh(h, cyl(0.35, 0.08, 28), M.plastic("#ffcf3a", { metalness: 0.4, roughness: 0.25, emissive: "#6b4a00" }), 0, o.y0 || 1, 0); c.rotation.x = Math.PI / 2; },
  chest(g, o) { const h = holder(g, o); mesh(h, rbox(1.2, 0.7, 0.8, 0.05), M.plastic("#8a5a34"), 0, 0.35, 0); mesh(h, rbox(1.24, 0.3, 0.84, 0.1), M.plastic("#6b4226"), 0, 0.82, 0); mesh(h, box(0.2, 0.25, 0.06), M.plastic("#ffcf3a"), 0, 0.62, 0.42); },
  block(g, o) { const h = holder(g, o), [w, ht, d] = o.size || [1, 1, 1]; mesh(h, rbox(w, ht, d, 0.06), o.glow ? M.glow(o.color || "#ffffff", o.glow) : M.plastic(o.color || "#ffffff"), 0, ht / 2, 0); },
};

// ---------- sets: SETS.kind(group, opts, place) ----------
const GRASS = "#4caf3c";
const scatter = (g, kind, list, base = {}) => list.forEach(([x, z, extra]) => PROPS[kind](g, { at: [x, z], ...base, ...(extra || {}) }));
export const SETS = {
  /** a big studded green plate and a few trees far away */
  baseplate(g, o) {
    ground(g, studs(o.grass || GRASS), 400, 400, [200, 200]);
    if (o.trees !== false) scatter(g, "tree", [[-14, -18], [9, -22], [18, -12], [-22, -8], [2, -30], [-8, -26]]);
  },
  /** a street: baseplate grass, a road behind the actors, houses and trees on the far side, lamps and parked cars */
  town(g, o) {
    ground(g, studs(o.grass || GRASS), 400, 400, [200, 200]);
    ground(g, asphalt(), 400, 6, [100, 2], 0, -8, 0.01);
    for (let x = -60; x < 60; x += 4) mesh(g, box(2, 0.02, 0.22), M.plastic("#f5f1dc"), x, 0.02, -8, false);
    for (const z of [-4.5, -11.5]) mesh(g, box(400, 0.25, 1.2), M.plastic("#c9ccd2"), 0, 0.12, z, false);
    const hc = [["#f2e3c6", "#c0392b"], ["#cfe8ff", "#34495e"], ["#ffe1a8", "#8e44ad"], ["#e7f7d8", "#d35400"], ["#ffd6d6", "#2c3e50"], ["#e6e0ff", "#16a085"]];
    for (let i = -4; i <= 4; i++) { const [c, r] = hc[(i + 40) % hc.length]; PROPS.house(g, { at: [i * 9, -17], color: c, roof: r, lit: o.light === "night" }); }
    scatter(g, "tree", [[-13.5, -14], [-4.5, -14.5], [4.5, -14], [13.5, -14.6], [22, -14]]);
    scatter(g, "lamp", [[-9, -4.2], [3, -4.2], [15, -4.2]], { rot: 90, on: o.light === "night" || o.light === "sunset" });
    if (o.cars !== false) { PROPS.car(g, { at: [-6, -9.8], color: "#d63031" }); PROPS.car(g, { at: [10, -6.2], rot: 180, color: "#0984e3" }); }
    if (o.city) for (let i = 0; i < 8; i++) PROPS.building(g, { at: [-42 + i * 12, -60], h: 26 + ((i * 7) % 4) * 8, color: ["#9aa7b8", "#b7a9c9", "#a9c1b8"][i % 3], lit: o.light === "night" });
  },
  /** a park: grass, a sand path, trees, benches, a fence and flowers */
  park(g, o) {
    ground(g, studs(o.grass || GRASS), 400, 400, [200, 200]);
    ground(g, studs("#e2c48f"), 400, 2.6, [200, 1.3], 0, -3.2, 0.01);
    scatter(g, "tree", [[-7, -8], [6, -9], [-14, -6], [14, -7], [0, -14], [-20, -14], [20, -15]]);
    scatter(g, "bush", [[-3.5, -6.2], [3.5, -6.4], [9, -5.6]]);
    scatter(g, "flowers", [[-6, -5], [5.5, -5.2]]);
    PROPS.fence(g, { at: [0, -11], n: 30 });
    scatter(g, "lamp", [[-5, -4.8], [8, -4.8]], { rot: 90, on: o.light === "night" || o.light === "sunset" });
  },
  /** a room (bedroom by default): wood floor, three walls, a window; add furniture with place.add(...) */
  room(g, o) {
    const W = o.w || 10, Dp = o.d || 9, H = o.h || 4.2, wall = o.wall || "#cfe3ff", floor = o.floor || "#c8915a";
    ground(g, planks(floor), W, Dp + 6, [W / 2, (Dp + 6) / 2], 0, 1.5);
    mesh(g, box(W, H, 0.3), M.plastic(wall), 0, H / 2, -Dp / 2, false);
    for (const s of [-1, 1]) mesh(g, box(0.3, H, Dp + 6), M.plastic(shade(wall, 0.95)), s * W / 2, H / 2, 1.5, false);
    mesh(g, box(W, 0.25, 0.32), M.plastic("#ffffff"), 0, 0.12, -Dp / 2 + 0.02, false);
    mesh(g, box(W, 0.3, Dp + 6), M.plastic("#f4f4f4"), 0, H + 0.15, 1.5, false);
    if (o.window !== false) PROPS.window(g, { at: [o.windowX ?? 2.2, -Dp / 2 + 0.16], w: 2.2, h: 1.5, y0: 2.3, sky: o.light === "night" ? "#28306e" : "#9fd8ff" });
    if (o.ceilingLight !== false) mesh(g, cyl(0.5, 0.08, 24), M.glow("#fff4d6", 2), 0, H - 0.05, -0.5, false);
  },
  /** a school hall: checker floor, a long row of lockers on the back wall, light panels */
  hallway(g, o) {
    const H = 4, back = -2.8;
    ground(g, checker(o.floor || "#e9e4d8", o.floor2 || "#b9c2cf"), 60, 14, [30, 7], 0, 2);
    mesh(g, box(60, H, 0.3), M.plastic(o.wall || "#f3ead2"), 0, H / 2, back - 0.15, false);
    mesh(g, box(60, 1.0, 0.32), M.plastic(o.trim || "#8fb3d9"), 0, 0.5, back - 0.12, false);
    mesh(g, box(60, 0.3, 14), M.plastic("#f4f4f4"), 0, H + 0.15, 2, false);
    for (let x = -24; x <= 24; x += 6) mesh(g, box(1.6, 0.05, 0.8), M.glow("#fffaf0", 2.2), x, H - 0.02, 0.5, false);
    for (const x of [-14, 0, 14]) PROPS.lockers(g, { at: [x + 3.6, back + 0.32], n: 8, color: o.lockers || "#2f6fd6" });
    for (const x of [-14, 0, 14]) PROPS.door(g, { at: [x - 3.2, back + 0.05], color: "#6b4226" });
    PROPS.poster(g, { at: [-8.4, back + 0.02], color: "#ff7675", y0: 2.9 }); PROPS.poster(g, { at: [6.0, back + 0.02], color: "#74b9ff", y0: 2.9 });
  },
  /** an obstacle course: bright floating platforms over a lava floor */
  obby(g, o) {
    const lava = mesh(g, new THREE.PlaneGeometry(400, 400), M.glow("#ff5a1f", 1.4), 0, -6, 0, false); lava.rotation.x = -Math.PI / 2;
    const cs = ["#ff4757", "#ffa502", "#2ed573", "#1e90ff", "#a55eea"];
    PROPS.platform(g, { at: [0, 0], w: 5, d: 5, color: "#9aa3ad" });
    for (let i = 1; i < 9; i++) PROPS.platform(g, { at: [((i * 37) % 7) - 3, (i % 2 ? 0.6 : -0.4) * i * 0.3, -i * 4.2], w: 2.4, d: 2.4, color: cs[i % 5] });
  },
  /** nothing but sky (and an optional plate) */
  empty(g, o) { if (o.floor !== false) ground(g, studs(o.grass || "#9aa3ad"), 400, 400, [200, 200]); },
};
export const INDOOR = new Set(["room", "hallway"]);
