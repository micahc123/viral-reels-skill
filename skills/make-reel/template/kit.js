// viral-reels kit (do not edit per reel; write your scenes in the reel's scenes.js).
// Everything animates on ONE paused GSAP timeline `tl`, so any frame can be rendered in any order.
// Times are seconds on the reel clock. Use W("word") to get the moment a word is spoken.
const tl = gsap.timeline({ paused: true });
const SC = {};

// W("money") -> start time of the first spoken word starting with "money" at/after `from` seconds.
const W = (txt, from = 0) => {
  const q = String(txt).toLowerCase().replace(/[^a-z0-9'%$.-]/g, "");
  const w = WORDS.find(([x, t]) => t >= from - 0.001 && x.toLowerCase().replace(/[^a-z0-9'%$.-]/g, "").startsWith(q));
  if (!w) { console.error("W(): no word '" + txt + "' after " + from); return from; }
  return w[1];
};

const K = {
  // put HTML into a parent and return the first element
  add(parent, html) { const t = document.createElement("template"); t.innerHTML = html.trim(); const el = t.content.firstElementChild; parent.appendChild(el); return el; },

  // ---------- entrances / exits ----------
  pop(el, t, d = 0.45) { tl.fromTo(el, { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: d, ease: "back.out(2.2)", immediateRender: true }, t); return el; },
  in(el, t, dir = "up", dist = 140, d = 0.5) {
    const v = { up: { y: dist }, down: { y: -dist }, left: { x: dist }, right: { x: -dist } }[dir];
    tl.fromTo(el, { ...v, autoAlpha: 0 }, { x: 0, y: 0, autoAlpha: 1, duration: d, ease: "power3.out", immediateRender: true }, t); return el;
  },
  fade(el, t, d = 0.4) { tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: d, ease: "power1.out", immediateRender: true }, t); return el; },
  out(el, t, d = 0.3) { tl.to(el, { autoAlpha: 0, scale: 0.9, duration: d, ease: "power2.in" }, t); return el; },
  // split an element's words and pop them in one by one (or on spoken words if `onWords` is true)
  words(el, t, gap = 0.08, onWords = false) {
    const parts = el.innerHTML.split(/(\s+)/); el.innerHTML = parts.map((p) => (/^\s+$/.test(p) ? p : `<span style="display:inline-block">${p}</span>`)).join("");
    [...el.children].forEach((sp, i) => { const at = onWords ? W(sp.textContent, t) : t + i * gap; tl.fromTo(sp, { y: 60, autoAlpha: 0, scale: 0.8 }, { y: 0, autoAlpha: 1, scale: 1, duration: 0.35, ease: "back.out(2)", immediateRender: true }, at); });
    return el;
  },

  // ---------- emphasis ----------
  shake(el, t, amt = 18) { tl.to(el, { keyframes: [{ x: -amt }, { x: amt }, { x: -amt / 2 }, { x: amt / 2 }, { x: 0 }], duration: 0.35, ease: "none" }, t); return el; },
  punch(el, t, s = 1.15) { tl.to(el, { scale: s, duration: 0.12, ease: "power2.out", yoyo: true, repeat: 1 }, t); return el; },
  // slow camera push over a whole scene (put it on the scene's cam)
  push(cam, s, e, to = 1.08) { tl.fromTo(cam, { scale: 1 }, { scale: to, duration: Math.max(0.1, e - s), ease: "none", immediateRender: false }, s); return cam; },
  pan(el, s, e, dx = -80, dy = 0) { tl.fromTo(el, { x: 0, y: 0 }, { x: dx, y: dy, duration: Math.max(0.1, e - s), ease: "sine.inOut", immediateRender: false }, s); return el; },
  // gentle bobbing, idle life for anything that would otherwise sit still
  float(el, s, e, amp = 14, period = 1.6) { const n = Math.max(1, Math.floor((e - s) / period) * 2); tl.fromTo(el, { y: 0 }, { y: -amp, duration: period / 2, ease: "sine.inOut", yoyo: true, repeat: n - 1, immediateRender: false }, s); return el; },
  spin(el, s, e, turns = 1) { tl.fromTo(el, { rotation: 0 }, { rotation: 360 * turns, duration: e - s, ease: "none", immediateRender: false }, s); return el; },

  // ---------- text effects ----------
  type(el, text, t, cps = 30) { const o = { n: 0 }; el.textContent = ""; tl.to(o, { n: text.length, duration: text.length / cps, ease: "none", onUpdate: () => { el.textContent = text.slice(0, Math.round(o.n)); } }, t); return el; },
  count(el, from, to, t, d = 1, fmt = (v) => Math.round(v).toLocaleString("en-US")) { const o = { v: from }; el.textContent = fmt(from); tl.to(o, { v: to, duration: d, ease: "power2.out", onUpdate: () => { el.textContent = fmt(o.v); } }, t); return el; },

  // ---------- things ----------
  win(parent, { x = 90, y = 360, w = 900, h = 620, title = "", term = false } = {}) {
    const el = K.add(parent, `<div class="win ${term ? "term" : ""}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><div class="bar"><i></i><i></i><i></i><span style="margin-left:14px">${title}</span></div><div class="body"></div></div>`);
    return { el, body: el.querySelector(".body") };
  },
  bars(parent, x, y, data, maxH = 600) {
    const el = K.add(parent, `<div class="bars" style="left:${x}px;top:${y}px;height:${maxH}px"></div>`);
    const top = Math.max(...data.map((d) => d.v));
    const bs = data.map((d) => K.add(el, `<div class="b" style="height:${Math.round((d.v / top) * maxH)}px;${d.color ? "background:" + d.color : ""}"><span>${d.label}</span></div>`));
    return { el, bs };
  },
  grow(bs, t, gap = 0.15) { bs.forEach((b, i) => tl.fromTo(b, { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.6, ease: "power3.out", immediateRender: true }, t + i * gap)); },
  arrow(parent, x1, y1, x2, y2, color = "var(--accent)", w = 14) {
    const svg = K.add(parent, `<svg class="abs" style="left:0;top:0;overflow:visible" width="1080" height="1920"><path d="M${x1} ${y1} Q ${(x1 + x2) / 2 + (y2 - y1) * 0.2} ${(y1 + y2) / 2 - (x2 - x1) * 0.2} ${x2} ${y2}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/></svg>`);
    return svg.querySelector("path");
  },
  draw(path, t, d = 0.6) { const L = path.getTotalLength(); tl.fromTo(path, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: d, ease: "power2.inOut", immediateRender: true }, t); return path; },
  cloud(parent, x, y, s = 1) { return K.add(parent, `<div class="cloud" style="left:${x}px;top:${y}px;transform:scale(${s})"></div>`); },

  // ---------- a simple bean character (cartoon / kids) ----------
  // const bob = K.char(cam, { x: 540, y: 1150, h: 520, color: "#ffb347" });  K.talk(bob, s, e); K.blink(bob, s, e);
  char(parent, { x = 540, y = 1200, h = 520, color = "#ffb347", line = "#1b1b2f", flip = false, hat = "" } = {}) {
    const w = h * 0.62;
    const el = K.add(parent, `<div class="abs" style="left:${x - w / 2}px;top:${y - h}px;width:${w}px;height:${h}px;transform-origin:50% 100%">
      <svg viewBox="0 0 124 200" width="${w}" height="${h}" style="overflow:visible;${flip ? "transform:scaleX(-1)" : ""}">
        <ellipse cx="62" cy="196" rx="44" ry="6" fill="rgba(0,0,0,.18)"/>
        <g class="arm"><path d="M18 120 Q -6 128 -2 150" stroke="${line}" stroke-width="6" fill="none" stroke-linecap="round"/></g>
        <g class="arm2"><path d="M106 120 Q 130 128 126 150" stroke="${line}" stroke-width="6" fill="none" stroke-linecap="round"/></g>
        <path d="M62 8 C 104 8 112 50 112 104 C 112 160 98 190 62 190 C 26 190 12 160 12 104 C 12 50 20 8 62 8 Z" fill="${color}" stroke="${line}" stroke-width="6"/>
        ${hat}
        <g class="eyes"><ellipse cx="46" cy="70" rx="9" ry="12" fill="${line}"/><ellipse cx="80" cy="70" rx="9" ry="12" fill="${line}"/>
          <circle cx="49" cy="66" r="3" fill="#fff"/><circle cx="83" cy="66" r="3" fill="#fff"/></g>
        <ellipse cx="34" cy="92" rx="8" ry="5" fill="#ff7a7a" opacity=".55"/><ellipse cx="90" cy="92" rx="8" ry="5" fill="#ff7a7a" opacity=".55"/>
        <g class="mouth" style="transform-origin:62px 100px"><path d="M48 98 Q 62 116 76 98 Z" fill="${line}"/></g>
      </svg></div>`);
    return { el, eyes: el.querySelector(".eyes"), mouth: el.querySelector(".mouth"), arm: el.querySelector(".arm"), arm2: el.querySelector(".arm2") };
  },
  // mouth opens on every spoken word between s and e
  talk(c, s, e) { gsap.set(c.mouth, { transformOrigin: "50% 20%" }); WORDS.filter(([, t]) => t >= s && t < e).forEach(([, t, te]) => { tl.fromTo(c.mouth, { scaleY: 0.35 }, { scaleY: 1.25, duration: Math.max(0.06, Math.min(0.14, (te - t) / 2)), ease: "power1.out", yoyo: true, repeat: 1, immediateRender: false }, t); }); gsap.set(c.mouth, { scaleY: 0.35, transformOrigin: "50% 20%" }); },
  blink(c, s, e, every = 2.3) { for (let t = s + 0.6; t < e; t += every) tl.to(c.eyes, { scaleY: 0.1, transformOrigin: "50% 50%", duration: 0.06, yoyo: true, repeat: 1 }, t); },
  wave(c, t, times = 2) { tl.to(c.arm2, { rotation: -50, transformOrigin: "0% 0%", duration: 0.18, yoyo: true, repeat: times * 2 - 1, ease: "sine.inOut" }, t); },
  hop(c, t, hgt = 80) { tl.to(c.el, { keyframes: [{ scaleY: 0.85, scaleX: 1.1, duration: 0.08 }, { y: -hgt, scaleY: 1.08, scaleX: 0.95, duration: 0.2, ease: "power2.out" }, { y: 0, scaleY: 1, scaleX: 1, duration: 0.22, ease: "bounce.out" }] }, t); },
  idle(c, s, e) { K.blink(c, s, e); tl.fromTo(c.el, { scaleY: 1 }, { scaleY: 1.025, duration: 0.8, ease: "sine.inOut", yoyo: true, repeat: Math.max(1, Math.floor((e - s) / 0.8)) - 1, immediateRender: false }, s); },
};
