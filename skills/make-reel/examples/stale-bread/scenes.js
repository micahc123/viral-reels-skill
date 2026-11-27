// Your fridge is ruining your bread. Cartoon style, 1080x1920, captions sit at y 1330-1530 so visuals stay above ~1280.
const INK = "#1b1b2f";

// a custom character: a bread slice with the same parts K.talk / K.blink expect (el, eyes, mouth)
function bread(parent, { x = 540, y = 1180, h = 420, mood = "ok" } = {}) {
  const w = h * 0.9;
  const mouth = mood === "sad" ? `<path d="M50 106 Q 62 96 74 106" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>`
    : `<path d="M48 98 Q 62 116 76 98 Z" fill="${INK}"/>`;
  const el = K.add(parent, `<div class="abs" style="left:${x - w / 2}px;top:${y - h}px;width:${w}px;height:${h}px;transform-origin:50% 100%">
    <svg viewBox="0 0 124 140" width="${w}" height="${h}" style="overflow:visible">
      <ellipse cx="62" cy="139" rx="46" ry="5" fill="rgba(0,0,0,.18)"/>
      <path d="M16 62 C 0 22 40 2 62 16 C 84 2 124 22 108 62 L 102 128 Q 101 136 94 136 L 30 136 Q 23 136 22 128 Z" fill="#c98a43" stroke="${INK}" stroke-width="5"/>
      <path d="M26 64 C 14 34 44 18 62 30 C 80 18 110 34 98 64 L 93 124 Q 92 128 88 128 L 36 128 Q 32 128 31 124 Z" fill="#f7dfa8"/>
      <g class="eyes"><ellipse cx="48" cy="74" rx="7" ry="10" fill="${INK}"/><ellipse cx="76" cy="74" rx="7" ry="10" fill="${INK}"/>
        <circle cx="50" cy="70" r="2.6" fill="#fff"/><circle cx="78" cy="70" r="2.6" fill="#fff"/></g>
      <ellipse cx="38" cy="92" rx="7" ry="4" fill="#ff7a7a" opacity=".5"/><ellipse cx="86" cy="92" rx="7" ry="4" fill="#ff7a7a" opacity=".5"/>
      <g class="mouth" style="transform-origin:62px 102px">${mouth}</g>
    </svg></div>`);
  return { el, eyes: el.querySelector(".eyes"), mouth: el.querySelector(".mouth") };
}
const crystal = (parent, x, y, s = 1, c = "#9fe3ff") =>
  K.add(parent, `<svg class="abs" style="left:${x}px;top:${y}px;overflow:visible" width="${60 * s}" height="${80 * s}" viewBox="0 0 60 80"><path d="M30 2 L58 30 L30 78 L2 30 Z" fill="${c}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M30 2 L30 78 M2 30 L58 30" stroke="#fff" stroke-width="3" opacity=".7"/></svg>`);
const check = (ok) => ok
  ? `<svg width="90" height="90" viewBox="0 0 90 90"><circle cx="45" cy="45" r="42" fill="#3cc46a" stroke="${INK}" stroke-width="5"/><path d="M24 47 L39 61 L66 30" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  : `<svg width="90" height="90" viewBox="0 0 90 90"><circle cx="45" cy="45" r="42" fill="#ff5a3c" stroke="${INK}" stroke-width="5"/><path d="M29 29 L61 61 M61 29 L29 61" stroke="#fff" stroke-width="10" stroke-linecap="round"/></svg>`;

SC["hook"] = ({ cam, s, e }) => {
  K.cloud(cam, 120, 260, 1.1); K.cloud(cam, 700, 380, 0.8);
  // the fridge
  const fr = K.add(cam, `<div class="abs" style="left:250px;top:330px;width:580px;height:860px;background:#f4f7fb;border:8px solid ${INK};border-radius:44px"></div>`);
  K.add(fr, `<div class="abs" style="left:24px;top:24px;right:24px;bottom:24px;background:#bfe6ff;border-radius:24px;border:5px solid ${INK}"></div>`);
  [300, 560].forEach((y) => K.add(fr, `<div class="abs" style="left:24px;right:24px;top:${y}px;height:12px;background:#e3f4ff;border-top:5px solid ${INK}"></div>`));
  const b = bread(fr, { x: 282, y: 552, h: 260, mood: "sad" });
  const frost = [[60, 70], [430, 120], [90, 640], [420, 690]].map(([x, y]) => crystal(fr, x, y, 0.7, "#e8f7ff"));
  const door = K.add(cam, `<div class="abs" style="left:250px;top:330px;width:580px;height:860px;background:#ffffff;border:8px solid ${INK};border-radius:44px;transform-origin:0% 50%"><div class="abs" style="right:44px;top:330px;width:22px;height:200px;background:${INK};border-radius:11px"></div></div>`);
  gsap.set(cam, { perspective: 1600 });
  tl.fromTo(door, { rotationY: 0 }, { rotationY: -105, duration: 0.55, ease: "power3.inOut", immediateRender: false }, s + 0.15);
  frost.forEach((f, i) => K.pop(f, s + 0.55 + i * 0.07));
  K.shake(b.el, W("stale") - 0.05, 8); K.shake(b.el, W("faster"), 8);
  K.blink(b, s, e);
  const head = K.add(cam, `<div class="center title" style="top:150px;font-size:100px"><span>STALE <em>FASTER</em></span></div>`);
  K.pop(head, W("stale") - 0.05);
  K.push(cam, s, e, 1.06);
};

SC["crystals"] = ({ cam, s, e }) => {
  K.cloud(cam, 640, 240, 1);
  const b = bread(cam, { x: 540, y: 1190, h: 620 });
  K.hop(b, s + 0.05, 50); K.talk(b, s, e); K.blink(b, s, e);
  // "dry?" drop, crossed out
  const drop = K.add(cam, `<div class="abs" style="left:110px;top:300px;width:250px;text-align:center"><svg width="150" height="190" viewBox="0 0 60 76"><path d="M30 2 C 30 2 4 34 4 50 A 26 26 0 0 0 56 50 C 56 34 30 2 30 2 Z" fill="#6ec6ff" stroke="${INK}" stroke-width="4"/></svg><div class="sub" style="padding:0;font-weight:700">dry?</div></div>`);
  const x = K.add(cam, `<svg class="abs" style="left:100px;top:300px;overflow:visible" width="260" height="260"><path d="M20 20 L240 240" stroke="#ff5a3c" stroke-width="22" stroke-linecap="round"/></svg>`);
  K.pop(drop, s + 0.15); K.draw(x.querySelector("path"), W("dry") + 0.05, 0.25);
  const cs = [[330, 760, 0.9], [560, 700, 1.2], [690, 860, 0.8], [430, 930, 1], [610, 1000, 0.7], [760, 330, 1.6], [880, 520, 1]].map(([cx, cy, sc]) => crystal(cam, cx, cy, sc));
  cs.forEach((c, i) => { K.pop(c, W("crystals") + i * 0.05); K.float(c, W("crystals") + 0.4, e, 10, 1.2 + i * 0.1); });
  K.push(cam, s, e, 1.07);
};

SC["zoom"] = ({ cam, s, e }) => {
  const lens = K.add(cam, `<div class="abs" style="left:110px;top:250px;width:860px;height:860px;border-radius:50%;background:#fff3d6;border:14px solid ${INK};overflow:hidden;box-shadow:0 24px 0 rgba(0,0,0,.15)"></div>`);
  K.add(cam, `<div class="abs" style="left:800px;top:1010px;width:70px;height:250px;background:${INK};border-radius:30px;transform:rotate(-38deg)"></div>`);
  K.pop(lens, s + 0.05, 0.4);
  const label = K.add(cam, `<div class="center" style="top:150px"><span class="pill">STARCH, UP CLOSE</span></div>`);
  K.pop(label, s + 0.25);
  // starch chains: loose and wiggly while warm, then they line up into a tight stack (a crystal)
  const t0 = W("packs", s) - 0.1;
  for (let i = 0; i < 9; i++) {
    const c = K.add(lens, `<svg class="abs" style="left:150px;top:0px;overflow:visible" width="540" height="40"><path d="M0 20 Q 67 0 135 20 T 270 20 T 405 20 T 540 20" fill="none" stroke="${i % 2 ? "#e39b3c" : "#c9772a"}" stroke-width="16" stroke-linecap="round"/></svg>`);
    const rx = [-40, 30, -10, 60, -60, 10, 45, -25, 20][i], ry = [120, 210, 330, 420, 520, 600, 690, 260, 470][i], rot = [-35, 25, 60, -15, 40, -55, 10, 80, -70][i];
    gsap.set(c, { x: rx, y: ry, rotation: rot, scale: 0.85 });
    tl.to(c, { x: rx + 30, rotation: rot + 15, duration: 0.9, ease: "sine.inOut", yoyo: true, repeat: 1 }, s + 0.2);
    tl.to(c, { x: 0, y: 250 + i * 46, rotation: 0, scale: 1, duration: 0.9, ease: "power3.inOut" }, t0 + i * 0.06);
  }
  const hard = K.add(cam, `<div class="center" style="top:1140px"><span class="pill" style="background:#2b7bd9;font-size:64px">HARD CRYSTALS</span></div>`);
  K.pop(hard, W("crystals", s) - 0.05);
  K.shake(lens, W("crystals", s) + 0.1, 10);
  K.push(cam, s, e, 1.08);
};

SC["cold"] = ({ cam, s, e }) => {
  const num = K.add(cam, `<div class="center big-num" style="top:230px;font-size:300px">1x</div>`);
  K.pop(num, s, 0.3);
  const { bs } = K.bars(cam, 300, 600, [{ label: "counter", v: 1, color: "#ffb347" }, { label: "fridge", v: 3, color: "#5fb6ff" }], 520);
  bs.forEach((b) => (b.style.width = "230px"));
  tl.fromTo(bs[0], { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.5, ease: "power3.out", immediateRender: true }, s + 0.05);
  const t3 = W("three", s);
  tl.fromTo(bs[1], { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.9, ease: "power3.out", immediateRender: true }, W("fridge", s) - 0.1);
  K.count(num, 1, 3, W("fridge", s) - 0.1, t3 - W("fridge", s) + 0.25, (v) => Math.round(v) + "x");
  K.punch(num, t3 + 0.1, 1.25); K.shake(bs[1], t3 + 0.1, 10);
  // a thermometer for "cold"
  const th = K.add(cam, `<svg class="abs" style="left:80px;top:560px" width="120" height="420" viewBox="0 0 40 140"><rect x="12" y="4" width="16" height="104" rx="8" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="20" cy="118" r="18" fill="#5fb6ff" stroke="${INK}" stroke-width="4"/><rect class="mer" x="16" y="30" width="8" height="84" rx="4" fill="#5fb6ff"/></svg>`);
  K.pop(th, s + 0.1);
  tl.fromTo(th.querySelector(".mer"), { scaleY: 1, transformOrigin: "50% 100%" }, { scaleY: 0.35, duration: 0.8, ease: "power2.inOut", immediateRender: false }, W("cold", s) + 0.2);
  K.push(cam, s, e, 1.05);
};

SC["freezer"] = ({ scene, cam, s, e }) => {
  K.add(cam, `<div class="abs" style="inset:0;background:linear-gradient(180deg,#bfe8ff,#e9f8ff 60%,#d6f0ff 62%,#bfe3f7)"></div>`);
  for (let i = 0; i < 26; i++) {
    const f = K.add(cam, `<div class="abs" style="left:${(i * 137) % 1040}px;top:-40px;width:${14 + (i % 3) * 8}px;height:${14 + (i % 3) * 8}px;border-radius:50%;background:#fff;border:3px solid #9fd3f5"></div>`);
    tl.fromTo(f, { y: -60 - (i % 5) * 200 }, { y: 1400, x: (i % 2 ? 60 : -60), duration: 3.2 + (i % 4) * 0.4, ease: "none", immediateRender: false }, s + (i % 6) * 0.12);
  }
  const cube = K.add(cam, `<div class="abs" style="left:230px;top:460px;width:620px;height:720px;border-radius:60px;background:rgba(190,235,255,.55);border:10px solid #6db8e6;box-shadow:inset 0 0 0 14px rgba(255,255,255,.6)"></div>`);
  const b = bread(cam, { x: 540, y: 1130, h: 560 });
  K.hop(b, s + 0.1, 60);
  K.talk(b, s, e); K.blink(b, s, e);
  const pill = K.add(cam, `<div class="center" style="top:170px"><span class="pill" style="background:#2b7bd9;font-size:64px">−18°C</span></div>`);
  K.pop(pill, W("freezer", s) + 0.1);
  const soft = K.add(cam, `<div class="center title" style="top:300px;font-size:120px;color:#2b7bd9">STAYS SOFT</div>`);
  K.pop(soft, W("soft", s) - 0.1);
  K.push(cam, s, e, 1.06);
};

SC["rule"] = ({ cam, s, e }) => {
  const rows = [["counter", true, W("counter", s)], ["freezer", true, W("freeze", s)], ["fridge", false, W("fridge", s)]];
  rows.forEach(([name, ok, t], i) => {
    const r = K.add(cam, `<div class="abs card" style="left:120px;top:${330 + i * 270}px;width:840px;height:220px;display:flex;align-items:center;gap:40px">${check(ok)}<div style="font-family:var(--head);font-size:92px;color:${INK}">${name}</div></div>`);
    const mark = r.firstElementChild;
    K.in(r, s + i * 0.1, i % 2 ? "left" : "right", 220);
    K.pop(mark, t - 0.05); K.punch(r, t, 1.06);
    if (!ok) { K.shake(r, t + 0.3, 16); tl.to(r, { backgroundColor: "#ffe1da", duration: 0.2 }, t); }
  });
  const st = K.add(cam, `<div class="abs stamp" style="left:610px;top:850px;background:#fff">NEVER</div>`);
  tl.fromTo(st, { scale: 3, autoAlpha: 0, rotation: -20 }, { scale: 1, autoAlpha: 1, rotation: -8, duration: 0.28, ease: "power4.in", immediateRender: true }, W("never", s) - 0.05);
  K.shake(cam, W("never", s) + 0.25, 14);
  K.push(cam, s, e, 1.05);
};
