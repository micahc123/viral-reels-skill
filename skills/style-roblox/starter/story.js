// Starter story for the "roblox" style: "The Zero". One R.shot per scene id in reel.json.
// Copy the patterns, not the story. Every option is in the skill's docs/api.md.
import { R } from "./_toon/engine.js";

// ---- the world: one place per location the story names ----
R.place("street", "town");
R.place("park", "park", { light: "sunset" }).add("bench", { at: [0, -0.35] });
R.place("bedroom", "room", { wall: "#cfe3ff" }).add("bed", { at: [-2.2, -2.4], color: "#2f6fd6" }).add("desk", { at: [2.4, -3.6] }).add("chair", { at: [2.4, -2.7], rot: 180 })
  .add("shelf", { at: [-4.4, -1.2], rot: 90 }).add("rug", { at: [0, 0.2], w: 3.4, d: 2.4, color: "#ff8a5c" }).add("poster", { at: [-0.6, -4.33], color: "#a55eea" });
R.place("school", "hallway");
R.place("nowhere", "baseplate", { light: "sunset", trees: false });

// ---- the cast ----
const NOAH = R.look({ shirt: "#ff8a1f", pants: "#2c3e66", hair: "spiky", hairColor: "#3a2414", skin: "#f5cd30" });
const MIA = R.look({ shirt: "#ff5fc8", pants: "#40306a", hair: "long", hairColor: "#f0c050", skin: "#f2c7a5" });
const JAKE = R.look({ shirt: "#2ed573", pants: "#333a44", hair: "cap", capColor: "#1e3799", skin: "#d9a37e" });
const NEWKID = R.look({ shirt: "#1e1e24", pants: "#1e1e24", hair: "short", hairColor: "#111", sleeves: "long", skin: "#f2c7a5" });

// low numbers are green, high numbers red
const LOW = ["1", "0", "3", "2", "1", "4"], HIGH = ["17", "28", "12", "35"];

R.shot("hook", {
  place: "street", frame: { on: [0, -0.6], size: "ws", height: "high", move: "push", amt: 0.35 },
  crowd: { n: 11, at: [0, -1.2], size: [6, 3.4], seed: 4, chests: [...LOW, ...HIGH], chestColors: ["green", "green", "green", "green", "green", "green", "red", "red", "red", "red"], yaw: 0 },
  boards: [{ text: "FAKE FRIENDS", at: "shows", color: "red", pos: [0, 3.5, -1], size: 3 }],
});
R.shot("mia", {
  place: "street", frame: { on: [0, 0], size: "ms", move: "push", angle: -12 }, dof: 10,
  cast: [
    { who: MIA, at: [0, 0], chest: "2", anim: "wave", expr: "smile", act: [{ at: "pretty", anim: "idle", expr: "grin" }] },
    { who: R.folk(1), at: [-1.0, -1.8], yaw: 25, chest: "0", anim: "talk", expr: "smile" },
    { who: R.folk(5), at: [1.1, -1.9], yaw: -25, chest: "1", anim: "idle", expr: "smile" },
  ],
});
R.shot("jake", {
  place: "street", frame: { on: [0, 0], size: "ms", height: "low", move: "right", angle: 10 }, dof: 10,
  cast: [
    { who: JAKE, at: [0, 0], chest: "41", chestColor: "red", anim: "laugh", expr: "laugh", act: [{ at: "no", anim: "shrug", expr: "smile" }] },
    { who: R.folk(3), at: [-1.1, -1.6], face: [0.6, -1.6], chest: "6", chestColor: "red", anim: "talk", expr: "smug", say: [{ at: "has", text: "lol" }] },
    { who: R.folk(7), at: [1.0, -1.6], face: [-0.6, -1.6], chest: "9", chestColor: "red", anim: "cross", expr: "smug" },
  ],
});
R.shot("wake", {
  place: "bedroom", frame: { on: [-0.4, 0.2], size: "mcu", move: "push", amt: 0.4 }, dof: 9,
  cast: [{ who: NOAH, at: [-0.4, 0.2], chest: "0", anim: "stretch", expr: "sleep",
    act: [{ at: "woke", anim: "idle", expr: "blink" }, { at: "zero", anim: "lookdown", expr: "shock" }], chestAt: [{ at: "zero", text: "0" }] }],
});
R.shot("cheer", {
  place: "bedroom", frame: { on: [-0.4, 0.2], size: "ms", height: "low", move: "crash", amt: 0.3 }, dof: 9,
  cast: [{ who: NOAH, at: [-0.4, 0.2], chest: "0", anim: "cheer", expr: "grin" }],
  fx: [{ kind: "confetti", at: 0.05, pos: [-0.4, 1.6, 0.2], n: 70, dur: 2.2 }],
  boards: [{ text: "0 FAKE!", at: "single", color: "green", pos: [-0.4, 3.0, 0.2], size: 2.2 }],
});
R.shot("run", {
  place: "street", cam: [{ t: 0, pos: [-4.2, 1.6, 7.5], look: [-4.2, 1.1, 0] }, { t: 1, pos: [4.2, 1.6, 7.5], look: [4.2, 1.1, 0] }], creep: 0, dof: 6,
  cast: [{ who: NOAH, path: [[-5, 0.3], [5, 0.3]], from: { t: 0 }, to: { t: 1 }, ease: 1, run: true, chest: "0", expr: "grin" }],
});
R.shot("nobody", {
  place: "school", frame: { on: [0, 0.8], size: "ms", move: "pull", amt: 0.3 }, dof: 9,
  cast: [{ who: NOAH, at: [0, 0.8], chest: "0", anim: "wave", expr: "smile", say: [{ at: 0.1, text: "hi guys!!" }], act: [{ at: "looked", anim: "idle", expr: "worried" }] }],
  crowd: { n: 6, at: [-3, -1], size: [8, 1.2], seed: 9, walk: [7, 0], anims: ["walk"], chests: ["2", "1", "5", "0", "3", "1"] },
});
R.shot("lockers", {
  place: "school", cam: [{ t: 0, pos: [-5.2, 2.2, 6.6], look: [1.6, 1.2, -1.2] }, { t: 1, pos: [-4.4, 2.0, 5.6], look: [2.2, 1.2, -1.2] }], dof: 7,
  cast: [
    { who: NOAH, at: [-0.9, 0.4], face: [3, -1.8], chest: "0", anim: "wave", expr: "smile", say: [{ at: "waved", text: "hey!" }], act: [{ at: "walked", anim: "idle", expr: "sad" }] },
    { who: R.folk(2), at: [2.0, -1.9], face: [3, -1.0], chest: "3", anim: "talk", path: [[2.0, -1.9], [11, -1.2]], from: "walked", to: 3.9 },
    { who: R.folk(4), at: [3.1, -1.8], face: [2, -1.0], chest: "1", anim: "idle", path: [[3.1, -1.8], [12, -1.0]], from: "walked", to: 3.9 },
    { who: R.folk(8), at: [4.2, -1.9], face: [2.5, -1.0], chest: "2", anim: "cross", path: [[4.2, -1.9], [13, -1.2]], from: "walked", to: 3.9 },
  ],
});
R.shot("realize", {
  place: "school", frame: { on: [0, 0.6], size: "cu", move: "push", amt: 0.3 }, dof: 14,
  cast: [{ who: NOAH, at: [0, 0.6], chest: "0", anim: "idle", expr: "worried", act: [{ at: "got", anim: "sad", expr: "sad" }] }],
});
R.shot("punch", {
  place: "nowhere", frame: { on: [0, 0], size: "ms", height: "high", move: "pull", amt: 2.5 }, dof: 4, kick: "first",
  cast: [{ who: NOAH, at: [0, 0], chest: "0", anim: "sad", expr: "sad" }],
});
R.shot("newkid", {
  place: "park", frame: { on: [0, -0.2, 0], size: "ms", move: "push", amt: 0.2 }, dof: 10,
  cast: [
    { who: NOAH, at: [-0.55, -0.05], chest: "0", anim: "sitsad", expr: "sad", act: [{ at: "sat", anim: "sit", expr: "worried" }] },
    { who: NEWKID, path: [[3.6, 1.6], [0.6, -0.05]], to: "sat", endYaw: 0, chest: "0", expr: "smile", act: [{ at: "sat", anim: "sit" }], say: [{ at: "next", text: "hey." }] },
  ],
});
R.shot("one", {
  place: "park", frame: { on: [-0.55, -0.32, -0.05], size: "mcu", lift: -0.3, move: "push", amt: 0.3 }, dof: 12, kick: "one",
  cast: [
    { who: NOAH, at: [-0.55, -0.05], chest: "0", anim: "sit", expr: "smile", chestAt: [{ at: "one", text: "1", color: "red" }], act: [{ at: "one", expr: "grin" }] },
    { who: NEWKID, at: [0.6, -0.05], chest: "0", anim: "sit", expr: "smug", face: [-0.4, 2] },
  ],
  fx: [{ kind: "sparkle", at: "one", pos: [-0.55, 0.9, 0.3], n: 14, dur: 1.2, color: "#ff8a8a" }],
});
