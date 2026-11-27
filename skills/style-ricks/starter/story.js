// story.js: the picture for a "ricks" style reel. One R.shot(...) per scene id in reel.json.
// This starter tells a true story: the Pig War (San Juan Island, 1859). Replace it with yours.
// Metres, local to each place: x = right, y = up, z = toward the camera. Ground is y = 0.
// The frame is tall and narrow: at fov 40 it shows about 0.41 x distance metres across, so keep
// two people within about +-0.9 m of the camera's look point at 7 m. API: skills/style-ricks/docs/api.md
import { R } from "./_toon/engine.js";

// ---------- people ----------
const skins = ["#ffe2c2", "#f5c9a0", "#ecd0b6", "#c99067"];
const yank = (i = 0) => R.look({ jacket: "#2f4f9e", pants: "#8aa0c4", boots: "#241726", hat: "cap", cap: "#2a376b", belt: "#f1efe6", buttons: "#e8c45a", rifle: true, skin: skins[i % 4] });
const brit = (i = 0) => R.look({ jacket: "#c0353a", pants: "#2b2f3d", boots: "#241726", hat: "shako", belt: "#f1efe6", buttons: "#e8c45a", rifle: true, skin: skins[(i + 1) % 4] });
const farmer = R.look({ jacket: "#5b86c0", pants: "#7a6244", boots: "#4a3426", hat: "cap", cap: "#9a7440", moustache: "#5a3a22" });
const farmerGun = { ...farmer, rifle: true };
const official = R.look({ jacket: "#b8323a", pants: "#2b2f3d", boots: "#241726", hat: "tophat", buttons: "#e8c45a", moustache: "#4a3020", build: "stout" });
const admiral = R.look({ jacket: "#1f2a4a", pants: "#1f2a4a", boots: "#17131c", hat: "shako_tall", buttons: "#e8c45a", sash: "#e0b84a", moustache: "#eeeeee", build: "stout" });
const ranger = R.look({ jacket: "#5d6b3a", pants: "#6b5a3e", boots: "#3a2a20", hat: "cap", cap: "#7a6a4a" });

// ---------- drawings (canvas cards) ----------
const PINK = "#f7a8b8", PINK2 = "#ec8aa2";
function pig(p, g, { dead = false, chew = 0 } = {}) {
  g.save();
  if (dead) { g.translate(300, 200); g.rotate(Math.PI); g.translate(-300, -230); }
  for (const x of [190, 250, 360, 410]) p.poly([[x - 22, 290], [x + 22, 290], [x + 20, 372], [x - 20, 372]], PINK2);
  p.arc(122, 190, 26, 22, 200, 520, 10);
  p.ell(290, 230, 175, 108, PINK);
  p.poly([[400, 118], [425, 52], [462, 112]], PINK2);
  p.ell(450, 190, 92, 88, PINK);
  p.ell(522, 208 + chew * 6, 40, 30, PINK2);
  p.dot(510, 206 + chew * 6, 7); p.dot(534, 206 + chew * 6, 7);
  if (dead) { for (const [a, b] of [[[452, 156], [474, 178]], [[474, 156], [452, 178]]]) p.stroke([a, b], 8); }
  else p.dot(466, 168, 10);
  p.arc(500, 252, 18, 8, 10, 170, 6);
  g.restore();
}
function usFlag(p, g, x, y, w, h) {
  for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? "#f4efe2" : "#c9373a"; g.fillRect(x, y + (i * h) / 7, w, h / 7 + 1); }
  g.fillStyle = "#2f4f9e"; g.fillRect(x, y, w * 0.42, h * 0.57);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) p.dot(x + w * 0.06 + c * w * 0.1, y + h * 0.1 + r * h * 0.17, 4, "#f4efe2");
  p.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], null, 8);
}
function ukFlag(p, g, x, y, w, h) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = "#2a3f8f"; g.fillRect(x, y, w, h);
  p.stroke([[x, y], [x + w, y + h]], h * 0.2, "#f4efe2"); p.stroke([[x + w, y], [x, y + h]], h * 0.2, "#f4efe2");
  p.stroke([[x, y], [x + w, y + h]], h * 0.07, "#c9373a"); p.stroke([[x + w, y], [x, y + h]], h * 0.07, "#c9373a");
  g.fillStyle = "#f4efe2"; g.fillRect(x + w * 0.4, y, w * 0.2, h); g.fillRect(x, y + h * 0.33, w, h * 0.34);
  g.fillStyle = "#c9373a"; g.fillRect(x + w * 0.44, y, w * 0.12, h); g.fillRect(x, y + h * 0.4, w, h * 0.2);
  g.restore();
  p.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], null, 8);
}
const pigCard = (pos, at, until, o = {}) => ({ draw: (p, g, u) => pig(p, g, { ...o, chew: o.chewing ? Math.round(u * 8) % 2 : 0 }), cw: 600, ch: 400, w: 1.4, pos, at, until, pop: o.pop, frames: o.chewing ? 16 : 0, dur: 2 });

// ---------- places ----------
R.place("stage", "stage", { light: "day", floor: "#f2d27a", wall: "#a8d4f0" });
R.place("farm", "field", { light: "day", seed: 4 })
  .add("house", { at: [-7, -6], style: 1 })
  .add("fence", { from: [-6, -2.5], to: [4, -2.5] })
  .add("tree", { at: [8, -7] })
  .custom((g, { THREE, M }) => {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(5, 0.22, 3.4), M("#7a5534")); bed.position.set(1.4, 0.11, 0.2); g.add(bed);
    const spud = M("#c9a066"), leaf = M("#5d9a3a");
    for (let i = 0; i < 18; i++) {
      const x = -0.6 + (i % 6) * 0.8, z = -1.1 + Math.floor(i / 6) * 1.1;
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), spud); s.position.set(x, 0.26, z); s.scale.set(1.3, 0.8, 1); g.add(s);
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), leaf); l.position.set(x + 0.2, 0.32, z - 0.25); g.add(l);
    }
  });
R.place("town", "town", { light: "day", seed: 3 });
R.place("shore", "river", { light: "day", width: 40, bridge: false, seed: 6 })
  .add("ship", { at: [-16, -4], flag: "#c9373a" })
  .add("ship", { at: [6, -9], flag: "#c9373a", yaw: 8 })
  .add("ship", { at: [26, -3], flag: "#c9373a", yaw: -6 });
R.place("camp", "field", { light: "golden", seed: 8 })
  .add("flag", { at: [-6.5, -3.5], color: "#2f4f9e", color2: "#f4efe2" })
  .add("flag", { at: [7, -6], color: "#c9373a", color2: "#f4efe2" });
R.place("office", "room", { light: "golden" })
  .add("table", { at: [0, 1.4] });
R.place("park", "field", { light: "day", seed: 11 })
  .add("tree", { at: [-6, -5] })
  .add("tree", { at: [7, -8] });

// ---------- shots (one per scene id in reel.json) ----------
R.shot("hook", {
  creep: 0.08,
  place: "stage",
  cam: [{ t: 0, pos: [0, 1.7, 9.5], look: [0, 1.4, 0], fov: 40 }, { t: 1, pos: [0, 1.4, 7.4], look: [0, 1.3, 0] }],
  cast: [
    { who: yank(1), at: [-0.95, 0], expr: "stern", act: [{ at: "pig", expr: "shock", hop: 0.25 }] },
    { who: brit(2), at: [0.95, 0], expr: "stern", act: [{ at: "pig", expr: "shock", hop: 0.25 }] },
  ],
  cards: [pigCard([0, 0.4, 1.2], "over", undefined, { pop: true })],
  boards: [{ text: "AMERICA", pos: [-0.72, 2.75, 0.3], at: "America", w: 1.25 }, { text: "BRITAIN", pos: [0.72, 2.95, 0.2], at: "Britain", w: 1.25 }],
  fx: [{ kind: "burst", at: "pig", pos: [0, 0.8, 1.1], size: 1.2 }],
  kick: ["war", "pig"],
  dof: 8,
});

R.shot("island", {
  place: "stage",
  cam: [{ t: 0, pos: [0, 2.2, 8.5], look: [0, 2.1, 0], fov: 40 }, { t: 1, pos: [0, 2.1, 7.2], look: [0, 2.1, 0] }],
  cards: [{
    cw: 900, ch: 600, w: 2.7, pos: [0, 1.5, 0], at: 0, pop: true,
    draw: (p, g) => {
      p.ell(450, 330, 430, 250, "#4fa8d8");
      p.poly([[180, 330], [260, 220], [420, 190], [560, 230], [700, 300], [660, 420], [480, 460], [300, 440]], "#7cc04f");
      for (const [x, y] of [[330, 290], [420, 260], [520, 300], [600, 340]]) { p.line([[x, y + 40], [x, y + 5]], "#7a5234", 8); p.ell(x, y, 30, 26, "#4f8a34"); }
    },
  }],
  boards: [
    { text: "OURS!", pos: [-0.6, 3.05, 0.4], at: "countries", w: 1.05, color: "#9ec0f0" },
    { text: "OURS!", pos: [0.6, 3.3, 0.5], at: "same", w: 1.05, color: "#f0a8a0" },
  ],
  kick: ["same"],
  dof: 6,
});

R.shot("potatoes", {
  creep: 0.08,
  place: "farm",
  cam: [{ t: 0, pos: [0.6, 1.9, 9.5], look: [0.6, 1.1, 0.8], fov: 40 }, { at: "pig", pos: [0.65, 1.6, 8.0], look: [0.65, 1.0, 0.8] }, { t: 1, pos: [0.7, 1.5, 7.4], look: [0.7, 1.0, 0.8] }],
  cast: [{ who: farmer, at: [-0.2, 1.7], expr: "smile", act: [{ at: "caught", expr: "shock", hop: 0.3 }] }],
  cards: [pigCard([1.4, 0.62, 1.7], 0, undefined, { chewing: true })],
  boards: [{ text: "BRITISH PIG", pos: [1.25, 1.75, 1.5], at: "British", w: 1.15 }],
  dof: 9,
});

R.shot("shot", {
  creep: 0.08,
  place: "farm",
  cam: [{ t: 0, pos: [0.6, 1.5, 7.9], look: [0.6, 1.0, 1.2], fov: 40 }, { t: 1, pos: [0.6, 1.4, 7.3], look: [0.6, 1.0, 1.2] }],
  cast: [{ who: farmerGun, at: [-0.2, 1.7], expr: "stern", act: [{ at: "shot", expr: "nervous" }] }],
  cards: [pigCard([1.4, 0.62, 1.7], 0, "shot", { chewing: true }), pigCard([1.4, 0.62, 1.7], "shot", undefined, { dead: true })],
  fx: [{ kind: "burst", at: "shot", pos: [0.3, 1.2, 1.9], size: 0.9 }, { kind: "puff", at: "shot", pos: [1.4, 0.7, 1.7], size: 0.8 }],
  kick: ["shot"],
  flash: true,
  dof: 7,
});

R.shot("money", {
  creep: 0.08,
  place: "town",
  cam: [{ t: 0, pos: [0, 1.7, 7.6], look: [0, 1.6, 0], fov: 40 }, { t: 1, pos: [0, 1.6, 6.3], look: [0, 1.6, 0] }],
  cast: [
    { who: farmer, at: [-0.75, 0], expr: "smile", act: [{ at: "hundred", expr: "shock", hop: 0.3 }] },
    { who: official, at: [0.75, 0], expr: "stern", act: [{ at: "British", expr: "stern" }] },
  ],
  boards: [{ text: "$10", pos: [-0.62, 2.85, 0.3], at: "ten", w: 0.9 }, { text: "$100", pos: [0.62, 3.1, 0.4], at: "hundred", w: 1.0, color: "#f0a8a0" }],
  kick: ["hundred"],
  dof: 10,
});

R.shot("armies", {
  place: "shore",
  cam: [{ t: 0, pos: [-7, 1.8, 31], look: [-1, 1.3, 24], fov: 40 }, { at: "Britain", pos: [-4, 2.4, 33], look: [-1, 1.6, 23] }, { t: 1, pos: [2, 4.5, 36], look: [5, 4, -6] }],
  crowd: { n: 9, at: [-2, 24], size: [3, 4], looks: [0, 1, 2, 3].map(yank), mode: "march", walk: [7, 0], expr: "stern" },
  boards: [{ text: "3 WARSHIPS", pos: [6, 10, -4], at: "three", w: 5 }],
  kick: ["warships"],
  focus: [0, 1.3, 24],
  dof: 4,
});

const usSquad = { n: 8, at: [-1.3, 1.5], size: [1.6, 2], looks: [0, 1, 2, 3].map(yank), expr: "stern", seed: 2 };
const ukArmy = { n: 24, at: [1.9, -1.5], size: [3, 5], looks: [0, 1, 2, 3].map(brit), expr: "stern", seed: 5 };
R.shot("standoff", {
  creep: 0.08,
  place: "camp",
  cam: [{ t: 0, pos: [0, 3.0, 16], look: [0.2, 1.6, 0], fov: 42 }, { t: 1, pos: [0, 2.6, 13], look: [0.2, 1.6, 0] }],
  crowd: [usSquad, ukArmy],
  boards: [{ text: "461", pos: [-1.3, 3.5, 1.5], at: "four", w: 1.3, color: "#9ec0f0" }, { text: "2,140", pos: [1.9, 4.2, -1.5], at: "two", w: 1.8, color: "#f0a8a0" }],
  kick: ["thousand"],
  dof: 18,
});

R.shot("admiral", {
  place: "office",
  cam: [{ t: 0, pos: [0, 1.7, 6.6], look: [0, 1.4, 0], fov: 40 }, { t: 1, pos: [0, 1.6, 5.6], look: [0, 1.4, 0] }],
  cast: [{ who: admiral, at: [0, 0], expr: "stern", act: [{ at: "refused", expr: "stern", hop: 0.15 }, { at: "pig", expr: "smile_closed", look: 0 }] }],
  boards: [{ text: "NO.", pos: [0.7, 2.6, 0.5], at: "refused", w: 0.85 }],
  kick: ["refused"],
  dof: 6,
});

R.shot("stayed", {
  creep: 0.08,
  place: "camp",
  cam: [{ t: 0, pos: [-2, 2.4, 13], look: [-0.4, 1.6, 0], fov: 42 }, { t: 1, pos: [2, 2.4, 13], look: [0.6, 1.6, 0] }],
  crowd: [{ ...usSquad, expr: "dazed", n: 6 }, { ...ukArmy, expr: "dazed", n: 14, size: [2.6, 4] }],
  boards: [{ text: "12 YEARS", pos: [0.2, 3.9, 0], at: "twelve", w: 2.4 }],
  kick: ["twelve"],
  dof: 14,
});

R.shot("casualty", {
  place: "stage",
  cam: [{ t: 0, pos: [0, 1.6, 6.5], look: [0, 1.1, 0], fov: 40 }, { t: 1, pos: [0, 1.2, 4.4], look: [0, 0.9, 0] }],
  cast: [{ who: yank(1), at: [-0.9, -0.8], expr: "pained" }, { who: brit(2), at: [0.9, -0.8], expr: "pained" }],
  cards: [
    pigCard([0, 0.47, 0.4], 0, undefined, { dead: true }),
    { cw: 300, ch: 500, w: 0.8, pos: [0, 1.45, 0.45], at: "casualty", frames: 20, dur: 2, draw: (p, g, u) => { p.ell(150, 420 - u * 300, 80, 22, null, 10); p.ell(150, 420 - u * 300, 80, 22, null, 0); g.strokeStyle = "#ffd65a"; g.lineWidth = 8; g.beginPath(); g.ellipse(150, 420 - u * 300, 80, 22, 0, 0, Math.PI * 2); g.stroke(); } },
  ],
  kick: ["pig"],
  dof: 6,
});

R.shot("flag", {
  place: "park",
  cam: [{ t: 0, pos: [2.2, 1.2, 8], look: [0, 2.6, 0], fov: 42 }, { t: 1, pos: [1.6, 1.0, 6.4], look: [0, 3.6, 0] }],
  cast: [{ who: ranger, at: [-1.1, 0.6], expr: "smile", act: [{ at: "British", expr: "smile_closed" }] }],
  crowd: { n: 5, at: [3, -2], size: [4, 2], seed: 9, expr: "smile" },
  cards: [{
    cw: 300, ch: 1500, w: 1.2, pos: [0, 3, 0], at: 0, frames: 30, dur: 2.6, yaw: 0,
    draw: (p, g, u) => {
      p.line([[40, 1490], [40, 20]], "#e9e4d8", 14);
      p.dot(40, 18, 16, "#e8c45a");
      const y = 1150 - Math.min(1, u * 1.1) * 1080;
      ukFlag(p, g, 52, y, 230, 140);
    },
  }],
  dof: 9,
});
