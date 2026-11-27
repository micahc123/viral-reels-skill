// toon2d starter: a 5-scene reel that shows off the kit. One SC["id"] per scene id in reel.json.
// cam = the layer you add to (it gets the camera moves), s/e = scene start/end (s), W("word", s) = when a word is spoken.
// K.* = the base kit (text, pops, pushes). T.* = the toon kit (impacts, the agent, kills, speed lines). See docs/api.md.

SC["hook"] = ({ cam, s, e }) => {
  // the agent charges up from frame 0 and bursts on "toon"
  const hit = W("toon", s);
  T.powerup(cam, s, { at: hit, end: e, y: 1300 });
  T.title(cam, W("viral", s), "Viral *2D toon*", { y: 200, size: 128 });
  T.title(cam, W("reels", s), "reels", { y: 500, size: 150, kick: false });
  K.push(cam, s, e, 1.08);
};

SC["fx"] = ({ cam, s, e }) => {
  const a = W("speed", s), b = W("smears", s), c = W("impact", s);
  // three beats, one effect each, every one on its word. The agent dashes, slashes, then punches.
  const ag = T.agent(cam, s, e, { x: 160, y: 1300, s: 1.1 });
  ag.do(a - 0.1, "dash").to(a - 0.1, { ghosts: 3 }, 0.01, "snap").move(a - 0.1, 760, null, 0.5, "out").to(a + 0.45, { ghosts: 0 }, 0.01, "snap");
  ag.to(a + 0.5, { flip: true }, 0.01, "snap").do(b, "slash");
  ag.to(c - 0.25, { weapon: null, flip: false }, 0.01, "snap").move(c - 0.25, 330, null, 0.2).do(c, "punch");
  T.speed(cam, s, b, { n: 40, y0: 300, y1: 1300 });
  const p1 = K.add(cam, `<div class="center title" style="top:300px;font-size:150px;color:#f4ede2">SPEED</div>`);
  T.slam(p1, a); tl.set(p1, { autoAlpha: 0 }, b - 0.12);
  T.smear(cam, b - 0.08, { cx: 600, cy: 900, r: 430, a0: 170, a1: 380, width: 160, dur: 0.4 });
  const p2 = K.add(cam, `<div class="center title" style="top:300px;font-size:150px;color:#f0a283">SMEARS</div>`);
  T.slam(p2, b); tl.set(p2, { autoAlpha: 0 }, c - 0.12);
  T.focus(cam, c, e, { cx: 640, cy: 880, n: 60, inner: 420, opacity: 0.35 });
  T.impact(cam, c, { x: 640, y: 880, shards: true, stamp: "IMPACT", stampY: 420 });
  K.push(cam, s, e, 1.1);
};

SC["kill"] = ({ cam, s, e }) => {
  // the finisher lands on "finishes" so the aftermath plays under the rest of the line. from: s = a stand-off first
  T.kill(cam, "katana", { at: W("finishes", s), from: s, label: "BORING TASK", icon: "timeline", color: "#7fb0d8", stamp: "DONE", end: e });
};

SC["how"] = ({ cam, s, e }) => {
  const ag = T.agent(cam, s, e, { x: 250, y: 1290, s: 0.95 });
  ag.do(s + 0.1, "point");
  const rows = [["script", "SCRIPT"], ["voice", "VOICE"], ["word", "TIMED TO THE WORD"]];
  rows.forEach(([w, label], i) => {
    const t = W(w, s);
    const el = K.add(cam, `<div class="t2-card" style="left:${300 + i * 20}px;top:${330 + i * 230}px;width:${660 - i * 20}px;transform:rotate(${i % 2 ? 2 : -2}deg)">✓ <span class="t2-k">${label}</span></div>`);
    T.slam(el, t);
    T.impact(cam, t, { x: 640, y: 420 + i * 230, frames: i === 2, amp: 18, rings: false, lines: i === 2 });
    ag.do(t - 0.05, i === 2 ? "punch" : "point");
  });
  K.push(cam, s, e, 1.06);
};

SC["end"] = ({ cam, s, e }) => {
  T.sunburst(cam, s, e, { y: 760, colors: ["#d97757", "#1d1826"], opacity: 0.35 });
  const ag = T.agent(cam, s, e, { x: 540, y: 1300, s: 1.25 });
  ag.do(W("free", s), "cheer");
  T.impact(cam, W("free", s), { x: 540, y: 700, stamp: "FREE", stampY: 520, flash: "hero" });
  T.confetti(cam, W("free", s) + 0.05, { y: 900 });
  K.push(cam, s, e, 1.05);
};
