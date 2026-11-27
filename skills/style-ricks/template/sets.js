// Sets and props for the "ricks" style (MIT): a painted storybook world built from simple shapes and
// canvas-painted textures, shaded in two tones so the ink pass can outline it.
// Every builder takes (group, opts). Positions are in metres, local to the place: x = right, z = toward the
// default camera, y = up. Ground level is y = 0.
import * as THREE from "three";
import { twoTone } from "./shade.js";
import { rep, rng, grassHD, cobbleHD, planksHD, stoneHD, roofHD, facadeHD, beamHD, waterNear, ctex } from "./paint.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const D2R = Math.PI / 180;
const cache = new Map();
/** two-tone material: M("#c47a5c") or M({ color, map }) */
export const M = (o, key) => {
  if (typeof o === "string") o = { color: o };
  const k = key || JSON.stringify({ c: o.color, m: o.map ? o.map.uuid : null, s: o.side });
  if (!cache.has(k)) cache.set(k, twoTone(new THREE.MeshLambertMaterial({ color: o.color || "#ffffff", map: o.map || null, side: o.side ?? THREE.FrontSide })));
  return cache.get(k);
};
const tex = (t, x, y) => rep(t, x, y);
const mesh = (g, geo, mat, pos = [0, 0, 0], rotY = 0, shadow = true) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.rotation.y = rotY * D2R;
  m.castShadow = shadow; m.receiveShadow = true; g.add(m); return m;
};
const box = (g, w, h, d, mat, pos, rotY = 0, shadow = true) => mesh(g, new THREE.BoxGeometry(w, h, d), mat, [pos[0], pos[1] + h / 2, pos[2]], rotY, shadow);
const cyl = (g, r0, r1, h, mat, pos, seg = 16) => mesh(g, new THREE.CylinderGeometry(r0, r1, h, seg), mat, [pos[0], pos[1] + h / 2, pos[2]]);
const quad = (a, b, c, d, u = 1, v = 1) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((p) => [p.x, p.y, p.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  g.computeVertexNormals(); return g;
};
const tri = (a, b, c) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c].flatMap((p) => [p.x, p.y, p.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
  g.computeVertexNormals(); return g;
};
const group = (parent, at = [0, 0], yaw = 0, s = 1, y = 0) => { const g = new THREE.Group(); g.position.set(at[0], y, at[1]); g.rotation.y = yaw * D2R; g.scale.setScalar(s); parent.add(g); return g; };

// ---------------- props ----------------
const HOUSE_STYLES = [
  { wall: "#ecdab2", shutter: "#3f6fb5", roof: "#d27a62" },
  { wall: "#d8a95f", shutter: "#2f6a43", roof: "#b8644f" },
  { wall: "#c47a5c", shutter: "#2f5f6a", roof: "#8f97a8" },
  { wall: "#efdcb8", shutter: "#2f5f6a", roof: "#c9775a", timber: true },
  { wall: "#ddbd78", shutter: "#5a3b2a", roof: "#d27a62" },
  { wall: "#cc9a6c", shutter: "#3f6fb5", roof: "#8e7aa0" },
  { wall: "#e2c49a", shutter: "#8c3b4a", roof: "#c9775a" },
  { wall: "#e3d2b8", shutter: "#2f6a43", roof: "#8f97a8", brick: true },
];
export const PROPS = {
  /** gabled house. { at:[x,z], yaw (deg, 0 = front faces +z), w, d, h, style: 0-7 or {wall, shutter, roof} } */
  house(parent, o = {}) {
    const g = group(parent, o.at, o.yaw), w = o.w ?? 7, d = o.d ?? 6, h = o.h ?? 7.6;
    const st = typeof o.style === "object" ? { ...HOUSE_STYLES[0], ...o.style } : HOUSE_STYLES[(o.style ?? 0) % HOUSE_STYLES.length];
    const key = `${st.wall}${st.shutter}${st.brick ? "b" : ""}${st.timber ? "t" : ""}`;
    const front = M({ map: facadeHD(`f${key}_${w}_${h}`, w, h, { ...st, door: o.door !== false }) });
    const side = M({ map: facadeHD(`s${key}_${d}_${h}`, d, h, st) });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, M(st.wall), M(st.wall), front, side]);
    m.position.y = h / 2; m.castShadow = m.receiveShadow = true; g.add(m);
    const hw = w / 2, hd = d / 2, rh = d * 0.42, ov = 0.35, wall = M(st.wall), rm = M({ map: roofHD(st.roof, st.roof === "#8f97a8"), side: THREE.DoubleSide });
    const add = (geo, mat) => { const x = new THREE.Mesh(geo, mat); x.castShadow = x.receiveShadow = true; g.add(x); };
    add(tri(V(-hw, h, -hd), V(-hw, h, hd), V(-hw, h + rh, 0)), wall);
    add(tri(V(hw, h, hd), V(hw, h, -hd), V(hw, h + rh, 0)), wall);
    const ru = (w + 2 * ov) / 4, rv = Math.hypot(hd + ov, rh) / 4;
    add(quad(V(-hw - ov, h - 0.25, hd + ov), V(hw + ov, h - 0.25, hd + ov), V(hw + ov, h + rh, 0), V(-hw - ov, h + rh, 0), ru, rv), rm);
    add(quad(V(hw + ov, h - 0.25, -hd - ov), V(-hw - ov, h - 0.25, -hd - ov), V(-hw - ov, h + rh, 0), V(hw + ov, h + rh, 0), ru, rv), rm);
    const trim = M("#efe3c8");
    box(g, w + 0.14, 0.45, d + 0.14, M({ map: stoneHD("copeHD") }), [0, -0.05, 0]);
    box(g, w + 0.24, 0.27, d + 0.24, trim, [0, h - 0.52, 0]);
    const cx = hw * 0.45 * ((o.style ?? 0) % 2 ? 1 : -1);
    box(g, 0.8, rh * 0.7 + 1.1, 0.8, M("#a8563f"), [cx, h + rh * 0.3, -hd * 0.35]);
    box(g, 1.04, 0.16, 1.04, M("#9a8778"), [cx, h + rh + 1.1, -hd * 0.35]);
    return g;
  },
  /** round storybook tree. { at, s (scale), color, seed } */
  tree(parent, o = {}) {
    const g = group(parent, o.at, 0, o.s ?? 1), r = rng(o.seed ?? Math.round((o.at?.[0] ?? 0) * 13 + (o.at?.[1] ?? 0) * 7)), col = o.color || ["#5d9a3a", "#6aa843", "#4f8a34"][Math.floor(r() * 3)];
    cyl(g, 0.22, 0.32, 3.2, M("#7a5234"), [0, 0, 0], 10);
    const leaf = M(col);
    for (let i = 0; i < 3; i++) { const s = 1.5 + r() * 0.7, m = mesh(g, new THREE.SphereGeometry(s, 18, 12), leaf, [(r() - 0.5) * 1.4, 3.6 + i * 0.75 + r() * 0.4, (r() - 0.5) * 1.2]); m.scale.y = 0.85; }
    return g;
  },
  bush(parent, o = {}) {
    const g = group(parent, o.at, 0, o.s ?? 1);
    const m = mesh(g, new THREE.SphereGeometry(0.9, 16, 10), M(o.color || "#5d9a3a"), [0, 0.55, 0]); m.scale.set(1.3, 0.75, 1);
    return g;
  },
  /** street lamp. { at, s } */
  lamp(parent, o = {}) {
    const g = group(parent, o.at, 0, o.s ?? 1), iron = M("#3a3b44");
    cyl(g, 0.07, 0.1, 3.6, iron, [0, 0, 0], 10);
    box(g, 0.45, 0.55, 0.45, M("#ffe6a8"), [0, 3.6, 0]);
    box(g, 0.6, 0.1, 0.6, iron, [0, 4.15, 0]);
    return g;
  },
  /** wooden fence from a to b. { from:[x,z], to:[x,z], color } */
  fence(parent, o = {}) {
    const [x0, z0] = o.from || [-5, 0], [x1, z1] = o.to || [5, 0], len = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(-(z1 - z0), x1 - x0) / D2R;
    const g = group(parent, [x0, z0], yaw), wood = M(o.color || "#b98a5a"), n = Math.max(2, Math.round(len / 1.6));
    for (let i = 0; i <= n; i++) box(g, 0.14, 1.1, 0.14, wood, [(i / n) * len, 0, 0]);
    for (const y of [0.4, 0.8]) box(g, len, 0.12, 0.06, wood, [len / 2, y, 0.06]);
    return g;
  },
  /** hand cart. { at, yaw, color } */
  cart(parent, o = {}) {
    const g = group(parent, o.at, o.yaw ?? 0, o.s ?? 1), wood = M({ map: tex(planksHD(), 1, 1) }), dark = M("#5a3b2a");
    box(g, 2.2, 0.7, 1.3, wood, [0, 0.55, 0]);
    for (const s of [-1, 1]) { const wh = mesh(g, new THREE.CylinderGeometry(0.55, 0.55, 0.12, 20), M(o.color || "#c9773a"), [0, 0.55, s * 0.72]); wh.rotation.x = Math.PI / 2; }
    box(g, 1.6, 0.08, 0.08, dark, [1.8, 0.85, 0.4]); box(g, 1.6, 0.08, 0.08, dark, [1.8, 0.85, -0.4]);
    return g;
  },
  barrel(parent, o = {}) {
    const g = group(parent, o.at, 0, o.s ?? 1);
    cyl(g, 0.42, 0.42, 1.0, M("#a8743f"), [0, 0, 0], 18);
    for (const y of [0.15, 0.8]) cyl(g, 0.44, 0.44, 0.07, M("#4a4048"), [0, y, 0], 18);
    return g;
  },
  crate(parent, o = {}) {
    const g = group(parent, o.at, o.yaw ?? 0, o.s ?? 1);
    box(g, 0.9, 0.9, 0.9, M({ map: tex(planksHD(), 0.5, 0.5) }), [0, 0, 0]);
    return g;
  },
  bench(parent, o = {}) {
    const g = group(parent, o.at, o.yaw ?? 0, o.s ?? 1), wood = M("#a8743f"), iron = M("#3a3b44");
    box(g, 2, 0.1, 0.5, wood, [0, 0.45, 0]); box(g, 2, 0.4, 0.08, wood, [0, 0.6, -0.22]);
    for (const s of [-1, 1]) box(g, 0.08, 0.45, 0.45, iron, [s * 0.85, 0, 0]);
    return g;
  },
  /** table. { at, yaw, w, d, color } */
  table(parent, o = {}) {
    const g = group(parent, o.at, o.yaw ?? 0, o.s ?? 1), w = o.w ?? 1.8, d = o.d ?? 1, wood = M(o.color || "#9a6a3e");
    box(g, w, 0.1, d, wood, [0, 0.78, 0]);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(g, 0.1, 0.78, 0.1, wood, [sx * (w / 2 - 0.1), 0, sz * (d / 2 - 0.1)]);
    return g;
  },
  chair(parent, o = {}) {
    const g = group(parent, o.at, o.yaw ?? 0, o.s ?? 1), wood = M(o.color || "#8a5a32");
    box(g, 0.5, 0.08, 0.5, wood, [0, 0.46, 0]); box(g, 0.5, 0.6, 0.06, wood, [0, 0.5, -0.22]);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(g, 0.06, 0.46, 0.06, wood, [sx * 0.2, 0, sz * 0.2]);
    return g;
  },
  /** flag on a pole. { at, h, color, color2 } */
  /** sailing warship. { at, yaw, s, flag (colour) } sits on water at y = 0 */
  ship(parent, o = {}) {
    const g = group(parent, o.at, o.yaw ?? 0, o.s ?? 1, o.y ?? -0.6), hull = M("#5b3a2a"), wood = M("#c99a5e"), sail = M("#f4efe2");
    box(g, 14, 2.4, 4, hull, [0, 0, 0]);
    box(g, 14.2, 0.5, 4.2, M("#2f2a33"), [0, 1.3, 0]);
    for (let i = -5; i <= 5; i++) for (const sz of [-1, 1]) box(g, 0.5, 0.4, 0.1, M("#1d1a22"), [i * 1.1, 0.8, sz * 2.03], 0, false);
    box(g, 12.5, 0.2, 3.6, wood, [0, 2.4, 0]);
    box(g, 3, 1.4, 3.8, hull, [-5.5, 2.4, 0]);
    for (const [x, h] of [[-3.5, 9], [1, 11], [5, 8]]) {
      cyl(g, 0.16, 0.2, h, wood, [x, 2.4, 0], 8);
      for (const k of [0.35, 0.68]) box(g, 0.5, h * 0.26, 3.6 - k * 1.2, sail, [x + 0.3, 2.4 + h * k - h * 0.13, 0], 0);
    }
    const f = ctex(`shipflag${o.flag}`, 128, 80, (c) => { c.fillStyle = o.flag || "#c9373a"; c.fillRect(0, 0, 128, 80); });
    mesh(g, new THREE.PlaneGeometry(1.6, 1), M({ map: f, side: THREE.DoubleSide }), [1.85, 2.4 + 11 - 0.6, 0], 0);
    return g;
  },
  flag(parent, o = {}) {
    const g = group(parent, o.at, o.yaw ?? 0, o.s ?? 1), h = o.h ?? 6;
    cyl(g, 0.06, 0.08, h, M("#e9e4d8"), [0, 0, 0], 8);
    const t = ctex(`flag${o.color}${o.color2}`, 256, 160, (c) => { c.fillStyle = o.color || "#c9373a"; c.fillRect(0, 0, 256, 160); c.fillStyle = o.color2 || "#f4efe2"; c.fillRect(0, 60, 256, 40); });
    mesh(g, new THREE.PlaneGeometry(1.8, 1.1), M({ map: t, side: THREE.DoubleSide }), [0.92, h - 0.65, 0]);
    return g;
  },
  well(parent, o = {}) {
    const g = group(parent, o.at, o.yaw ?? 0, o.s ?? 1);
    cyl(g, 0.9, 0.95, 0.9, M({ map: tex(stoneHD("wallHD"), 2, 0.5) }), [0, 0, 0], 20);
    for (const s of [-1, 1]) box(g, 0.12, 2.2, 0.12, M("#7a5234"), [s * 0.85, 0, 0]);
    const roof = mesh(g, new THREE.ConeGeometry(1.3, 0.8, 4), M("#b8644f"), [0, 2.6, 0]); roof.rotation.y = Math.PI / 4;
    return g;
  },
  rock(parent, o = {}) {
    const g = group(parent, o.at, o.yaw ?? 0, o.s ?? 1);
    const m = mesh(g, new THREE.SphereGeometry(0.8, 12, 8), M(o.color || "#a39a8e"), [0, 0.3, 0]); m.scale.set(1.2, 0.7, 1);
    return g;
  },
  /** big soft hill for the background. { at, r, h, color } */
  hill(parent, o = {}) {
    const m = mesh(parent, new THREE.SphereGeometry(1, 32, 16), M(o.color || "#7fb24f"), [o.at?.[0] ?? 0, -(o.sink ?? 0.15) * (o.h ?? 20), o.at?.[1] ?? -150], 0, false);
    m.scale.set(o.r ?? 70, o.h ?? 20, (o.r ?? 70) * 0.7);
    return m;
  },
  boat(parent, o = {}) {
    const g = group(parent, o.at, o.yaw ?? 0, o.s ?? 1, o.y ?? 0);
    const hull = mesh(g, new THREE.CylinderGeometry(0.8, 0.5, 3.2, 16, 1, false, 0, Math.PI), M(o.color || "#b5653f"), [0, 0.4, 0]);
    hull.rotation.set(0, 0, Math.PI / 2); hull.rotation.order = "ZXY"; hull.rotateX(Math.PI);
    return g;
  },
  /** box in any colour (buildings far away, counters, blocks). { at, w, h, d, color, y, yaw } */
  block(parent, o = {}) { return box(parent, o.w ?? 1, o.h ?? 1, o.d ?? 1, M(o.color || "#d8c3a0"), [o.at?.[0] ?? 0, o.y ?? 0, o.at?.[1] ?? 0], o.yaw ?? 0); },
};

// ---------------- ground helpers ----------------
const ground = (g, kind = "grass", size = 400, at = [0, 0], y = 0) => {
  const t = kind === "cobble" ? tex(cobbleHD(), size / 12, size / 12) : kind === "planks" ? tex(planksHD(), size / 5, size / 5) : kind === "stone" ? tex(stoneHD("tstoneHD"), size / 6, size / 6) : tex(grassHD(), size / 10, size / 10);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), M({ map: t }));
  m.rotation.x = -Math.PI / 2; m.position.set(at[0], y, at[1]); m.receiveShadow = true; g.add(m); return m;
};
const strip = (g, kind, w, l, at = [0, 0], yaw = 0, y = 0.01) => {
  const t = kind === "cobble" ? tex(cobbleHD(), w / 6, l / 6) : kind === "planks" ? tex(planksHD(), w / 4, l / 4) : tex(stoneHD("tstoneHD"), w / 5, l / 5);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), M({ map: t }));
  m.rotation.set(-Math.PI / 2, 0, yaw * D2R); m.position.set(at[0], y, at[1]); m.receiveShadow = true; g.add(m); return m;
};
const backHills = (g, seed = 1) => {
  const r = rng(seed * 17 + 3);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + r() * 0.4, d = 170 + r() * 90;
    PROPS.hill(g, { at: [Math.cos(a) * d, Math.sin(a) * d], r: 60 + r() * 50, h: 18 + r() * 22, color: ["#7fb24f", "#6fa648", "#8cbc5a"][i % 3] });
  }
};

// ---------------- sets ----------------
export const SETS = {
  /** cobbled street running along z with houses on both sides. opts: { houses: 5, seed, width (street), trees: true } */
  town(g, o = {}) {
    const r = rng((o.seed ?? 1) * 31 + 7), n = o.houses ?? 5, sw = o.width ?? 8;
    ground(g, "grass", 500); strip(g, "cobble", sw + 6, n * 9 + 30, [0, -n * 4.5 + 8]);
    for (const side of [-1, 1]) for (let i = 0; i < n; i++) {
      const w = 6.5 + r() * 2, d = 6 + r() * 1.5, h = [7, 8.4, 9.8][Math.floor(r() * 3)];
      PROPS.house(g, { at: [side * (sw / 2 + 3 + d / 2), 6 - i * 9], yaw: side * -90, w, d, h, style: Math.floor(r() * 8) });
      if (i % 2 === 0) PROPS.lamp(g, { at: [side * (sw / 2 + 0.6), 3 - i * 9] });
    }
    for (let i = 0; i < 4; i++) PROPS.barrel(g, { at: [(r() > 0.5 ? 1 : -1) * (sw / 2 + 1.2), -2 - r() * n * 8] });
    if (o.trees !== false) for (let i = 0; i < 10; i++) PROPS.tree(g, { at: [(r() > 0.5 ? 1 : -1) * (sw / 2 + 14 + r() * 20), 10 - r() * 70], s: 1 + r() * 0.5 });
    backHills(g, o.seed ?? 1);
  },
  /** open countryside: grass, a dirt path, trees, a fence. opts: { seed, path: true, fence: true } */
  field(g, o = {}) {
    const r = rng((o.seed ?? 2) * 31 + 7);
    ground(g, "grass", 500);
    if (o.path !== false) { const p = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 200), M("#d2b48a")); p.rotation.x = -Math.PI / 2; p.position.set(0, 0.012, -60); p.receiveShadow = true; g.add(p); }
    if (o.fence !== false) PROPS.fence(g, { from: [-30, -6], to: [-2.5, -6] }), PROPS.fence(g, { from: [2.5, -6], to: [30, -6] });
    for (let i = 0; i < 18; i++) { const x = (r() > 0.5 ? 1 : -1) * (6 + r() * 40), z = 8 - r() * 90; PROPS.tree(g, { at: [x, z], s: 0.9 + r() * 0.6 }); }
    for (let i = 0; i < 8; i++) PROPS.bush(g, { at: [(r() - 0.5) * 30, -8 - r() * 30], s: 0.7 + r() * 0.6 });
    backHills(g, o.seed ?? 2);
  },
  /** a river along x with grassy banks and a wooden footbridge across it at x = 0. opts: { bridge: true, width } */
  river(g, o = {}) {
    const rw = o.width ?? 14, half = rw / 2;
    for (const s of [-1, 1]) ground(g, "grass", 500, [0, s * (250 + half)]);
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(500, rw), M("#6f7d5a")); bed.rotation.x = -Math.PI / 2; bed.position.y = -1.6; g.add(bed);
    const wt = waterNear().clone(); wt.repeat.set(40, 1.2); wt.needsUpdate = true;
    wt.wrapS = wt.wrapT = THREE.RepeatWrapping;
    const water = new THREE.Mesh(new THREE.PlaneGeometry(500, rw), new THREE.MeshBasicMaterial({ color: o.water || "#2f9fc4", fog: true }));
    water.rotation.x = -Math.PI / 2; water.position.y = -0.7; g.add(water);
    const marks = new THREE.Mesh(new THREE.PlaneGeometry(500, rw), new THREE.MeshBasicMaterial({ color: "#eafcff", alphaMap: wt, transparent: true, depthWrite: false, fog: true, opacity: 0.9 }));
    marks.rotation.x = -Math.PI / 2; marks.position.y = -0.68; g.add(marks);
    g.userData.water = wt;
    for (const s of [-1, 1]) box(g, 500, 1.7, 0.6, M({ map: tex(stoneHD("wallHD"), 120, 0.5) }), [0, -1.6, s * (half + 0.3)], 0, false);
    if (o.bridge !== false) {
      const wood = M({ map: tex(planksHD(), 1, 3) }), beam = M({ map: tex(beamHD(), 1, 1) });
      box(g, 3, 0.25, rw + 4, wood, [0, 0.1, 0]);
      for (const s of [-1, 1]) { box(g, 0.12, 0.12, rw + 4, beam, [s * 1.4, 1.0, 0]); for (let z = -half - 2; z <= half + 2; z += 2) box(g, 0.14, 1.0, 0.14, beam, [s * 1.4, 0.1, z]); }
      for (const z of [-half / 2, half / 2]) box(g, 2.6, 1.9, 0.6, M({ map: tex(stoneHD("wallHD"), 1, 1) }), [0, -1.6, z], 0, false);
    }
    const r = rng(5);
    for (let i = 0; i < 16; i++) PROPS.tree(g, { at: [(r() - 0.5) * 120, (r() > 0.5 ? 1 : -1) * (half + 6 + r() * 30)], s: 0.9 + r() * 0.6 });
    backHills(g, 3);
  },
  /** a room seen from the open fourth wall (+z). opts: { wall, floor: planks|stone, w, d, h, window: true, bg } */
  room(g, o = {}) {
    const w = o.w ?? 10, d = o.d ?? 8, h = o.h ?? 4.2, wall = M(o.wall || "#d9b98c"), trim = M(o.trim || "#7a4e33");
    o.indoor = true;
    ground(g, o.floor || "planks", Math.max(w, d) + 2, [0, 0]).position.y = 0.001;
    const back = box(g, w, h, 0.2, wall, [0, 0, -d / 2], 0, false); back.castShadow = false;
    for (const s of [-1, 1]) box(g, 0.2, h, d, wall, [s * w / 2, 0, 0], 0, false);
    box(g, w, 0.9, 0.06, trim, [0, 0, -d / 2 + 0.13], 0, false);
    for (const s of [-1, 1]) box(g, 0.06, 0.9, d, trim, [s * (w / 2 - 0.13), 0, 0], 0, false);
    if (o.window !== false) {
      box(g, 2.2, 1.8, 0.08, M("#5a3b2a"), [-w / 4, 1.5, -d / 2 + 0.12], 0, false);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 1.25, 1.4), fog: false }));
      pane.position.set(-w / 4, 2.4, -d / 2 + 0.17); g.add(pane);
      box(g, 0.08, 1.5, 0.04, M("#5a3b2a"), [-w / 4, 1.65, -d / 2 + 0.19], 0, false);
    }
    box(g, 1.2, 2.3, 0.08, M("#6b4430"), [w / 4, 0, -d / 2 + 0.12], 0, false);
    const frame = box(g, 1.1, 0.8, 0.06, M("#c9a04a"), [w / 4 + 2, 2.2, -d / 2 + 0.12], 0, false);
    frame.castShadow = false;
  },
  /** a simple coloured stage (cyclorama) for close-ups, diagrams and "explainer" moments. opts: { color, floor } */
  stage(g, o = {}) {
    o.indoor = true;
    const col = o.color || "#e9c46a";
    const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 48), M(o.floor || col)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
    const wallG = new THREE.CylinderGeometry(22, 22, 40, 48, 1, true, Math.PI * 0.6, Math.PI * 0.8);
    const wall = new THREE.Mesh(wallG, M({ color: o.wall || col, side: THREE.BackSide })); wall.position.y = 20; g.add(wall);
  },
  /** nothing but ground and sky: build your own with .add() and .custom(). opts: { ground: grass|cobble|planks|stone|none } */
  empty(g, o = {}) {
    if (o.ground !== "none") ground(g, o.ground || "grass", 500);
    if (o.hills !== false) backHills(g, o.seed ?? 4);
  },
};
