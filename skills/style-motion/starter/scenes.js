// motion starter: "you can now make motion reels like this". One function per scene id in reel.json.
// ({ cam, scene, s, e }) -> s/e = scene start/end in seconds. W("word", s) = when that word is spoken.
// K.* = base kit, M.* = motion kit (docs/api.md). Captions are drawn for you at the top (y 200-460):
// keep visuals between y 500 and y 1450.

SC["hook"] = ({ cam, scene, s, e }) => {
  M.ground(scene, "grid", s, e);
  const p = M.prompt(cam, { x: 90, y: 540, w: 900, text: "a reel about how we sleep", at: s + 0.1, cps: 30, send: W("sentence", s) });
  M.rise(p, s, { dy: 30 });
  M.cursor(cam, [[s + 0.3, 760, 980], [W("sentence", s) - 0.1, 925, 690]], { clicks: [W("sentence", s)] });
  // two cards fly out of the prompt on "this"
  const a = M.card(cam, { x: 90, y: 860, w: 440, h: 420, title: "Trend" });
  M.line(a.body, { x: 10, y: 20, w: 380, h: 260, pts: [3, 4, 3.5, 5, 6.2, 5.8, 7.4, 9], at: W("this", s) + 0.25, d: 0.8 });
  M.tilt(a.el, W("this", s), e, { rx: 12, ry: 16, rz: -3, from: "left" });
  const b = M.card(cam, { x: 560, y: 900, w: 430, h: 420, title: "Score" });
  M.donut(b.body, { x: 187, y: 165, size: 270, to: 82, at: W("this", s) + 0.3, stroke: 34 });
  M.tilt(b.el, W("this", s) + 0.1, e, { rx: 12, ry: -16, rz: 3, from: "right" });
  K.push(cam, s, e, 1.05);
};

SC["data"] = ({ cam, scene, s, e }) => {
  M.ground(scene, "white", s, e);
  M.iris(scene, s, { x: 925, y: 690 });
  const label = M.text(cam, "Example dashboard", { y: 540, size: 40, weight: 600, color: "var(--sub)" });
  M.rise(label, s + 0.05);
  M.counter(cam, { x: 540, y: 600, to: 12480, prefix: "$", at: s + 0.1, d: 1.3, size: 200 });
  M.bars(cam, { x: 140, y: 880, w: 800, h: 480, vals: [420, 610, 540, 780, 1240], labels: ["Mon", "Tue", "Wed", "Thu", "Fri"], at: s + 0.25, hi: 4, hiAt: W("roll", s) });
  M.box(cam, { x: 135 + 4 * 166, y: 870, w: 150, h: 500, at: W("roll", s) + 0.1, tag: "best day" });
  K.push(cam, s, e, 1.06);
};

SC["cards"] = ({ cam, scene, s, e }) => {
  M.ground(scene, "dark", s, e);
  M.focus(scene, s);
  const back = M.card(cam, { x: 170, y: 560, w: 740, h: 400, title: "Growth", dark: true });
  M.line(back.body, { x: 10, y: 20, w: 680, h: 260, pts: [2, 2.6, 2.4, 3.8, 3.5, 5.2, 6.8], at: s + 0.3, d: 0.9, color: "#8f7bff" });
  M.tilt(back.el, s, e, { rx: 20, ry: -22, rz: 4, drift: 9 });
  const mid = M.card(cam, { x: 110, y: 880, w: 600, h: 330, title: "Settings", dark: true });
  K.add(mid.body, `<div style="font:600 36px Inter;color:#fff;position:absolute;left:30px;top:52px">Auto captions</div>`);
  M.toggle(mid.body, { x: 420, y: 36, at: W("float", s) });
  K.add(mid.body, `<div style="font:500 28px Inter;color:#8a8a92;position:absolute;left:30px;top:150px">Timed to every word</div>`);
  M.tilt(mid.el, s + 0.12, e, { rx: 16, ry: 18, rz: -4, from: "left" });
  const front = M.toast(cam, { x: 330, y: 1250, w: 660, icon: "▶", title: "Render done", text: "reel.mp4 · 1080 × 1920", at: W("space", s) - 0.15 });
  gsap.set(front, { transformPerspective: 1600, rotationY: -14, rotationX: 8 });
  M.cursor(cam, [[s + 0.4, 880, 1250], [W("float", s) - 0.12, 610, 975]], { clicks: [W("float", s)], color: "#fff" });
  K.push(cam, s, e, 1.05);
};

SC["words"] = ({ cam, scene, s, e }) => {
  M.ground(scene, "beige", s, e);
  M.iris(scene, s, { x: 540, y: 1000 });
  const big = M.text(cam, `<span class="m-serif">word</span>`, { y: 700, size: 300, weight: 400 });
  M.rise(big, s + 0.05, { pop: true });
  M.box(cam, { x: 255, y: 735, w: 570, h: 300, at: W("word", s), tag: "0.42 s" });
  const by = M.pill(cam, "by word", { x: 540, y: 1120, kind: "dark", size: 44 });
  M.rise(by, W("by", s));
  const timed = M.pill(cam, "timed to the voice", { x: 540, y: 1240, kind: "soft", size: 36, dot: true });
  M.rise(timed, W("word", s) + 0.35);
  K.push(cam, s, e, 1.07);
};

SC["player"] = ({ cam, scene, s, e }) => {
  M.ground(scene, "pastel", s, e);
  M.iris(scene, s, { x: 540, y: 1900 });
  M.decor(scene, s, e);
  const pl = M.player(cam, { x: 110, y: 620, w: 860, title: "How we sleep", sub: "made from one sentence", play: W("floating", s) + 0.2, e, length: 31 });
  // anything can play inside the screen: here, a tiny chart
  M.bars(pl.screen, { x: 70, y: 40, w: 676, h: 330, vals: [5, 7, 6, 9, 8, 11], at: W("floating", s) + 0.3, color: "rgba(255,255,255,.55)", hi: 5, hiColor: "#fff", fmt: () => "" });
  M.tilt(pl.el, s, e, { rx: 10, ry: -14, rz: 2, drift: 8, float: 16 });
  M.like(pl, W("pastel", s));
  K.push(cam, s, e, 1.04);
};

SC["end"] = ({ cam, scene, s, e }) => {
  M.ground(scene, "grid", s, e);
  M.focus(scene, s);
  const items = ["Script", "Voice", "Captions", "Render"];
  items.forEach((t, i) => {
    const y = 560 + i * 120;
    const row = M.text(cam, t, { x: 330, y: y + 6, w: 500, size: 56, weight: 700, align: "left" });
    M.rise(row, s + 0.05 + i * 0.12, { dy: 20 });
    M.check(cam, { x: 230, y, size: 74, at: s + 0.1 + i * 0.12 });
  });
  const free = M.text(cam, `<span class="m-serif">free</span>`, { y: 1060, size: 240, weight: 400, color: "var(--accent)" });
  M.rise(free, W("free", s) - 0.05, { pop: true });
  M.burst(cam, 540, 1200, W("free", s), { r: 260 });
  K.push(cam, s, e, 1.05);
};
