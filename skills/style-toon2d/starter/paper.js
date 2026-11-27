// paper2d starter: flat paper cut-outs on cream stock, one warm light, a square critter that reacts on every beat.
// One SC["id"] per scene id in reel.json. T.* = the toon kit (critter, sunburst, burst, confetti...). See docs/api.md.

// a phone drawn in HTML (a paper cut-out card)
const phone = (cam, x, y, inner) => K.add(cam, `<div class="t2-cut" style="position:absolute;left:${x}px;top:${y}px;width:400px;height:720px;background:#2b221d;border-radius:60px;padding:22px">
  <div style="width:100%;height:100%;background:#f6efdf;border-radius:42px;overflow:hidden;position:relative;font:700 44px Fredoka;color:#2b221d">${inner}</div></div>`);

SC["hook"] = ({ cam, s, e }) => {
  T.sunburst(cam, s, e, { y: 760, colors: ["#f0b431", "#f6c85a"], opacity: 0.45 });
  T.headline(cam, s + 0.05, "Your phone *reads* to you");
  const p = phone(cam, 340, 420, `<div style="padding:70px 40px">${[300, 260, 310, 200, 280, 240].map((w) => `<div style="width:${w}px;height:22px;border-radius:11px;background:#cfc3b0;margin:0 0 30px"></div>`).join("")}</div>`);
  K.pop(p, s + 0.02);
  T.burst(cam, W("free", s), { x: 760, y: 520, r: 150, text: "FREE" });
  const c = T.critter(cam, s, e, { x: 230, y: 1295, s: 0.9, prop: "headphones", mouth: "o" });
  c.do(s + 0.1, "hop").do(W("free", s), "cheer");
  K.push(cam, s, e, 1.05);
};

SC["steps"] = ({ cam, s, e }) => {
  T.headline(cam, s + 0.05, "Three *taps*");
  const a = K.add(cam, `<div class="t2-card" style="left:140px;top:470px;width:800px">⚙️ Settings</div>`);
  const b = K.add(cam, `<div class="t2-card" style="left:180px;top:690px;width:760px">Accessibility</div>`);
  const d = K.add(cam, `<div class="t2-card" style="left:220px;top:910px;width:720px">🔊 <span class="t2-k">Spoken Content</span></div>`);
  T.slam(a, W("settings", s)); T.slam(b, W("accessibility", s)); T.slam(d, W("spoken", s));
  T.burst(cam, W("spoken", s) + 0.05, { x: 880, y: 920, r: 90 });
  const c = T.critter(cam, s, e, { x: 130, y: 1295, s: 0.7, prop: "headphones" });
  c.do(W("settings", s), "point").do(W("spoken", s), "hop");
  K.pan(cam, s, e, -30, 0);
};

SC["toggle"] = ({ cam, s, e }) => {
  T.headline(cam, s + 0.05, "Speak *Screen*");
  const sw = K.add(cam, `<div class="t2-cut" style="position:absolute;left:330px;top:560px;width:420px;height:220px;border-radius:110px;background:#cfc6b8;border:9px solid #2b221d">
    <div class="knob" style="position:absolute;left:14px;top:14px;width:174px;height:174px;border-radius:50%;background:#fbf6ec;border:8px solid #2b221d"></div></div>`);
  K.pop(sw, s + 0.05);
  const on = W("on", s);
  tl.to(sw, { backgroundColor: "#9fd68a", duration: 0.12 }, on);
  tl.to(sw.querySelector(".knob"), { x: 210, duration: 0.18, ease: "back.out(2.5)" }, on);
  T.burst(cam, on + 0.05, { x: 540, y: 670, r: 120 });
  T.sparkles(cam, on, e, { x: 540, y: 670, rad: 300 });
  const c = T.critter(cam, s, e, { x: 540, y: 1295, s: 0.9, prop: "headphones" });
  c.do(on, "cheer");
  K.push(cam, s, e, 1.06);
};

SC["swipe"] = ({ cam, s, e }) => {
  T.headline(cam, s + 0.05, "Swipe *down*");
  const p = phone(cam, 340, 400, `<div class="hand" style="position:absolute;left:120px;top:40px;font-size:130px">✌️</div>`);
  K.pop(p, s + 0.02);
  tl.fromTo(p.querySelector(".hand"), { y: 0 }, { y: 420, duration: 0.5, ease: "power2.inOut", repeat: 1, repeatDelay: 0.2 }, W("swipe", s));
  const c = T.critter(cam, s, e, { x: 190, y: 1295, s: 0.8, prop: "headphones" });
  c.do(W("two", s), "point").do(W("any", s), "hop");
  K.push(cam, s, e, 1.06);
};

SC["payoff"] = ({ cam, s, e }) => {
  T.sunburst(cam, s, e, { y: 820, colors: ["#dd7452", "#e9e0cf"], opacity: 0.35 });
  T.headline(cam, s + 0.05, "It *reads* it all");
  const c = T.critter(cam, s, e, { x: 540, y: 1295, s: 1.1, prop: "headphones", sign: "so easy!" });
  c.do(s + 0.1, "hold").do(W("whole", s), "hop");
  T.confetti(cam, W("whole", s), { y: 800 });
  K.push(cam, s, e, 1.05);
};
