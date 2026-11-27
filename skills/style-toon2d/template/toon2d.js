// toon2d: the 2D toon impact kit for make-reel. Loaded after kit.js and before scenes.js, so scenes can use `T`.
// Everything is drawn per frame from the time alone (no randomness, no clocks), so any frame can be rendered on its own.
//   T.layer(cam, s, e, (f, t) => "<svg markup>")   a full-frame SVG layer redrawn every frame (f = frames since s)
//   T.impact(cam, t, {...})                         impact frames + focus lines + rings + sparks + shake on one word
//   T.agent(cam, s, e, {...})                       the agent character (keyframed poses + presets)
//   T.target(cam, s, e, {...})                      a thing with a face that gets hit (an app tile, a doc, a box...)
//   T.kill(cam, "katana", {at, label})              a full 3 s finisher on a spoken word
//   T.powerup(cam, s, {at})                         the charge-up opener
//   paper look: T.critter, T.sunburst, T.burst, T.confetti, T.sparkles, T.puff, class "t2-cut"
(() => {
  const FPS = 30, W = 1080, H = 1920;
  const C = {
    ground: "#14111b", ground2: "#1d1826", ink: "#0c0a10", paper: "#f4ede2",
    hero: "#d97757", heroDark: "#a9533a", heroLight: "#f0a283",
    cold: "#7fb0d8", coldDark: "#4c7699", steel: "#8a9bb0", gold: "#f0b431", lime: "#c6e65a", red: "#e0483a",
    tux: "#121018", tuxL: "#2b2733", shirt: "#f4ede2",
    cream: "#e9e0cf", card: "#f6efdf", brown: "#2b221d",
  };

  // ---------- math ----------
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);
  const easeIn = (t) => Math.pow(clamp01(t), 3);
  const easeInOut = (t) => { t = clamp01(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const backOut = (t) => { t = clamp01(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const ramp = (f, a, b) => clamp01((f - a) / (b - a));
  const rng = (seed) => { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; };
  // a damped spring from 0 to 1 that starts k frames after "at" (overshoots a little, then settles)
  const spring = (k, w = 17.7, z = 0.52) => { const t = k / FPS; if (t <= 0) return 0; const wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t)); };
  // impact shake: the sign flips every frame and it dies out over len frames
  const shake = (k, amp = 38, len = 7) => { if (k < 0 || k > len) return { x: 0, y: 0, r: 0 }; const d = Math.pow(1 - k / len, 1.6), s = k % 2 === 0 ? 1 : -1; return { x: s * amp * d, y: -s * amp * 0.55 * d, r: s * 1.6 * d }; };
  const EASE = { out: easeOut, in: easeIn, inout: easeInOut, back: backOut, linear: (t) => clamp01(t), snap: (t) => (t > 0 ? 1 : 0) };
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const svgWrap = (inner, extra = "") => `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0;overflow:visible${extra}">${inner}</svg>`;

  // ---------- shared SVG defs: halftone dots, glow, outline, impact-frame filters, chroma split ----------
  const duo = (id, r, g, b) => `<filter id="${id}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0 0 0 1 0"/><feComponentTransfer><feFuncR type="discrete" tableValues="${r}"/><feFuncG type="discrete" tableValues="${g}"/><feFuncB type="discrete" tableValues="${b}"/></feComponentTransfer></filter>`;
  const chroma = (d) => `<filter id="t2ch${d}" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feOffset in="SourceGraphic" dx="${-d}" dy="0" result="a"/><feColorMatrix in="a" type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="r"/><feOffset in="SourceGraphic" dx="${d}" dy="0" result="b"/><feColorMatrix in="b" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="bl"/><feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="g"/><feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="bl" mode="screen"/></filter>`;
  function defs() {
    if (document.getElementById("t2defs")) return;
    const hex = (c) => [1, 3, 5].map((i) => (parseInt(c.slice(i, i + 2), 16) / 255).toFixed(3));
    const [hr, hg, hb] = hex(C.hero), [cr, cg, cb] = hex(C.cold);
    document.body.insertAdjacentHTML("afterbegin", `<svg id="t2defs" width="0" height="0" style="position:absolute;left:0;top:0"><defs>
      <pattern id="t2ht" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="2.4" fill="${C.ink}"/></pattern>
      <pattern id="t2htw" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="2.6" fill="#fff"/></pattern>
      <filter id="t2glow" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="14"/></filter>
      <filter id="t2soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
      <filter id="t2ol" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="7" result="d"/><feFlood flood-color="${C.paper}"/><feComposite in2="d" operator="in" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="t2tintHero"><feFlood flood-color="${C.heroLight}"/><feComposite in2="SourceAlpha" operator="in"/></filter>
      <filter id="t2tintHero2"><feFlood flood-color="${C.hero}"/><feComposite in2="SourceAlpha" operator="in"/></filter>
      <filter id="t2tintInk"><feFlood flood-color="${C.ink}"/><feComposite in2="SourceAlpha" operator="in"/></filter>
      <filter id="t2paper" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.10 0" result="g"/><feComposite in="g" in2="SourceAlpha" operator="in" result="gg"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="gg"/></feMerge></filter>
      ${duo("t2duoHero", `0.047 ${hr} 0.957`, `0.039 ${hg} 0.929`, `0.063 ${hb} 0.886`)}
      ${duo("t2duoCold", `0.04 ${cr} 0.93`, `0.05 ${cg} 0.96`, `0.09 ${cb} 0.98`)}
      ${duo("t2manga", "0.05 0.05 0.97 0.97", "0.04 0.04 0.95 0.95", "0.06 0.06 0.92 0.92")}
      ${duo("t2duoRed", "0.06 0.78 1.0", "0.03 0.12 0.94", "0.05 0.16 0.86")}
      ${[4, 8, 12, 16].map(chroma).join("")}
    </defs></svg>`);
  }

  // ---------- the per-frame runtime ----------
  const layers = [], mods = [];
  let lastTime = -1;
  const sceneOf = (el) => (el && el.closest ? el.closest(".scene") || el : el);
  // a full-frame SVG layer (draw returns SVG markup) or an HTML layer ({html: true}); redrawn only when the frame changes
  function layer(parent, s, e, draw, opt = {}) {
    const el = document.createElement("div");
    el.className = "t2-layer" + (opt.cls ? " " + opt.cls : "");
    el.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;pointer-events:none;visibility:hidden;${opt.z != null ? "z-index:" + opt.z + ";" : ""}${opt.style || ""}`;
    if (opt.before && parent.firstChild) parent.insertBefore(el, parent.firstChild); else parent.appendChild(el);
    const L = { el, s, e: e == null ? 1e9 : e, draw, html: !!opt.html, lastF: null, vis: false };
    layers.push(L);
    return el;
  }
  // a per-frame callback that styles something (camera kicks, filters); off() runs once when it ends
  function every(s, e, on, off) { const M = { s, e, on, off, active: false }; mods.push(M); return M; }
  function renderAt(time) {
    if (!(time >= 0)) time = 0;
    if (Math.abs(time - lastTime) < 1e-6) return;
    lastTime = time;
    for (const M of mods) { const act = time >= M.s - 1e-4 && time < M.e - 1e-4; if (!act && M.active) { M.active = false; M.off && M.off(); } }
    for (const M of mods) { const act = time >= M.s - 1e-4 && time < M.e - 1e-4; if (act) { M.active = true; M.on(Math.round((time - M.s) * FPS), time); } }
    for (const L of layers) {
      const act = time >= L.s - 1e-4 && time < L.e - 1e-4;
      if (!act) { if (L.vis) { L.el.style.visibility = "hidden"; L.vis = false; } continue; }
      if (!L.vis) { L.el.style.visibility = "visible"; L.vis = true; }
      const f = Math.round((time - L.s) * FPS);
      if (f === L.lastF) continue;
      L.lastF = f;
      let out;
      try { out = L.draw(f, time); } catch (err) { out = ""; console.error("toon2d layer: " + (err && err.stack || err)); }
      if (out == null) continue;
      L.el.innerHTML = L.html ? out : svgWrap(out);
    }
  }

  // ---------- backgrounds and finish ----------
  // grain over everything (changes every frame, like film)
  function finish() {
    const host = document.getElementById("finish");
    if (!host || window.T2_GRAIN === false) return;
    layer(host, 0, window.D || 1e9, (f) => `<filter id="t2grain${f % 12}"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="${f % 12}"/><feColorMatrix type="saturate" values="0"/></filter><rect width="${W}" height="${H}" filter="url(#t2grain${f % 12})" opacity="0.08"/>`, { style: "mix-blend-mode:overlay" });
  }

  // ---------- FX (each returns SVG markup for one frame) ----------
  const fx = {};
  // anime focus lines: thin wedges from the frame edge toward a point; they boil every 2 frames
  fx.focus = (f, { cx = W / 2, cy = H / 2, n = 70, inner = 380, color = C.paper, seed = 1, opacity = 1, width = 1 } = {}) => {
    const r = rng(seed * 977 + Math.floor(f / 2) * 13), R = 2600; let o = "";
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r() * 0.08, w = (0.004 + r() * 0.012) * width, ri = inner * (0.8 + r() * 0.7);
      o += `<polygon points="${(cx + Math.cos(a) * ri).toFixed(1)},${(cy + Math.sin(a) * ri).toFixed(1)} ${(cx + Math.cos(a - w) * R).toFixed(1)},${(cy + Math.sin(a - w) * R).toFixed(1)} ${(cx + Math.cos(a + w) * R).toFixed(1)},${(cy + Math.sin(a + w) * R).toFixed(1)}" fill="${color}"/>`;
    }
    return `<g opacity="${opacity}">${o}</g>`;
  };
  // speed streaks for dashes and pans (new set every frame)
  fx.streaks = (f, { dir = 1, n = 28, color = C.paper, seed = 3, opacity = 0.9, y0 = 0, y1 = H, angle = 0 } = {}) => {
    const r = rng(seed * 31 + f * 7); let o = "";
    for (let i = 0; i < n; i++) {
      const y = lerp(y0, y1, r()), len = 200 + r() * 700, x = r() * (W + len) - len, t = 2 + r() * 7;
      o += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${len.toFixed(0)}" height="${t.toFixed(1)}" rx="${(t / 2).toFixed(1)}" fill="${color}" opacity="${(0.35 + r() * 0.65).toFixed(2)}"/>`;
    }
    return `<g opacity="${opacity}" transform="translate(${W / 2} ${H / 2}) rotate(${angle}) scale(${dir} 1) translate(${-W / 2} ${-H / 2})">${o}</g>`;
  };
  // expanding shock rings (k = frames since the hit)
  fx.rings = (k, { cx, cy, colors = [C.hero, C.cold, C.paper], squash = 0.42, size = 1 } = {}) => {
    if (k < 0 || k > 40) return ""; let o = "";
    colors.forEach((c, i) => { const t = clamp01((k - i * 3) / 26); if (t <= 0) return; const rr = easeOut(t) * (700 + i * 160) * size; o += `<ellipse cx="${cx}" cy="${cy}" rx="${rr.toFixed(1)}" ry="${(rr * squash).toFixed(1)}" fill="none" stroke="${c}" stroke-width="${((1 - t) * 34 + 2).toFixed(1)}" opacity="${(1 - t).toFixed(2)}"/>`; });
    return o;
  };
  // thin glowing sparks flying out of the hit
  fx.sparks = (k, { cx, cy, n = 30, seed = 4, color = C.paper, power = 1 } = {}) => {
    if (k < 0 || k > 30) return ""; const r = rng(seed); let o = "";
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, v = (30 + r() * 60) * power, tt = k < 4 ? k : 4 + (k - 4) * 0.35;
      const x = cx + Math.cos(a) * v * tt, y = cy + Math.sin(a) * v * tt + 0.6 * tt * tt, l = 30 + r() * 50, op = 1 - k / 30;
      o += `<line x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x - Math.cos(a) * l).toFixed(0)}" y2="${(y - Math.sin(a) * l).toFixed(0)}" stroke="${color}" stroke-width="${(3 + r() * 5).toFixed(1)}" stroke-linecap="round" opacity="${op.toFixed(2)}"/>`;
    }
    return o;
  };
  // halftone-shaded shards: a fast burst for 4 frames, then slow-motion drift
  fx.shards = (k, { cx, cy, n = 40, seed = 9, colors = [C.steel, C.paper, C.hero, C.cold], power = 1, dir = 0, spread = Math.PI } = {}) => {
    if (k < 0) return ""; const tt = k < 4 ? k : 4 + (k - 4) * 0.16, r = rng(seed), fade = 1 - ramp(k, 30, 60); let o = "";
    if (fade <= 0) return "";
    for (let i = 0; i < n; i++) {
      const a = dir + (r() * 2 - 1) * spread, v = (50 + r() * 120) * power, sz = 14 + r() * 58, spin = (r() * 2 - 1) * 40;
      const x = cx + Math.cos(a) * v * tt, y = cy + Math.sin(a) * v * tt + 1.2 * tt * tt;
      const pts = [0, 1, 2, 3].slice(0, 3 + (r() > 0.5 ? 1 : 0)).map((j) => { const aa = (j / 3.2) * Math.PI * 2 + r() * 0.9, rr = sz * (0.5 + r() * 0.6); return `${(Math.cos(aa) * rr).toFixed(1)},${(Math.sin(aa) * rr).toFixed(1)}`; }).join(" ");
      o += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(spin * tt).toFixed(1)})" opacity="${fade.toFixed(2)}"><polygon points="${pts}" fill="${colors[i % colors.length]}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/><polygon points="${pts}" fill="url(#t2ht)" opacity="0.55"/></g>`;
    }
    return o;
  };
  // ink splatter that bursts and stays
  fx.splat = (k, { cx, cy, color = C.ink, seed = 5, scale = 1 } = {}) => {
    if (k < 0) return ""; const r = rng(seed), g = easeOut(k / 4), op = 1 - ramp(k, 40, 70); let o = "";
    for (let i = 0; i < 26; i++) {
      const a = r() * Math.PI * 2, d = (60 + r() * 420) * scale, s = (6 + r() * 34) * scale * (1 - (d / (520 * scale)) * 0.6);
      const x = cx + Math.cos(a) * d * g, y = cy + Math.sin(a) * d * g * 0.8;
      o += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(s * g).toFixed(1)}" fill="${color}"/>`;
      if (i % 3 === 0) o += `<line x1="${(cx + Math.cos(a) * d * 0.4 * g).toFixed(0)}" y1="${(cy + Math.sin(a) * d * 0.4 * g * 0.8).toFixed(0)}" x2="${x.toFixed(0)}" y2="${y.toFixed(0)}" stroke="${color}" stroke-width="${(s * 0.7 * g).toFixed(1)}" stroke-linecap="round"/>`;
    }
    return `<g opacity="${op.toFixed(2)}">${o}</g>`;
  };
  // dust ring that rolls out along the floor
  fx.dust = (k, { cx, cy, w = 520, seed = 5, n = 16, color = "#cfc6b8" } = {}) => {
    if (k < 0 || k > 45) return ""; const r = rng(seed), t = easeOut(k / 30), op = 1 - ramp(k, 18, 45); let o = "";
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1, d = (0.3 + r() * 0.8) * w * t, rad = (30 + r() * 60) * (0.6 + t), y = cy - r() * 40 * t;
      o += `<circle cx="${(cx + side * d).toFixed(0)}" cy="${y.toFixed(0)}" r="${rad.toFixed(0)}" fill="${color}" stroke="${C.ink}" stroke-width="5"/>`;
    }
    return `<g opacity="${op.toFixed(2)}">${o}</g>`;
  };
  // jagged ground crack that grows out of a point
  fx.crack = (k, { cx, cy, seed = 11, len = 520 } = {}) => {
    if (k < 0) return ""; const r = rng(seed), g = easeOut(k / 6); let o = "";
    for (let b = 0; b < 5; b++) {
      let x = cx, y = cy; const a0 = (b / 5) * Math.PI - Math.PI + 0.3 + r() * 0.3; let d = `M ${x} ${y}`;
      const segs = 6, L = (len / segs) * (0.6 + r() * 0.6) * g;
      for (let s = 0; s < segs; s++) { const a = a0 + (r() - 0.5) * 0.9; x += Math.cos(a) * L; y += Math.sin(a) * L * 0.35; d += ` L ${x.toFixed(0)} ${y.toFixed(0)}`; }
      o += `<path d="${d}" stroke="${C.ink}" stroke-width="${10 - b}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
    }
    return o;
  };
  // a curved slash smear (a crescent of light): angles in degrees
  fx.slash = ({ cx, cy, r, a0, a1, width = 120, color = "#fff", edge = C.heroLight, opacity = 1, squash = 0.55, rot = 0 } = {}) => {
    if (a1 <= a0) return ""; const n = 24, D = Math.PI / 180, outer = [], inner = [];
    for (let i = 0; i <= n; i++) { const t = i / n, a = (a0 + (a1 - a0) * t) * D, wt = width * Math.sin(Math.PI * Math.pow(t, 0.8)); outer.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r * squash).toFixed(1)}`); inner.push(`${(Math.cos(a) * (r - wt)).toFixed(1)},${(Math.sin(a) * (r - wt) * squash).toFixed(1)}`); }
    const pts = outer.concat(inner.reverse()).join(" ");
    return `<g transform="translate(${cx} ${cy}) rotate(${rot})" opacity="${opacity}"><polygon points="${pts}" fill="${edge}" filter="url(#t2soft)"/><polygon points="${pts}" fill="${color}"/></g>`;
  };
  // soft light bloom after a hit
  fx.bloom = (k, { cx, cy, r = 420, color = C.heroLight, len = 14 } = {}) => { if (k < 0 || k > len) return ""; const t = k / len; return `<circle cx="${cx}" cy="${cy}" r="${(r * (0.6 + 0.6 * t)).toFixed(0)}" fill="${color}" opacity="${(0.55 * (1 - t)).toFixed(2)}" filter="url(#t2glow)"/>`; };
  // floating motes that drift up slowly (ambient after a hit)
  fx.motes = (k, { cx = W / 2, cy = H / 2, n = 30, seed = 8, color = C.paper, rad = 500 } = {}) => {
    if (k < 0) return ""; const r = rng(seed); let o = "";
    for (let i = 0; i < n; i++) { const x = cx + (r() * 2 - 1) * rad + Math.sin(k * 0.05 + i) * 20, y = cy + (r() * 2 - 1) * rad - k * (1 + r() * 2), s = 2 + r() * 5, op = Math.min(1, k / 10) * (0.3 + r() * 0.6); o += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${s.toFixed(1)}" fill="${color}" opacity="${op.toFixed(2)}"/>`; }
    return o;
  };
  // comic impact star (spiky) with a halftone fill
  fx.star = ({ cx, cy, r = 220, points = 12, color = C.gold, rot = 0, seed = 3, scale = 1 } = {}) => {
    const rr = rng(seed); const pts = [];
    for (let i = 0; i < points * 2; i++) { const a = (i / (points * 2)) * Math.PI * 2, R = i % 2 ? r * (0.45 + rr() * 0.12) : r * (0.85 + rr() * 0.3); pts.push(`${(Math.cos(a) * R).toFixed(1)},${(Math.sin(a) * R).toFixed(1)}`); }
    const p = pts.join(" ");
    return `<g transform="translate(${cx} ${cy}) rotate(${rot}) scale(${scale})"><polygon points="${p}" fill="${color}" stroke="${C.ink}" stroke-width="9" stroke-linejoin="round"/><polygon points="${p}" fill="url(#t2ht)" opacity="0.25"/></g>`;
  };
  // jagged lightning bolt between two points (re-drawn every 2 frames)
  fx.bolt = (f, { x1, y1, x2, y2, seed = 1, color = "#fff", glow = C.cold, width = 6, segs = 9, jag = 40 } = {}) => {
    const r = rng(seed * 101 + Math.floor(f / 2) * 7); let d = `M ${x1} ${y1}`;
    const nx = -(y2 - y1), ny = x2 - x1, nl = Math.hypot(nx, ny) || 1;
    for (let i = 1; i < segs; i++) { const t = i / segs, o = (r() * 2 - 1) * jag; d += ` L ${(x1 + (x2 - x1) * t + (nx / nl) * o).toFixed(0)} ${(y1 + (y2 - y1) * t + (ny / nl) * o).toFixed(0)}`; }
    d += ` L ${x2} ${y2}`;
    return `<path d="${d}" stroke="${glow}" stroke-width="${width * 4}" fill="none" opacity="0.5" filter="url(#t2soft)" stroke-linejoin="round"/><path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
  };
  // flickering aura flames around a figure (cx, cy = middle of the body)
  fx.aura = (f, { cx, cy, w = 360, h = 620, color = C.heroLight, core = "#fff", seed = 2, power = 1 } = {}) => {
    const r = rng(seed * 13 + Math.floor(f / 2) * 5); let o = "";
    const ring = (sc, fill, op) => { const pts = []; const n = 26; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, up = Math.max(0, -Math.sin(a)), spike = i % 2 ? 0.85 : 1.1 + r() * 0.35 + up * 0.6 * power; pts.push(`${(cx + Math.cos(a) * (w / 2) * sc * spike).toFixed(0)},${(cy + Math.sin(a) * (h / 2) * sc * (i % 2 ? 0.9 : spike)).toFixed(0)}`); } o += `<polygon points="${pts.join(" ")}" fill="${fill}" opacity="${op}" stroke-linejoin="round"/>`; };
    ring(1.15, color, 0.35); ring(1.0, color, 0.55); ring(0.82, core, 0.35);
    return `<g filter="url(#t2soft)">${o}</g>`;
  };
  // rubber stamp text (k = frames since it lands)
  fx.stamp = (k, { text, x = W / 2, y = 1240, size = 200, rot = -7, color = C.hero, from = 2.2 } = {}) => {
    if (k < -3) return ""; const t = clamp01((k + 3) / 3), sc = k < 0 ? lerp(from, 1, easeIn(t)) : 1 + 0.06 * Math.exp(-k * 0.4) * Math.cos(k * 1.4);
    const op = k < -2 ? 0.4 : 1;
    return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${sc.toFixed(3)})" opacity="${op}"><text x="0" y="0" text-anchor="middle" dominant-baseline="central" font-family="Archivo Black, Arial Black, sans-serif" font-size="${size}" fill="none" stroke="${C.ink}" stroke-width="${size * 0.2}" stroke-linejoin="round" letter-spacing="2">${esc(text)}</text><text x="0" y="0" text-anchor="middle" dominant-baseline="central" font-family="Archivo Black, Arial Black, sans-serif" font-size="${size}" fill="${color}" letter-spacing="2">${esc(text)}</text><text x="0" y="0" text-anchor="middle" dominant-baseline="central" font-family="Archivo Black, Arial Black, sans-serif" font-size="${size}" fill="url(#t2ht)" opacity="0.25" letter-spacing="2">${esc(text)}</text></g>`;
  };
  // drifting debris that keeps moving to the end of the shot
  fx.drift = (k, { cx, cy, n = 50, seed = 31, power = 1, size = 1, colors = [C.paper, C.hero, C.ink, C.cold], grav = 0.25 } = {}) => {
    if (k < 0) return ""; const r = rng(seed), tt = k < 4 ? k : 4 + (k - 4) * 0.2; let o = "";
    for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, v = (20 + r() * 70) * power, s = (5 + r() * 16) * size, x = cx + Math.cos(a) * v * tt, y = cy + Math.sin(a) * v * tt + grav * tt * tt, rot = (r() * 2 - 1) * 30 * tt; o += `<rect x="${(-s / 2).toFixed(1)}" y="${(-s / 4).toFixed(1)}" width="${s.toFixed(1)}" height="${(s / 2).toFixed(1)}" fill="${colors[i % colors.length]}" transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${rot.toFixed(0)})"/>`; }
    return o;
  };

  // ---------- the impact camera: hit-stop push, three impact frames, kick, shake, chroma ----------
  // flash: three CSS filters for the three impact frames (frame 0, 1, 2 after the hit)
  const FLASH = {
    ink: ["grayscale(1) invert(1) contrast(4)", "url(#t2duoHero)", "url(#t2manga)"],
    hero: ["url(#t2duoHero)", "url(#t2duoCold)", "grayscale(1) invert(1) contrast(4)"],
    manga: ["url(#t2manga)", "grayscale(1) invert(1) contrast(4)", "url(#t2manga)"],
    red: ["url(#t2duoRed)", "grayscale(1) invert(1) contrast(4)", "url(#t2manga)"],
    soft: ["brightness(1.8) saturate(0.4)", "brightness(1.3)", "none"],
  };
  function hitcam(target, t, { amp = 40, flash = "ink", frames = true, chromaMax = 16, kick = 0.08 } = {}) {
    const el = sceneOf(target), F = typeof flash === "string" ? FLASH[flash] || FLASH.ink : flash;
    let ov = el.querySelector(":scope > .t2-hitov");
    if (!ov) { ov = document.createElement("div"); ov.className = "t2-hitov"; ov.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:40;opacity:0"; el.appendChild(ov); }
    every(t - 2 / FPS, t + 18 / FPS, (k0) => {
      const k = k0 - 2; let ex = 1, rot = 0, dx = 0, dy = 0, filt = "none";
      if (k === -2) ex = 1.03; if (k === -1) ex = 1.065;
      if (frames && k >= 0 && k <= 2) { ex = [1.12, 1.2, 1.07][k]; rot = [-2.5, 3, -1.2][k]; dx = [0, 26, -18][k]; dy = [0, -14, 0][k]; filt = F[k]; }
      const sk = shake(k - 3, amp, 9);
      const kk = k >= 3 && k < 16 ? 1 + kick * (1 - easeOut((k - 3) / 13)) : 1;
      if (k >= 3 && k <= 12 && chromaMax) { const c = Math.round(((chromaMax * (1 - (k - 3) / 9)) / 4)) * 4; if (c >= 4) filt = `url(#t2ch${Math.min(16, c)})`; }
      el.style.translate = `${(sk.x + dx).toFixed(1)}px ${(sk.y + dy).toFixed(1)}px`;
      el.style.rotate = `${(sk.r + rot).toFixed(2)}deg`;
      el.style.scale = String((ex * kk).toFixed(4));
      el.style.filter = filt;
      // hit-stop: a hard vignette clamps down on the contact; the 3rd impact frame gets a halftone screen
      ov.style.opacity = k < 0 ? "1" : k === 2 && frames ? "0.35" : "0";
      ov.style.background = k < 0 ? "radial-gradient(70% 55% at 50% 45%, transparent 40%, rgba(12,10,16,0.75) 100%)" : `radial-gradient(${C.ink} 2.2px, transparent 2.6px) 0 0/12px 12px`;
    }, () => { el.style.translate = ""; el.style.rotate = ""; el.style.scale = ""; el.style.filter = ""; ov.style.opacity = "0"; });
  }

  // one call for a hit on a word: camera + focus lines + rings + sparks + shards (+ optional stamp)
  function impact(cam, t, o = {}) {
    const { x = W / 2, y = 820, color = C.paper, lines = true, rings = true, sparks = true, shards = false, flash = "ink", amp = 40, frames = true, stamp = null, stampY = 1180, seed = 7, power = 1 } = o;
    hitcam(cam, t, { amp, flash, frames, chromaMax: o.chroma ?? 16 });
    layer(cam, t, t + 1.4, (f) => {
      let s = "";
      if (lines && f < 2) s += fx.focus(f, { cx: x, cy: y, n: 110, inner: 240, color: C.ink, seed });
      if (lines && f >= 2 && f < 22) s += fx.focus(f, { cx: x, cy: y, n: 70, inner: 420, opacity: 1 - (f - 2) / 20, seed: seed + 1, color });
      if (rings) s += fx.rings(f - 1, { cx: x, cy: y + 60, size: power });
      s += fx.bloom(f - 3, { cx: x, cy: y });
      if (sparks) s += fx.sparks(f, { cx: x, cy: y, n: 34, power, seed });
      if (shards) s += fx.shards(f, { cx: x, cy: y, power, seed: seed + 2 });
      if (stamp) s += fx.stamp(f - 4, { text: stamp, y: stampY });
      return s;
    }, { z: o.z ?? 30 });
  }

  // ---------- keyframe tracks (shared by the agent, targets and critters) ----------
  // keys: { t, d, ease, vals }. Numbers blend from the value before the key; strings and booleans switch at t.
  function track(base) {
    const keys = [];
    const api = {
      keys,
      to(t, vals, d = 0.18, ease = "out") { keys.push({ t, d: Math.max(d, 1e-3), ease: EASE[ease] || ease, vals }); keys.sort((a, b) => a.t - b.t); return api; },
      set(t, vals) { return api.to(t, vals, 1e-3, "snap"); },
      at(time) {
        const cur = { ...base };
        for (const k of keys) {
          if (time < k.t) break;
          const p = k.ease((time - k.t) / k.d);
          for (const [v, val] of Object.entries(k.vals)) { if (typeof val === "number" && typeof cur[v] === "number") cur[v] = lerp(cur[v], val, p); else cur[v] = val; }
        }
        return cur;
      },
    };
    return api;
  }

  // ---------- the agent: our own 2D spy character (tux, shades, quiff, a badge on the lapel) ----------
  // Body space: origin between the feet, faces +x, about 480 units tall at s=1.
  // Angles for arms and legs: 0 = straight down, -90 = forward (+x), -180 = up, 90 = back.
  const SW = 9;
  const armVec = (ang, L) => { const a = (ang * Math.PI) / 180; return { x: -L * Math.sin(a), y: L * Math.cos(a) }; };
  const handPos = (p) => { const v = armVec(p.armF ?? 20, 150 * (p.armFLen ?? 1) + 6); return { x: 92 + v.x, y: -268 + v.y }; };
  const toWorld = (p, x, y, s = 1, lean = 0, flip = false) => { const a = (lean * Math.PI) / 180, rx = p.x * Math.cos(a) - p.y * Math.sin(a), ry = p.x * Math.sin(a) + p.y * Math.cos(a); return { x: x + rx * s * (flip ? -1 : 1), y: y + ry * s }; };
  const limb = (x, y, ang, L, w, fill, cuff, end) => `<g transform="translate(${x} ${y}) rotate(${ang.toFixed(1)})"><rect x="${-w / 2}" y="-12" width="${w}" height="${(L + 12).toFixed(1)}" rx="${w / 2}" fill="${fill}" stroke="${C.ink}" stroke-width="${SW}"/>${cuff ? `<rect x="${-w / 2 + 2}" y="${(L - 30).toFixed(1)}" width="${w - 4}" height="16" fill="${C.shirt}" stroke="${C.ink}" stroke-width="5"/>` : ""}<g transform="translate(0 ${L.toFixed(1)})">${end}</g></g>`;
  const hand = (fist, big = 1, skin = C.hero) => `<g transform="scale(${big})"><circle cx="0" cy="8" r="${fist ? 30 : 26}" fill="${skin}" stroke="${C.ink}" stroke-width="${SW - 1}"/>${fist ? `<path d="M -16 -2 L -16 18 M -3 -4 L -3 20 M 10 -2 L 10 18" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/>` : ""}</g>`;
  const shoe = `<g><path d="M -26 -6 L 34 -6 Q 62 -4 62 14 L 62 22 L -30 22 Q -34 8 -26 -6 Z" fill="${C.ink}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/><path d="M 8 0 Q 40 0 52 10" stroke="#5a5566" stroke-width="6" fill="none" stroke-linecap="round"/></g>`;
  // the lapel badge: a four-point spark (swap it with T.C.badge = "<svg markup centred on 0,0>")
  const badge = () => C.badge || `<path d="M 0 -17 Q 3 -3 17 0 Q 3 3 0 17 Q -3 3 -17 0 Q -3 -3 0 -17 Z" fill="${C.hero}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>`;
  function weaponArt(w, glow, muzzle) {
    if (!w) return "";
    if (w === "katana") return `<g>${glow > 0 ? `<g filter="url(#t2glow)" opacity="${glow}"><path d="M 40 -4 L 520 -22 Q 560 -14 520 6 L 40 10 Z" fill="${C.heroLight}" stroke="${C.heroLight}" stroke-width="34" stroke-linejoin="round"/></g>` : ""}<path d="M 40 -6 L 520 -22 Q 566 -12 520 8 L 40 8 Z" fill="#f7fbff" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/><path d="M 60 -1 L 516 -12" stroke="${glow > 0 ? C.heroLight : C.cold}" stroke-width="5"/><ellipse cx="34" cy="1" rx="10" ry="30" fill="${C.hero}" stroke="${C.ink}" stroke-width="6"/><rect x="-62" y="-11" width="96" height="24" rx="8" fill="${C.ink}"/>${[0, 1, 2].map((i) => `<path d="M ${-52 + i * 28} -11 L ${-40 + i * 28} 13" stroke="${C.hero}" stroke-width="5"/>`).join("")}</g>`;
    if (w === "pen") return `<g>${glow > 0 ? `<rect x="-20" y="-16" width="190" height="32" rx="16" fill="${C.heroLight}" opacity="${glow}" filter="url(#t2glow)"/>` : ""}<rect x="-10" y="-11" width="160" height="22" rx="11" fill="${C.ink}"/><rect x="30" y="-11" width="18" height="22" fill="#c9b27a"/><path d="M 150 -9 L 182 0 L 150 9 Z" fill="#c9b27a" stroke="${C.ink}" stroke-width="4"/>${muzzle > 0 ? `<circle cx="186" cy="0" r="${18 * muzzle}" fill="#fff" stroke="${C.hero}" stroke-width="6"/>` : ""}</g>`;
    if (w === "laptop") return `<g transform="rotate(-90)"><rect x="-90" y="-70" width="180" height="120" rx="10" fill="${C.tuxL}" stroke="${C.ink}" stroke-width="7"/><rect x="-74" y="-56" width="148" height="92" rx="4" fill="${C.cold}"/><path d="M -60 -36 L 10 -36 M -60 -14 L 40 -14 M -60 8 L -10 8" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/><rect x="-110" y="50" width="220" height="18" rx="6" fill="${C.steel}" stroke="${C.ink}" stroke-width="6"/></g>`;
    if (w === "phone") return `<g transform="rotate(-90)"><rect x="-40" y="-70" width="80" height="140" rx="14" fill="${C.ink}" stroke="${C.ink}" stroke-width="6"/><rect x="-32" y="-58" width="64" height="112" rx="6" fill="${C.heroLight}"/></g>`;
    return "";
  }
  // one frame of the agent as SVG markup
  function agentSVG(x, y, s, p, f, opt = {}) {
    const { lean = 0, squash = 1, armF = 20, armB = -10, armFLen = 1, armBLen = 1, legF = -8, legB = 10, legFLen = 1, legBLen = 1, face = "smirk", weapon = null, tails = 0.5, glint = 0, look = 1, fist = false, bigFist = 1, muzzle = 0, bladeGlow = 0 } = p;
    const flip = !!p.flip, skin = C.hero, skinD = C.heroDark;
    const hp = handPos(p), wa = p.weaponAngle ?? armF + 90;
    const tailFlap = (off) => { const wv = Math.sin(f * 0.7 + off) * 10 * tails, back = 40 + 70 * tails; return `M ${-52 + off * 16} -150 L ${(-70 - back * 0.7 + wv).toFixed(1)} ${(-66 + 24 * (1 - tails) + wv).toFixed(1)} L ${-40 + off * 14} -96 Z`; };
    const ex = 16 + look * 6, g = glint > 0 && glint < 1 ? glint : -1, sh = `M ${-58 + ex} -398 L ${86 + ex} -404 L ${80 + ex} -372 Q ${56 + ex} -350 ${28 + ex} -366 L ${18 + ex} -376 L ${8 + ex} -366 Q ${-24 + ex} -350 ${-52 + ex} -372 Z`;
    const id = "ag" + (opt.id || 0);
    const mouth = {
      smirk: `<path d="M ${-4 + ex} -326 Q ${30 + ex} -318 ${56 + ex} -338" stroke="${C.ink}" stroke-width="8" fill="none" stroke-linecap="round"/>`,
      cold: `<path d="M ${ex} -326 L ${44 + ex} -328" stroke="${C.ink}" stroke-width="8" stroke-linecap="round"/>`,
      grit: `<g><rect x="${-6 + ex}" y="-340" width="60" height="22" rx="6" fill="#fff" stroke="${C.ink}" stroke-width="6"/><path d="M ${14 + ex} -340 L ${14 + ex} -318 M ${34 + ex} -340 L ${34 + ex} -318" stroke="${C.ink}" stroke-width="4"/></g>`,
      shout: `<path d="M ${-4 + ex} -342 Q ${26 + ex} -290 ${58 + ex} -344 Z" fill="${C.ink}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>`,
      grin: `<path d="M ${-6 + ex} -340 Q ${26 + ex} -300 ${60 + ex} -342 Z" fill="#fff" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>`,
    }[face] || "";
    const body = `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${((flip ? -1 : 1) * s * (p.spinX ?? 1)).toFixed(3)} ${s}) rotate(${lean.toFixed(1)}) scale(${(1 / Math.sqrt(squash)).toFixed(3)} ${squash.toFixed(3)})">
      ${limb(-86, -266, armB, 150 * armBLen, 44, C.tux, true, hand(fist, 1, skin))}
      <path d="${tailFlap(0)}" fill="${C.tux}" stroke="${C.ink}" stroke-width="${SW}" stroke-linejoin="round"/><path d="${tailFlap(1.3)}" fill="${C.tuxL}" stroke="${C.ink}" stroke-width="${SW}" stroke-linejoin="round"/>
      ${limb(-30, -122, legB, 112 * legBLen, 50, C.tux, false, shoe)}${limb(32, -122, legF, 112 * legFLen, 50, C.tuxL, false, shoe)}
      <path d="M -112 -292 Q -128 -290 -122 -262 L -64 -110 Q 0 -98 64 -110 L 122 -262 Q 128 -290 112 -292 Q 0 -310 -112 -292 Z" fill="${C.tux}" stroke="${C.ink}" stroke-width="${SW + 1}" stroke-linejoin="round"/>
      <path d="M -40 -296 L 0 -186 L 40 -296 Z" fill="${C.shirt}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/><circle cx="0" cy="-238" r="5" fill="${C.ink}"/><circle cx="0" cy="-212" r="5" fill="${C.ink}"/>
      <path d="M -50 -150 L 0 -168 L 50 -150" stroke="#3d3848" stroke-width="5" fill="none"/><circle cx="0" cy="-166" r="7" fill="#3d3848" stroke="${C.ink}" stroke-width="3"/>
      <path d="M -40 -296 L -72 -282 L -30 -200 L 0 -186 Z" fill="${C.tuxL}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/><path d="M 40 -296 L 72 -282 L 30 -200 L 0 -186 Z" fill="${C.tuxL}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M -60 -282 L -26 -210" stroke="#5a5566" stroke-width="5" stroke-linecap="round"/>
      <path d="M -36 -300 L -2 -284 L -36 -268 Z M 36 -300 L 2 -284 L 36 -268 Z" fill="${C.ink}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/><rect x="-9" y="-292" width="18" height="16" rx="4" fill="${C.ink}"/>
      <path d="M -88 -236 L -58 -236 L -64 -214 Z" fill="${C.hero}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="54" cy="-248" r="25" fill="${C.shirt}" stroke="${C.ink}" stroke-width="6"/><g transform="translate(54 -248)">${badge()}</g>
      <rect x="-26" y="-312" width="52" height="24" fill="${skinD}" stroke="${C.ink}" stroke-width="6"/>
      <path d="M -84 -360 C -92 -432, -40 -462, 6 -462 C 66 -462, 96 -424, 92 -368 C 90 -326, 60 -294, 8 -292 C -46 -292, -80 -318, -84 -360 Z" fill="${skin}" stroke="${C.ink}" stroke-width="${SW + 1}"/>
      <path d="M -60 -330 C -40 -300, 30 -296, 70 -330 C 50 -300, -30 -296, -60 -330 Z" fill="${skinD}" opacity="0.6"/><ellipse cx="-40" cy="-418" rx="22" ry="12" fill="#fff" opacity="0.35" transform="rotate(-20 -40 -418)"/>
      <circle cx="-78" cy="-366" r="12" fill="${C.cold}" stroke="${C.ink}" stroke-width="5"/><path d="M -82 -354 q -14 8 0 16 q 14 8 0 16 q -14 8 0 16 q 10 6 6 24" stroke="${C.cold}" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M -86 -384 C -94 -450, -30 -486, 30 -478 C 70 -476, 104 -456, 118 -488 C 122 -446, 104 -414, 70 -420 C 20 -428, -40 -420, -86 -384 Z" fill="${C.ink}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/><path d="M -40 -446 C 0 -470, 60 -462, 98 -472" stroke="#4a4556" stroke-width="6" fill="none" stroke-linecap="round"/>
      <clipPath id="${id}sh"><path d="${sh}"/></clipPath><path d="${sh}" fill="${C.ink}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>
      <g clip-path="url(#${id}sh)"><path d="M ${-40 + ex} -396 L ${70 + ex} -400 L ${68 + ex} -392 L ${-40 + ex} -388 Z" fill="#3d3848"/>${g >= 0 ? `<rect x="${(-90 + ex + g * 200).toFixed(1)}" y="-420" width="22" height="90" fill="#fff" transform="rotate(24 ${(-80 + ex + g * 200).toFixed(1)} -380)"/>` : ""}</g>
      <path d="M ${-58 + ex} -396 L -84 -388" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/>
      ${mouth}
      ${limb(92, -266, armF, 150 * armFLen, 46, C.tuxL, true, hand(fist, bigFist, skin))}
      ${weapon ? `<g transform="translate(${hp.x.toFixed(1)} ${hp.y.toFixed(1)}) rotate(${wa.toFixed(1)}) scale(${p.weaponScale ?? 1})">${weaponArt(weapon, bladeGlow, muzzle)}</g>` : ""}
    </g>`;
    const filt = opt.tint ? `filter="url(#${opt.tint})"` : opt.outline === false ? "" : `filter="url(#t2ol)"`;
    return `<g ${filt} opacity="${opt.opacity ?? p.opacity ?? 1}">${body}</g>`;
  }

  // pose presets for a.do(t, name). Each is a list of [offset seconds, pose, duration, ease].
  const PRESETS = {
    idle: [[0, { armF: 20, armB: -10, legF: -8, legB: 10, lean: 0, fist: false, face: "smirk", tails: 0.5, squash: 1, bigFist: 1, armFLen: 1 }, 0.25]],
    point: [[0, { armF: -100, armFLen: 1.05, lean: 6, face: "smirk", fist: false }, 0.16, "back"]],
    punch: [[-0.18, { armF: 60, lean: -8, fist: true, face: "grit", squash: 0.94 }, 0.14], [0, { armF: -92, armFLen: 1.2, lean: 18, bigFist: 1.5, face: "shout", squash: 1.04, legF: -40, legB: 30 }, 0.06, "out"], [0.4, { armF: 20, armFLen: 1, lean: 4, bigFist: 1, face: "smirk", squash: 1, legF: -8, legB: 10 }, 0.3, "inout"]],
    uppercut: [[-0.2, { armF: 50, lean: -10, fist: true, face: "grit", squash: 0.88 }, 0.16], [0, { armF: -172, armFLen: 1.2, lean: 12, bigFist: 1.5, face: "shout", squash: 1.08, jump: 60 }, 0.07, "out"], [0.5, { armF: 20, armFLen: 1, lean: 0, bigFist: 1, face: "smirk", squash: 1, jump: 0 }, 0.35, "inout"]],
    cheer: [[0, { armF: -160, armB: -200, fist: true, face: "grin", lean: 0, jump: 40 }, 0.14, "back"], [0.35, { jump: 0 }, 0.2, "in"]],
    shrug: [[0, { armF: -40, armB: 40, fist: false, face: "cold", lean: -4 }, 0.2, "back"]],
    charge: [[0, { armF: 70, armB: 60, fist: true, face: "grit", squash: 0.9, lean: -6, legF: -30, legB: 30 }, 0.25, "out"]],
    dash: [[0, { lean: 24, legF: -60, legB: 50, armB: 70, armF: 40, tails: 1.5, face: "grit" }, 0.12]],
    kick: [[-0.15, { legF: 30, lean: -10, squash: 0.92 }, 0.12], [0, { legF: -100, legFLen: 1.25, lean: -28, armF: -40, armB: 60, face: "shout" }, 0.06], [0.45, { legF: -8, legFLen: 1, lean: 0, armF: 20, armB: -10, face: "smirk" }, 0.3, "inout"]],
    slash: [[-0.3, { weapon: "katana", armF: 70, armB: 70, lean: 24, face: "grit", tails: 1.5, bladeGlow: 0.8 }, 0.15], [-0.06, { armF: -128, lean: 30 }, 0.06, "in"], [0, { armF: -150, lean: 12, face: "cold", bladeGlow: 1 }, 0.3, "out"]],
    glint: [[0, { glint: 0.01 }, 0.001, "snap"], [0, { glint: 0.99 }, 0.35, "inout"], [0.36, { glint: 0 }, 0.001, "snap"]],
    land: [[0, { squash: 0.8 }, 0.05], [0.08, { squash: 1.05 }, 0.12, "out"], [0.22, { squash: 1 }, 0.15]],
    hop: [[0, { squash: 0.86 }, 0.06], [0.07, { jump: 120, squash: 1.1 }, 0.16, "out"], [0.25, { jump: 0, squash: 1 }, 0.16, "in"], [0.41, { squash: 0.88 }, 0.04], [0.46, { squash: 1 }, 0.12, "back"]],
    fold: [[0, { armF: -60, armB: -40, armFLen: 0.6, armBLen: 0.6, fist: true, face: "cold" }, 0.2]],
    hold: [[0, { armF: -130, armB: -130, fist: false, face: "grin" }, 0.2, "back"]],
  };
  function agent(cam, s, e, o = {}) {
    const base = { x: o.x ?? 540, y: o.y ?? 1250, s: o.s ?? 1.2, flip: !!o.flip, jump: 0, opacity: 1, breathe: o.breathe ?? 1, ghosts: 0, ...PRESETS.idle[0][1], ...(o.pose || {}) };
    const tr = track(base), id = layers.length + 1;
    const el = layer(cam, s, e, (f, time) => {
      const p = tr.at(time), b = Math.sin(time * 3.1) * 4 * p.breathe;
      const y = p.y - p.jump * p.s + b * 0;
      const pose = { ...p, squash: p.squash * (1 + 0.012 * Math.sin(time * 3.1) * p.breathe) };
      let out = "";
      for (let i = p.ghosts | 0; i >= 1; i--) out += agentSVG(p.x - (p.flip ? -1 : 1) * i * 140, y + i * 12, p.s, pose, f, { id: id * 10 + i, opacity: 0.55 / i, tint: i === 1 ? "t2tintHero" : "t2tintHero2" });
      return out + agentSVG(p.x, y, p.s, pose, f, { id, outline: o.outline });
    }, { z: o.z });
    const a = {
      el, track: tr,
      to(t, vals, d, ease) { tr.to(t, vals, d, ease); return a; },
      set(t, vals) { tr.set(t, vals); return a; },
      do(t, name, extra = {}) { const P = PRESETS[name]; if (!P) throw new Error(`agent: no preset "${name}" (have ${Object.keys(PRESETS).join(", ")})`); P.forEach(([dt, v, d, ease]) => tr.to(t + dt, { ...v, ...(dt === 0 ? extra : {}) }, d, ease)); return a; },
      move(t, x, y, d = 0.35, ease = "inout") { tr.to(t, { x, ...(y != null ? { y } : {}) }, d, ease); return a; },
      // where the front hand is on screen at a moment (to aim effects)
      hand(time) { const p = tr.at(time); return toWorld(handPos(p), p.x, p.y - p.jump * p.s, p.s, p.lean, p.flip); },
      head(time) { const p = tr.at(time); return toWorld({ x: 10, y: -380 }, p.x, p.y - p.jump * p.s, p.s, p.lean, p.flip); },
    };
    return a;
  }

  // ---------- targets: a thing with a face that gets hit ----------
  const VW = 420, VH = 470;
  const ICONS = {
    app: `<rect x="-90" y="-70" width="180" height="140" rx="16" fill="#fff" stroke="${C.ink}" stroke-width="9"/><rect x="-90" y="-70" width="180" height="34" rx="12" fill="${C.ink}"/><circle cx="-66" cy="-53" r="7" fill="${C.red}"/><circle cx="-44" cy="-53" r="7" fill="${C.gold}"/>`,
    doc: `<path d="M -70 -90 L 40 -90 L 80 -50 L 80 90 L -70 90 Z" fill="#fff" stroke="${C.ink}" stroke-width="9" stroke-linejoin="round"/><path d="M -40 -40 L 50 -40 M -40 -5 L 50 -5 M -40 30 L 20 30" stroke="${C.ink}" stroke-width="9" stroke-linecap="round"/>`,
    play: `<circle r="90" fill="#fff" stroke="${C.ink}" stroke-width="9"/><path d="M -28 -46 L 50 0 L -28 46 Z" fill="${C.ink}"/>`,
    chat: `<path d="M -95 -70 Q -95 -90 -75 -90 L 75 -90 Q 95 -90 95 -70 L 95 30 Q 95 50 75 50 L -20 50 L -60 90 L -55 50 L -75 50 Q -95 50 -95 30 Z" fill="#fff" stroke="${C.ink}" stroke-width="9" stroke-linejoin="round"/>`,
    cam: `<rect x="-95" y="-55" width="150" height="110" rx="18" fill="#fff" stroke="${C.ink}" stroke-width="9"/><path d="M 55 -20 L 100 -50 L 100 50 L 55 20 Z" fill="#fff" stroke="${C.ink}" stroke-width="9" stroke-linejoin="round"/>`,
    box: `<path d="M -90 -40 L 0 -85 L 90 -40 L 90 60 L 0 100 L -90 60 Z" fill="#c9a26b" stroke="${C.ink}" stroke-width="9" stroke-linejoin="round"/><path d="M -90 -40 L 0 5 L 90 -40 M 0 5 L 0 100" stroke="${C.ink}" stroke-width="9" fill="none"/>`,
    clock: `<circle r="90" fill="#fff" stroke="${C.ink}" stroke-width="9"/><path d="M 0 0 L 0 -55 M 0 0 L 40 20" stroke="${C.ink}" stroke-width="11" stroke-linecap="round"/>`,
    money: `<rect x="-100" y="-60" width="200" height="120" rx="12" fill="#9fd68a" stroke="${C.ink}" stroke-width="9"/><circle r="34" fill="#fff" stroke="${C.ink}" stroke-width="7"/><text y="14" text-anchor="middle" font-family="Archivo Black" font-size="44" fill="${C.ink}">$</text>`,
    timeline: `<rect x="-100" y="-70" width="200" height="140" rx="12" fill="#fff" stroke="${C.ink}" stroke-width="9"/><rect x="-80" y="-45" width="90" height="22" rx="5" fill="${C.cold}"/><rect x="-20" y="-10" width="100" height="22" rx="5" fill="${C.gold}"/><rect x="-80" y="25" width="60" height="22" rx="5" fill="${C.hero}"/><path d="M 30 -60 L 30 60" stroke="${C.red}" stroke-width="7"/>`,
  };
  // one frame of a target (centre x, y). scared/dead 0..1, crack 0..1, clip = polygon points in local space
  function targetSVG(x, y, s, o = {}) {
    const { label = "", color = C.cold, color2 = C.coldDark, icon = "app", scared = 0, dead = 0, crack = 0, rot = 0, clip = null, edge = null, edgeGlow = 1, sq = 1, id = 0 } = o;
    const fs = Math.min(76, (VW - 60) / Math.max(1, label.length) * 1.55);
    const eyes = dead > 0.5
      ? `<path d="M -92 -12 l 36 36 m 0 -36 l -36 36 M 56 -12 l 36 36 m 0 -36 l -36 36" stroke="${C.ink}" stroke-width="11" stroke-linecap="round"/>`
      : `<ellipse cx="-74" cy="6" rx="${22 + scared * 8}" ry="${26 + scared * 10}" fill="#fff" stroke="${C.ink}" stroke-width="7"/><ellipse cx="74" cy="6" rx="${22 + scared * 8}" ry="${26 + scared * 10}" fill="#fff" stroke="${C.ink}" stroke-width="7"/><circle cx="${-74 - scared * 4}" cy="${10 - scared * 4}" r="${11 - scared * 4}" fill="${C.ink}"/><circle cx="${74 - scared * 4}" cy="${10 - scared * 4}" r="${11 - scared * 4}" fill="${C.ink}"/>${scared > 0.3 ? `<path d="M -110 -42 L -46 -28 M 110 -42 L 46 -28" stroke="${C.ink}" stroke-width="8" stroke-linecap="round"/>` : ""}`;
    const mouth = dead > 0.5 ? `<path d="M -30 74 Q 0 58 30 74" stroke="${C.ink}" stroke-width="9" fill="none" stroke-linecap="round"/>` : scared > 0.3 ? `<ellipse cx="0" cy="78" rx="${18 + scared * 10}" ry="${14 + scared * 18}" fill="${C.ink}"/>` : `<path d="M -30 66 Q 0 92 30 66" stroke="${C.ink}" stroke-width="9" fill="none" stroke-linecap="round"/>`;
    const sweat = scared > 0.5 ? `<path d="M 150 -120 q 14 26 0 34 q -14 -8 0 -34 Z" fill="${C.cold}" stroke="${C.ink}" stroke-width="5"/>` : "";
    const cracks = crack > 0 ? `<path d="M -60 -${VH / 2} L -20 -120 L -70 -40 L 10 40 L -30 140 M 120 -${VH / 2} L 90 -100 L 140 -20" stroke="${C.ink}" stroke-width="9" fill="none" stroke-linejoin="round" opacity="${crack}"/>` : "";
    const cid = `tg${id}`;
    const inner = `<rect x="${-VW / 2}" y="${-VH / 2}" width="${VW}" height="${VH}" rx="56" fill="${color}" stroke="${C.ink}" stroke-width="12"/><rect x="${-VW / 2 + 18}" y="${VH / 2 - 70}" width="${VW - 36}" height="44" rx="22" fill="${color2}" opacity="0.6"/><rect x="${-VW / 2}" y="${-VH / 2}" width="${VW}" height="${VH}" rx="56" fill="url(#t2ht)" opacity="0.12"/>
      <g transform="translate(0 -110) scale(0.85)">${ICONS[icon] || icon}</g><g transform="translate(0 60)">${eyes}${mouth}</g>${sweat}
      ${label ? `<text x="0" y="${VH / 2 - 40}" text-anchor="middle" font-family="Archivo Black, Arial Black, sans-serif" font-size="${fs.toFixed(0)}" fill="#fff" stroke="${C.ink}" stroke-width="12" paint-order="stroke" stroke-linejoin="round">${esc(label)}</text>` : ""}${cracks}`;
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(2)}) scale(${(s / Math.sqrt(sq)).toFixed(3)} ${(s * sq).toFixed(3)})">${clip ? `<clipPath id="${cid}"><polygon points="${clip}"/></clipPath><g clip-path="url(#${cid})">${inner}</g>` : inner}${edge ? `<polyline points="${edge}" stroke="#fff" stroke-width="10" opacity="${edgeGlow}" fill="none" stroke-linecap="round"/>` : ""}</g>`;
  }
  function target(cam, s, e, o = {}) {
    const base = { x: o.x ?? 540, y: o.y ?? 900, s: o.s ?? 1, rot: 0, scared: 0, dead: 0, crack: 0, sq: 1, opacity: 1, jump: 0 };
    const tr = track(base), id = layers.length + 1;
    const el = layer(cam, s, e, (f, time) => { const p = tr.at(time), wob = Math.sin(time * 4.2) * 1.5 * (1 - p.dead); return `<g opacity="${p.opacity}">${targetSVG(p.x, p.y - p.jump + wob, p.s, { ...o, ...p, rot: p.rot + wob * 0.6, id })}</g>`; }, { z: o.z });
    const api = {
      el, track: tr,
      to(t, v, d, ease) { tr.to(t, v, d, ease); return api; },
      scare(t) { tr.to(t, { scared: 1 }, 0.15); tr.to(t, { jump: 40 }, 0.08, "out"); tr.to(t + 0.1, { jump: 0 }, 0.12, "in"); return api; },
      pop(t) { tr.set(t - 0.001, { s: 0 }); tr.to(t, { s: o.s ?? 1 }, 0.4, "back"); return api; },
      hit(t, dx = 260) { tr.to(t, { x: (o.x ?? 540) + dx, rot: dx > 0 ? 14 : -14, scared: 1, crack: 1, sq: 0.85 }, 0.12, "out"); tr.to(t + 0.12, { sq: 1 }, 0.2, "back"); return api; },
      die(t) { tr.to(t, { dead: 1, scared: 0 }, 0.01, "snap"); return api; },
    };
    if (o.popAt != null) api.pop(o.popAt);
    return api;
  }

  // ---------- kills: full 3 s finishers. The hit lands on `at` (a time in seconds). ----------
  const FLOOR = 1220;
  const KILLS = {};
  // KATANA: dash-through cut, the target splits along the slash and the top half slides off
  KILLS.katana = { hit: 14, len: 84, draw(f, o) {
    const hit = 14, t = f >= hit - 2 && f < hit ? hit - 2 : f, k = f - hit;
    const vx = 560, vs = 1.15, vy = FLOOR - (VH / 2) * vs;
    const dashT = clamp01(t / (hit - 2)), heroX = k < 0 ? lerp(o.hx0 ?? -120, 830, Math.pow(dashT, 1.5)) : lerp(830, 900, easeOut(clamp01(k / 10)));
    const heroY = FLOOR + 40 - (k < 0 ? Math.sin(Math.PI * clamp01((t + 6) / (hit + 6))) * 220 : 0);
    const sw = easeIn(ramp(t, 4, hit - 2)), armF = k < 0 ? lerp(70, -128, sw) : k < 14 ? lerp(-128, -150, easeOut(k / 14)) : lerp(-150, 30, easeInOut(ramp(k, 14, 24)));
    const pose = k < 0 ? { lean: 24 + sw * 10, armF, armB: 70, weapon: "katana", face: "grit", tails: 1.5, legF: -60, legB: 50, bladeGlow: 0.6 + sw * 0.4 }
      : k < 14 ? { lean: 14 - k * 0.5, armF, armB: 60, weapon: "katana", face: k < 3 ? "grit" : "cold", tails: 1.2 - k * 0.05, legF: -50 + (k < 3 ? k * 6 : 18), legB: 40, bladeGlow: 1 - k * 0.04 }
      : { lean: lerp(8, 0, ramp(k, 14, 24)), armF, armB: 10, weapon: "katana", face: "smirk", tails: 0.5, legF: -14, legB: 14, glint: ramp(k, 24, 34), bladeGlow: 0.95 };
    const L0 = { x: -260, y: 150 }, L1 = { x: 260, y: -110 }, tx = 0.894, ty = -0.447, nx = -0.447, ny = -0.894;
    const d = k < 0 ? 0 : k < 3 ? [26, 46, 58][k] : 58, p = k < 3 ? 0 : (k - 3 < 4 ? k - 3 : 4 + (k - 3 - 4) * 0.5);
    const sl = 220 * easeIn(clamp01(p / 11)), drop = Math.max(0, sl - 130) * 0.5, land = clamp01((p - 11) / 3);
    const pull = k < 3 ? d : 58 * (1 - clamp01(p / 4));
    const top = { x: (tx * pull + nx * 30 - tx * sl) * vs, y: (ty * pull + ny * 30 - ty * sl + drop) * vs - Math.sin(Math.PI * land) * 30 };
    const topRot = k < 3 ? d * 0.12 : -sl * 0.075;
    const topClip = `-300,-400 300,-400 300,${L1.y} ${L0.x - 40},${L0.y + 20}`, botClip = `${L0.x - 40},${L0.y + 20} 300,${L1.y} 300,400 -300,400`;
    const cutC = { x: vx, y: vy + 20 };
    const lab = { label: o.label, color: o.color, color2: o.color2, icon: o.icon };
    let s = "";
    if (k < 0) s += fx.streaks(f, { dir: 1, n: 46, opacity: 0.85, seed: 7, y0: 500, y1: 1500 });
    if (k >= 0 && k < 2) s += fx.focus(f, { cx: cutC.x, cy: cutC.y, n: 110, inner: 260, color: C.ink, seed: 9 });
    if (k >= 2 && k < 30) s += fx.focus(f, { cx: cutC.x, cy: cutC.y, n: 70, inner: 460, opacity: 1 - (k - 2) / 28, seed: 11 });
    s += fx.rings(k - 1, { cx: cutC.x, cy: cutC.y + 120 });
    if (k < 0) s += targetSVG(vx, vy, vs, { ...lab, scared: clamp01((t - 1) / 4), id: 1 });
    else { s += targetSVG(vx, vy, vs, { ...lab, scared: 1, dead: k > 6 ? 1 : 0, clip: botClip, rot: d * 0.025, id: 2 }); s += targetSVG(vx + top.x, vy + top.y, vs, { ...lab, scared: 1, dead: k > 6 ? 1 : 0, clip: topClip, rot: topRot, id: 3 }); }
    if (t >= 7 && t <= hit - 2) s += fx.slash({ cx: cutC.x - 40, cy: cutC.y + 40, r: 470, a0: 150, a1: lerp(170, 345, ramp(t, 7, hit - 2)), width: 150, rot: -8 });
    if (k >= -2 && k < 9) { const A = { x: vx + L0.x * vs * 2.4, y: vy + L0.y * vs * 2.4 }, B = { x: vx + L1.x * vs * 2.4, y: vy + L1.y * vs * 2.4 }; s += `<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="${C.heroLight}" stroke-width="${k < 0 ? 10 : 70 * (1 - k / 9) + 6}" opacity="0.6" filter="url(#t2soft)"/><line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="#fff" stroke-width="${k < 0 ? 5 : 40 * (1 - k / 9) + 3}" stroke-linecap="round"/>`; }
    s += fx.bloom(k - 3, { cx: cutC.x, cy: cutC.y, r: 520 });
    s += fx.drift(k, { cx: cutC.x, cy: cutC.y, n: 60, seed: 31, power: 1.1, size: 1.3, colors: [C.paper, C.hero, C.ink, C.cold, C.lime] });
    s += fx.sparks(k, { cx: cutC.x, cy: cutC.y, n: 40 });
    s += fx.motes(k - 4, { cx: cutC.x, cy: cutC.y, rad: 600, n: 36 });
    if (k < 0) [0.55, 0.32, 0.16].forEach((op, i) => (s += agentSVG(heroX - (i + 1) * 150, heroY + (i + 1) * 14, 1.25, pose, f, { opacity: op, tint: i === 0 ? "t2tintHero" : "t2tintHero2", id: 90 + i })));
    s += agentSVG(heroX, heroY, 1.25, pose, f, { id: 99 });
    if (k >= -2 && k < 4) { const hp = handPos(pose), a = ((armF + 90) * Math.PI) / 180, pt = toWorld({ x: hp.x + Math.cos(a) * 540, y: hp.y + Math.sin(a) * 540 }, heroX, heroY, 1.25, pose.lean); s += `<g transform="translate(${pt.x.toFixed(0)} ${pt.y.toFixed(0)}) rotate(${f * 30}) scale(${1.6 - Math.abs(k) * 0.25})"><polygon points="0,-110 16,-16 110,0 16,16 0,110 -16,16 -110,0 -16,-16" fill="#fff" stroke="${C.hero}" stroke-width="6"/></g>`; }
    s += fx.stamp(k - 4, { text: o.stamp || "SLICED", y: o.stampY ?? 430, size: 200 });
    return s;
  }, flash: ["url(#t2duoHero)", "url(#t2duoCold)", "grayscale(1) invert(1) contrast(4)"] };
  // KO: one uppercut, the target floats up in slow motion and snaps off the top of the frame
  KILLS.ko = { hit: 12, len: 84, draw(f, o) {
    const hit = 12, t = f >= hit - 2 && f < hit ? hit - 2 : f, k = f - hit;
    const vx = 640, vs = 1.1, vy0 = FLOOR - (VH / 2) * vs, heroX = lerp(o.hx0 ?? 120, 330, easeOut(clamp01(t / 8)));
    const wind = easeIn(ramp(t, 3, hit - 2));
    const pose = k < 0 ? { armF: lerp(30, 60, wind), armB: 40, lean: -8 * wind, squash: 1 - 0.12 * wind, fist: true, face: "grit", legF: -20, legB: 30 }
      : k < 18 ? { armF: -172, armFLen: 1.25, bigFist: 1.6, lean: 14, squash: 1.08, fist: true, face: "shout", legF: -30, legB: 40, tails: 1.3 }
      : { armF: lerp(-172, 20, easeInOut(ramp(k, 18, 30))), armFLen: 1, bigFist: 1, lean: 0, fist: true, face: "smirk", glint: ramp(k, 34, 44) };
    const jump = k >= 0 && k < 18 ? Math.sin(Math.PI * clamp01(k / 18)) * 90 : 0;
    const fly = k < 0 ? 0 : k < 3 ? [60, 150, 230][k] : 230 + (k - 3) * 7 + Math.max(0, k - 40) * Math.max(0, k - 40) * 1.6;
    const vy = vy0 - fly, rot = k < 0 ? 0 : -8 - k * 1.6, cx = vx - 30, cy = vy0 + 60;
    const lab = { label: o.label, color: o.color, color2: o.color2, icon: o.icon };
    let s = "";
    if (k < 0) s += fx.focus(f, { cx: vx, cy: vy0, n: 50, inner: 560, opacity: 0.5, seed: 3 });
    if (k >= 0 && k < 2) s += fx.focus(f, { cx, cy, n: 110, inner: 240, color: C.ink, seed: 4 });
    if (k >= 2 && k < 28) s += fx.streaks(f, { dir: 1, n: 30, angle: -90, opacity: 1 - (k - 2) / 26, seed: 5 });
    s += fx.rings(k, { cx, cy, colors: [C.gold, C.hero, C.paper], squash: 0.9 });
    s += targetSVG(vx, vy, vs, { ...lab, scared: k < 0 ? clamp01(t / 6) : 1, dead: k > 3 ? 1 : 0, rot, crack: k >= 0 ? 1 : 0, sq: k >= 0 && k < 3 ? 0.8 : 1, id: 1 });
    s += fx.star({ cx, cy, r: k >= 0 && k < 6 ? 260 * (1 - k / 8) : 0, color: C.gold, rot: f * 7 });
    s += fx.sparks(k, { cx, cy, n: 40, color: C.gold });
    s += fx.shards(k, { cx, cy, n: 26, dir: -Math.PI / 2, spread: 1.1, power: 1.3 });
    s += fx.drift(k, { cx, cy, n: 40, seed: 12, grav: -0.05 });
    s += agentSVG(heroX, FLOOR + 40 - jump, 1.3, pose, f, { id: 98 });
    s += fx.stamp(k - 5, { text: o.stamp || "K.O.", y: o.stampY ?? 430, size: 230, color: C.gold });
    return s;
  }, flash: "ink" };
  // DROPKICK: flying kick, the target smashes into a wall that cracks
  KILLS.dropkick = { hit: 12, len: 84, draw(f, o) {
    const hit = 12, t = f >= hit - 2 && f < hit ? hit - 2 : f, k = f - hit;
    const vs = 1.05, vy = FLOOR - (VH / 2) * vs, wallX = 1000;
    const fly = easeIn(clamp01(t / (hit - 2)));
    const heroX = k < 0 ? lerp(o.hx0 ?? -260, 330, fly) : lerp(330, 300, easeOut(clamp01(k / 12)));
    const heroY = k < 0 ? FLOOR - 120 - Math.sin(Math.PI * fly) * 160 : FLOOR + 40 - Math.max(0, 120 - k * 14);
    const pose = k < 0 ? { lean: -38, legF: -100, legFLen: 1.25, legB: -40, armF: 40, armB: 100, face: "shout", tails: 1.5, fist: true }
      : k < 12 ? { lean: -30, legF: -100, legFLen: 1.25, legB: -30, armF: 40, armB: 100, face: "grit", tails: 1.2, fist: true }
      : { lean: lerp(-20, 0, ramp(k, 12, 20)), legF: lerp(-60, -8, ramp(k, 12, 20)), legFLen: 1, legB: 10, armF: -60, armB: 20, face: "smirk", fist: true, squash: k < 16 ? 0.9 : 1 };
    const vx = k < 0 ? 600 : Math.min(wallX - (VW / 2) * vs * 0.6, 600 + [180, 260, 300][Math.min(2, k)]);
    const sq = k >= 2 && k < 8 ? 0.7 : 1;
    const lab = { label: o.label, color: o.color, color2: o.color2, icon: o.icon };
    let s = `<rect x="${wallX}" y="400" width="200" height="1100" fill="#6b4a3a" stroke="${C.ink}" stroke-width="10"/>`;
    for (let r = 0; r < 14; r++) for (let c = 0; c < 2; c++) s += `<rect x="${wallX + 10 + c * 90 - (r % 2) * 45}" y="${410 + r * 78}" width="84" height="70" rx="6" fill="${r % 3 ? "#8a5a44" : "#7a4e3c"}" stroke="${C.ink}" stroke-width="5"/>`;
    if (k >= 0) s += fx.crack(k, { cx: wallX + 10, cy: vy, len: 420, seed: 5 }).replace(/M /g, "M ");
    if (k < 0) s += fx.streaks(f, { dir: 1, n: 40, opacity: 0.8, seed: 2, y0: 800, y1: 1500 });
    if (k >= 0 && k < 2) s += fx.focus(f, { cx: vx + 120, cy: vy, n: 110, inner: 240, color: C.ink, seed: 6 });
    if (k >= 2 && k < 26) s += fx.focus(f, { cx: vx + 120, cy: vy, n: 60, inner: 480, opacity: 1 - (k - 2) / 24, seed: 8 });
    s += fx.rings(k, { cx: wallX - 40, cy: vy, squash: 1.3, colors: [C.paper, C.hero] });
    s += targetSVG(vx, vy, vs, { ...lab, scared: k < 0 ? clamp01(t / 5) : 1, dead: k > 4 ? 1 : 0, crack: k >= 0 ? 1 : 0, sq, rot: k >= 0 ? 6 : 0, id: 1 });
    s += fx.shards(k, { cx: wallX - 20, cy: vy, n: 36, dir: Math.PI, spread: 1.2, colors: ["#8a5a44", C.paper, "#6b4a3a"], seed: 14 });
    s += fx.dust(k - 2, { cx: wallX - 100, cy: FLOOR, w: 420 });
    s += fx.sparks(k, { cx: vx + 140, cy: vy, n: 30 });
    if (k < 0) [0.5, 0.28].forEach((op, i) => (s += agentSVG(heroX - (i + 1) * 130, heroY + (i + 1) * 10, 1.25, pose, f, { opacity: op, tint: "t2tintHero", id: 80 + i })));
    s += agentSVG(heroX, heroY, 1.25, pose, f, { id: 97 });
    s += fx.stamp(k - 4, { text: o.stamp || "DELETED", y: o.stampY ?? 430, size: 190, rot: -5 });
    return s;
  }, flash: "manga" };
  // STOMP: a sky-high leap, the agent lands on the target and squashes it flat, the floor cracks
  KILLS.stomp = { hit: 18, len: 84, draw(f, o) {
    const hit = 18, t = f >= hit - 2 && f < hit ? hit - 2 : f, k = f - hit;
    const vx = 540, vs = 1.15;
    const fall = easeIn(clamp01(t / (hit - 2)));
    const heroY = k < 0 ? lerp(-300, FLOOR - VH * vs + 40, fall) : FLOOR + 40 - (k < 3 ? [110, 60, 20][k] : 0);
    const sqT = k < 0 ? 1 : k < 3 ? [0.4, 0.2, 0.14][k] : 0.14 + Math.sin(k * 0.9) * 0.03 * Math.exp(-k * 0.2);
    const vy = FLOOR - (VH / 2) * vs * sqT;
    const pose = k < 0 ? { legF: -30, legB: 30, armF: -150, armB: -170, face: "shout", fist: true, tails: 1.5, squash: 1.1 } : { legF: -20, legB: 30, armF: k < 10 ? 60 : -40, armB: 50, face: k < 8 ? "grit" : "smirk", fist: true, squash: k < 4 ? 0.82 : 1, glint: ramp(k, 30, 40) };
    const lab = { label: o.label, color: o.color, color2: o.color2, icon: o.icon };
    let s = "";
    if (k < 0) s += fx.streaks(f, { dir: 1, n: 36, angle: 90, opacity: 0.8, seed: 21 });
    if (k >= 0 && k < 2) s += fx.focus(f, { cx: vx, cy: FLOOR - 40, n: 110, inner: 260, color: C.ink, seed: 10 });
    if (k >= 2 && k < 24) s += fx.focus(f, { cx: vx, cy: FLOOR - 40, n: 60, inner: 520, opacity: 1 - (k - 2) / 22, seed: 12 });
    s += fx.crack(k, { cx: vx, cy: FLOOR + 30, len: 640, seed: 3 });
    s += fx.rings(k, { cx: vx, cy: FLOOR, squash: 0.25, size: 1.2 });
    s += targetSVG(vx, vy, vs, { ...lab, scared: k < 0 ? clamp01(t / 8) : 1, dead: k >= 0 ? 1 : 0, sq: sqT, id: 1 });
    s += fx.dust(k, { cx: vx, cy: FLOOR + 10, w: 620, n: 20 });
    s += fx.shards(k, { cx: vx, cy: FLOOR, n: 30, dir: -Math.PI / 2, spread: 1.3, seed: 18 });
    s += agentSVG(vx, heroY, 1.25, pose, f, { id: 96 });
    s += fx.stamp(k - 4, { text: o.stamp || "FLATTENED", y: o.stampY ?? 430, size: 160, rot: -4 });
    return s;
  }, flash: "red" };
  // BEAM: charge an energy ball, fire a beam across the frame, the target breaks into pixels
  KILLS.beam = { hit: 22, len: 90, draw(f, o) {
    const hit = 22, t = f >= hit - 2 && f < hit ? hit - 2 : f, k = f - hit;
    const vx = 760, vs = 1.0, vy = FLOOR - (VH / 2) * vs, heroX = 240;
    const ch = clamp01(t / (hit - 2));
    const pose = k < 0 ? { armF: -70, armB: -60, armFLen: 0.8, armBLen: 0.8, lean: -6 - 6 * ch, face: "grit", fist: false, squash: 1 - 0.08 * ch, legF: -30, legB: 30, tails: 0.6 + ch } : { armF: -92, armB: -88, armFLen: 1.1, armBLen: 1.1, lean: 10, face: k < 30 ? "shout" : "smirk", fist: false, legF: -40, legB: 40, tails: 1.4 };
    const ball = toWorld({ x: 200, y: -260 }, heroX, FLOOR + 40, 1.2, pose.lean);
    const lab = { label: o.label, color: o.color, color2: o.color2, icon: o.icon };
    const beamOn = k >= -2 && k < 30, bw = k < 0 ? 40 : 150 * (1 - ramp(k, 18, 30)) + Math.sin(f * 2.1) * 10;
    let s = "";
    if (k < 0) s += fx.focus(f, { cx: ball.x, cy: ball.y, n: 60, inner: 200 + 300 * (1 - ch), opacity: 0.6 * ch, seed: 2 });
    if (k < 0) s += fx.aura(f, { cx: heroX + 20, cy: FLOOR - 260, power: ch, color: C.heroLight });
    if (k >= 0 && k < 2) s += fx.focus(f, { cx: vx, cy: vy, n: 110, inner: 240, color: C.ink, seed: 3 });
    if (k < 6 || k >= 30) { const dz = k >= 0 ? clamp01(k / 30) : 0; s += k < 6 ? targetSVG(vx, vy, vs, { ...lab, scared: clamp01(t / 10), crack: k >= 0 ? 1 : 0, id: 1 }) : ""; void dz; }
    if (k >= 6) { const r = rng(77); for (let i = 0; i < 90; i++) { const gx = vx - VW / 2 + (i % 10) * (VW / 10), gy = vy - VH / 2 + Math.floor(i / 10) * (VH / 9), sp = (k - 6) * (6 + r() * 14), up = (k - 6) * (2 + r() * 6); const op = 1 - ramp(k, 20 + r() * 20, 60); if (op > 0) s += `<rect x="${(gx + sp).toFixed(0)}" y="${(gy - up).toFixed(0)}" width="${(VW / 10 - 4).toFixed(0)}" height="${(VH / 9 - 4).toFixed(0)}" fill="${i % 3 ? o.color || C.cold : C.paper}" stroke="${C.ink}" stroke-width="4" opacity="${op.toFixed(2)}"/>`; } }
    if (beamOn) s += `<g><rect x="${ball.x}" y="${ball.y - bw * 0.9}" width="${W + 200}" height="${bw * 1.8}" fill="${C.heroLight}" opacity="0.6" filter="url(#t2glow)"/><rect x="${ball.x}" y="${ball.y - bw / 2}" width="${W + 200}" height="${bw}" rx="${bw / 2}" fill="#fff" stroke="${C.hero}" stroke-width="10"/></g>`;
    if (k < 30) { const br = k < 0 ? 20 + 70 * ch + Math.sin(f * 1.7) * 6 : 110 * (1 - ramp(k, 18, 30)); s += `<circle cx="${ball.x}" cy="${ball.y}" r="${(br * 1.7).toFixed(0)}" fill="${C.heroLight}" opacity="0.6" filter="url(#t2glow)"/><circle cx="${ball.x}" cy="${ball.y}" r="${br.toFixed(0)}" fill="#fff" stroke="${C.hero}" stroke-width="8"/>`; }
    if (k < 0 && f % 4 < 2) s += fx.bolt(f, { x1: ball.x - 60, y1: ball.y - 80, x2: ball.x + 60, y2: ball.y + 70, seed: 3 });
    s += fx.rings(k, { cx: vx, cy: vy, squash: 1 });
    s += fx.sparks(k, { cx: vx - 100, cy: vy, n: 40 });
    s += agentSVG(heroX, FLOOR + 40, 1.2, pose, f, { id: 95 });
    s += fx.stamp(k - 6, { text: o.stamp || "ERASED", y: o.stampY ?? 430, size: 210, rot: -6 });
    return s;
  }, flash: "hero" };

  // the stand-off before a kill: the target sweats in the middle, the agent waits at the side (from `from` to the kill start)
  const SETUP_X = { katana: 190, ko: 150, dropkick: 170, beam: 240, stomp: null };
  function setupSVG(f, name, o, k0) {
    const vs = name === "beam" ? 1.0 : 1.1, vx = name === "beam" ? 760 : name === "stomp" ? 540 : 600, vy = FLOOR - (VH / 2) * vs, tt = f / FPS, left = -k0;
    const lab = { label: o.label, color: o.color, color2: o.color2, icon: o.icon };
    let g = fx.focus(f, { cx: vx, cy: vy, n: 46, inner: 620, opacity: 0.22, seed: 21 });
    g += targetSVG(vx, vy - Math.abs(Math.sin(tt * 5)) * 8, vs, { ...lab, scared: clamp01(0.2 + tt * 0.25 + (left < 12 ? 1 : 0)), rot: Math.sin(tt * 9) * (left < 20 ? 2.5 : 0.8), id: 7 });
    const hx = SETUP_X[name];
    if (hx != null) { const pose = name === "beam" ? { face: "cold", armF: -60, armB: -40, armFLen: 0.6, armBLen: 0.6, fist: true } : name === "katana" ? { face: "cold", weapon: "katana", armF: -20, armB: 20, weaponAngle: -125, glint: ramp(f, 10, 22) } : { face: "smirk", fist: true, armF: 30, glint: ramp(f, 10, 22) }; g += agentSVG(hx, FLOOR + 40, 1.2, { ...pose, squash: 1 + 0.012 * Math.sin(tt * 3.1) }, f, { id: 60 }); }
    else g += `<g transform="translate(${vx} ${vy - 330})"><circle r="70" fill="#fff" stroke="${C.ink}" stroke-width="8"/><text y="26" text-anchor="middle" font-family="Archivo Black" font-size="80" fill="${C.ink}">?</text></g>`;
    return g;
  }
  // play a kill: the hit lands on `at`; the whole finisher runs about 3 s. `from` (e.g. the scene start) adds a stand-off before it.
  function kill(cam, name, o = {}) {
    const K0 = KILLS[name]; if (!K0) throw new Error(`kill: no kill "${name}" (have ${Object.keys(KILLS).join(", ")})`);
    const at = o.at, s = at - K0.hit / FPS, e = o.end ?? s + (o.len ?? K0.len) / FPS;
    const from = o.from != null ? Math.min(o.from, s) : s;
    const oo = { ...o, hx0: o.hx0 ?? (from < s ? SETUP_X[name] ?? undefined : undefined) };
    hitcam(cam, at, { flash: o.flash || K0.flash, amp: o.amp ?? 46 });
    layer(cam, from, e, (f) => { const k0 = f - Math.round((s - from) * FPS); return k0 < 0 ? setupSVG(f, name, o, k0) : K0.draw(k0, oo); }, { z: o.z ?? 20 });
    return { start: s, end: e, hit: at };
  }

  // ---------- power-up opener: charge, crackle, then burst on `at` ----------
  function powerup(cam, s, o = {}) {
    const at = o.at ?? s + 1.2, e = o.end ?? at + 1.6, x = o.x ?? 540, y = o.y ?? 1330, sc = o.s ?? 1.35;
    hitcam(cam, at, { flash: o.flash || "hero", amp: 48 });
    layer(cam, s, e, (f, time) => {
      const k = Math.round((time - at) * FPS), ch = clamp01((time - s) / Math.max(0.1, at - s));
      const pose = k < 0 ? { armF: 70, armB: 60, fist: true, face: "grit", squash: 0.9 - 0.04 * Math.sin(f * 1.3) * ch, lean: -4, legF: -36, legB: 36, tails: 0.5 + ch } : k < 20 ? { armF: -165, armB: -195, fist: true, face: "shout", squash: 1.06, legF: -30, legB: 30, tails: 1.5, bigFist: 1.3 } : { armF: lerp(-165, -60, ramp(k, 20, 30)), armB: lerp(-195, 40, ramp(k, 20, 30)), fist: true, face: "smirk", legF: -14, legB: 14, tails: 0.8, glint: ramp(k, 30, 40) };
      const shk = k < 0 ? (f % 2 ? 1 : -1) * 6 * ch : 0;
      let out = "";
      if (k < 0) out += fx.focus(f, { cx: x, cy: y - 300 * sc, n: 70, inner: 700 - 300 * ch, opacity: 0.4 + 0.5 * ch, seed: 4 });
      out += fx.aura(f, { cx: x, cy: y - 250 * sc, w: 360 * sc * (k < 0 ? 0.8 + 0.3 * ch : 1.4), h: 620 * sc * (k < 0 ? 0.9 + 0.2 * ch : 1.3), power: k < 0 ? ch : 1.5, color: o.color || C.heroLight });
      // rocks lifting off the floor while charging
      const r = rng(9); for (let i = 0; i < 14; i++) { const rx = x + (r() * 2 - 1) * 460, lift = ((f * (2 + r() * 3) + r() * 200) % 420) * ch, rs = 12 + r() * 26; out += `<rect x="${(rx - rs / 2).toFixed(0)}" y="${(y - lift).toFixed(0)}" width="${rs.toFixed(0)}" height="${(rs * 0.7).toFixed(0)}" fill="${C.steel}" stroke="${C.ink}" stroke-width="4" transform="rotate(${(f * 3 + i * 40) % 360} ${rx.toFixed(0)} ${(y - lift).toFixed(0)})" opacity="${(1 - lift / 440).toFixed(2)}"/>`; }
      if (k < 0 && f % 3 !== 2) { const a = rng(f * 3 + 1); out += fx.bolt(f, { x1: x + (a() * 2 - 1) * 200, y1: y - 600 * sc * a(), x2: x + (a() * 2 - 1) * 200, y2: y - 100 - 300 * a(), seed: f }); }
      out += fx.rings(k, { cx: x, cy: y - 260 * sc, squash: 0.9, size: 1.2 });
      out += fx.shards(k, { cx: x, cy: y - 200, n: 40, power: 1.3, seed: 6 });
      out += agentSVG(x + shk, y, sc, pose, f, { id: 77 });
      return out;
    }, { z: o.z ?? 20 });
  }

  // ---------- paper look ----------
  // a turning sunburst behind a hero beat (paper or ink)
  function sunburst(cam, s, e, o = {}) {
    const { x = 540, y = 820, n = 18, colors = [C.gold, "#f6c85a"], r = 1500, speed = 6 } = o;
    return layer(cam, s, e, (f, time) => { let g = ""; const rot = time * speed; for (let i = 0; i < n; i++) { const a0 = ((i / n) * 360 + rot) * Math.PI / 180, a1 = (((i + 0.5) / n) * 360 + rot) * Math.PI / 180; g += `<path d="M ${x} ${y} L ${(x + Math.cos(a0) * r).toFixed(0)} ${(y + Math.sin(a0) * r).toFixed(0)} L ${(x + Math.cos(a1) * r).toFixed(0)} ${(y + Math.sin(a1) * r).toFixed(0)} Z" fill="${colors[i % colors.length]}"/>`; } return `<g opacity="${o.opacity ?? 0.5}">${g}</g>`; }, { z: o.z ?? 0, before: true });
  }
  // a comic burst (jagged star + lines) that pops on t
  function burst(cam, t, o = {}) {
    const { x = 540, y = 800, r = 200, color = C.gold, text = "" } = o;
    return layer(cam, t, t + (o.dur ?? 0.9), (f) => {
      const p = spring(f), op = 1 - ramp(f, 18, 27);
      let s = "";
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, r0 = r * (1.05 + 0.5 * easeOut(f / 8)), r1 = r0 + 60 * (1 - ramp(f, 4, 14)); s += `<line x1="${(x + Math.cos(a) * r0).toFixed(0)}" y1="${(y + Math.sin(a) * r0).toFixed(0)}" x2="${(x + Math.cos(a) * r1).toFixed(0)}" y2="${(y + Math.sin(a) * r1).toFixed(0)}" stroke="${C.ink}" stroke-width="10" stroke-linecap="round"/>`; }
      s += fx.star({ cx: x, cy: y, r, color, scale: p, rot: -6 });
      if (text) s += `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="Archivo Black, Arial Black, sans-serif" font-size="${(r * 0.42).toFixed(0)}" fill="#fff" stroke="${C.ink}" stroke-width="12" paint-order="stroke" transform="translate(${x} ${y}) scale(${p.toFixed(3)}) rotate(-6) translate(${-x} ${-y})">${esc(text)}</text>`;
      return `<g opacity="${op.toFixed(2)}">${s}</g>`;
    }, { z: o.z ?? 30 });
  }
  // two-tone confetti chips that flip and fall with air drag (payoffs only)
  function confetti(cam, t, o = {}) {
    const { x = 540, y = 700, n = 70, colors = [C.hero, C.gold, C.cold, "#9fd68a", C.paper], seed = 4 } = o;
    return layer(cam, t, t + (o.dur ?? 3), (f) => {
      const r = rng(seed); let s = ""; const tt = f / FPS;
      for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (r() * 2 - 1) * 1.3, v = 900 + r() * 900, drag = 2.2, vx = Math.cos(a) * v, vy = Math.sin(a) * v, e = (1 - Math.exp(-drag * tt)) / drag; const px = x + vx * e + Math.sin(tt * 3 + i) * 30, py = y + vy * e + 260 * tt * tt * 0.9 + 120 * tt; const flip = Math.cos(tt * (6 + r() * 6) + i); s += `<rect x="-14" y="-8" width="28" height="16" rx="3" fill="${flip > 0 ? colors[i % colors.length] : colors[(i + 2) % colors.length]}" transform="translate(${px.toFixed(0)} ${py.toFixed(0)}) rotate(${((tt * 400 + i * 37) % 360).toFixed(0)}) scale(1 ${Math.abs(flip).toFixed(2)})"/>`; }
      return s;
    }, { z: o.z ?? 35 });
  }
  // twinkling four-point paper stars around a point
  function sparkles(cam, s, e, o = {}) {
    const { x = 540, y = 800, rad = 320, n = 8, color = C.gold, seed = 2 } = o;
    return layer(cam, s, e, (f) => { const r = rng(seed); let g = ""; for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = rad * (0.5 + r() * 0.6), ph = r() * 6, sc = Math.max(0, Math.sin(f * 0.18 + ph)) * (0.6 + r() * 0.6); g += `<path d="M 0 -30 Q 5 -5 30 0 Q 5 5 0 30 Q -5 5 -30 0 Q -5 -5 0 -30 Z" fill="${color}" stroke="${C.ink}" stroke-width="5" transform="translate(${(x + Math.cos(a) * d).toFixed(0)} ${(y + Math.sin(a) * d).toFixed(0)}) scale(${sc.toFixed(2)})"/>`; } return g; }, { z: o.z ?? 30 });
  }
  // a paper cloud puff (landings, exits)
  function puff(cam, t, o = {}) {
    const { x = 540, y = 1200, size = 1, color = "#fbf6ec" } = o;
    return layer(cam, t, t + 0.7, (f) => { const p = easeOut(f / 12), op = 1 - ramp(f, 8, 20); let g = ""; for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI, d = 90 * p * size; g += `<circle cx="${(x + Math.cos(a) * d * 1.6).toFixed(0)}" cy="${(y + Math.sin(a) * d * 0.5).toFixed(0)}" r="${((30 + (i % 3) * 10) * (0.5 + p) * size).toFixed(0)}" fill="${color}" stroke="${C.brown}" stroke-width="5"/>`; } return `<g opacity="${op.toFixed(2)}">${g}</g>`; }, { z: o.z ?? 25 });
  }
  // the critter: a square paper cut-out buddy with square eyes, blinks, hops, points and cheers
  function critterSVG(x, y, s, p, time, id) {
    const sq = p.squash, look = p.look * 14, bl = (() => { const ph = (time + id * 0.37) % 3.1; return ph < 0.09 || (id % 2 && ph > 0.2 && ph < 0.27) ? 0.1 : 1; })();
    const col = p.color, dark = p.dark;
    const mouth = { smile: `<path d="M -26 ${-118} Q 0 ${-96} 26 ${-118}" stroke="${C.brown}" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="-56" cy="-118" r="10" fill="#f0a283" opacity="0.8"/><circle cx="56" cy="-118" r="10" fill="#f0a283" opacity="0.8"/>`, grin: `<path d="M -32 -124 Q 0 -80 32 -124 Z" fill="#fff" stroke="${C.brown}" stroke-width="8" stroke-linejoin="round"/>`, o: `<ellipse cx="0" cy="-112" rx="14" ry="18" fill="${C.brown}"/>`, dash: `<path d="M -18 -114 L 18 -114" stroke="${C.brown}" stroke-width="9" stroke-linecap="round"/>`, frown: `<path d="M -24 -104 Q 0 -124 24 -104" stroke="${C.brown}" stroke-width="9" fill="none" stroke-linecap="round"/>` }[p.mouth] || "";
    const arm = (side, ang) => `<g transform="translate(${side * 88} -110) rotate(${(side * ang).toFixed(1)})"><rect x="-12" y="-6" width="24" height="70" rx="12" fill="${col}" stroke="${C.brown}" stroke-width="7"/></g>`;
    const prop = { cap: `<g transform="translate(${look} -232) rotate(-6)"><path d="M -70 0 Q -70 -56 0 -56 Q 70 -56 70 0 Z" fill="${C.cold}" stroke="${C.brown}" stroke-width="7"/><rect x="0" y="-8" width="100" height="16" rx="8" fill="${C.cold}" stroke="${C.brown}" stroke-width="7"/></g>`, bow: `<g transform="translate(60 -226)"><path d="M 0 0 L -34 -22 L -34 22 Z M 0 0 L 34 -22 L 34 22 Z" fill="${C.red}" stroke="${C.brown}" stroke-width="6" stroke-linejoin="round"/><circle r="9" fill="${C.red}" stroke="${C.brown}" stroke-width="5"/></g>`, party: `<g transform="translate(${10 + look} -226) rotate(8)"><path d="M -36 0 L 0 -90 L 36 0 Z" fill="${C.gold}" stroke="${C.brown}" stroke-width="7" stroke-linejoin="round"/><circle cy="-92" r="12" fill="${C.hero}" stroke="${C.brown}" stroke-width="5"/></g>`, glasses: `<g transform="translate(${look} -160)"><rect x="-62" y="-20" width="48" height="36" rx="8" fill="none" stroke="${C.brown}" stroke-width="7"/><rect x="14" y="-20" width="48" height="36" rx="8" fill="none" stroke="${C.brown}" stroke-width="7"/><path d="M -14 -6 L 14 -6" stroke="${C.brown}" stroke-width="7"/></g>`, headphones: `<g transform="translate(0 -150)"><path d="M -94 0 Q -94 -100 0 -100 Q 94 -100 94 0" stroke="${C.brown}" stroke-width="12" fill="none"/><rect x="-110" y="-20" width="32" height="54" rx="10" fill="${C.hero}" stroke="${C.brown}" stroke-width="6"/><rect x="78" y="-20" width="32" height="54" rx="10" fill="${C.hero}" stroke="${C.brown}" stroke-width="6"/></g>` }[p.prop] || "";
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(s * (p.flip ? -1 : 1) / Math.sqrt(sq)).toFixed(3)} ${(s * sq).toFixed(3)})" class="t2-cutg">
      <rect x="-48" y="-30" width="30" height="32" rx="8" fill="${dark}" stroke="${C.brown}" stroke-width="7"/><rect x="18" y="-30" width="30" height="32" rx="8" fill="${dark}" stroke="${C.brown}" stroke-width="7"/>
      ${arm(-1, p.armB)}
      <rect x="-90" y="-216" width="180" height="190" rx="30" fill="${col}" stroke="${C.brown}" stroke-width="9"/><rect x="-90" y="-216" width="180" height="190" rx="30" fill="url(#t2ht)" opacity="0.06"/>
      <path d="M -70 -200 L 40 -200" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity="0.45"/>
      <g transform="translate(${look} ${-p.up * 12})"><rect x="-50" y="-176" width="30" height="${(40 * bl).toFixed(1)}" rx="5" fill="${C.brown}" transform="translate(0 ${(20 * (1 - bl)).toFixed(1)})"/><rect x="20" y="-176" width="30" height="${(40 * bl).toFixed(1)}" rx="5" fill="${C.brown}" transform="translate(0 ${(20 * (1 - bl)).toFixed(1)})"/><rect x="-44" y="-172" width="9" height="9" fill="#fff" opacity="${bl > 0.5 ? 1 : 0}"/><rect x="26" y="-172" width="9" height="9" fill="#fff" opacity="${bl > 0.5 ? 1 : 0}"/>${mouth}</g>
      ${arm(1, p.armF)}${prop}
      ${p.sign ? `<g transform="translate(0 -330)"><rect x="-6" y="0" width="12" height="110" fill="#b08a5a" stroke="${C.brown}" stroke-width="5"/><rect x="-150" y="-80" width="300" height="90" rx="10" fill="${C.card}" stroke="${C.brown}" stroke-width="7"/><text x="0" y="-35" text-anchor="middle" dominant-baseline="central" font-family="Fredoka, sans-serif" font-weight="700" font-size="46" fill="${C.brown}">${esc(p.sign)}</text></g>` : ""}
    </g>`;
  }
  const CPRESET = {
    hop: [[0, { squash: 0.82 }, 0.08], [0.08, { jump: 140, squash: 1.12 }, 0.17, "out"], [0.25, { jump: 0, squash: 1.02 }, 0.17, "in"], [0.42, { squash: 0.8 }, 0.05], [0.47, { squash: 1 }, 0.16, "back"]],
    cheer: [[0, { armF: -150, armB: -150, mouth: "grin" }, 0.14, "back"], [0, { jump: 60 }, 0.14, "out"], [0.16, { jump: 0 }, 0.14, "in"]],
    point: [[0, { armF: -100, mouth: "smile" }, 0.14, "back"]],
    shake: [[0, { look: -1 }, 0.08], [0.1, { look: 1 }, 0.1], [0.22, { look: -1 }, 0.1], [0.34, { look: 0, mouth: "frown" }, 0.1]],
    rest: [[0, { armF: 14, armB: 14, mouth: "smile", look: 0, up: 0 }, 0.2]],
    hold: [[0, { armF: -170, armB: -170, mouth: "grin" }, 0.2, "back"]],
  };
  function critter(cam, s, e, o = {}) {
    const base = { x: o.x ?? 540, y: o.y ?? 1295, s: o.s ?? 1, flip: !!o.flip, color: o.color || C.hero, dark: o.dark || C.heroDark, prop: o.prop || "", mouth: o.mouth || "smile", look: 0, up: 0, armF: 14, armB: 14, squash: 1, jump: 0, sign: o.sign || "" };
    const tr = track(base), id = layers.length + 1;
    const el = layer(cam, s, e, (f, time) => {
      const p = tr.at(time), br = Math.sin(time * 3.4 + id) * 0.015, bob = Math.sin(time * 2.2 + id) * 3, sway = Math.sin(time * 2.6 + id) * 6;
      const shadow = `<ellipse cx="${p.x}" cy="${p.y + 6}" rx="${(100 * p.s * (1 - Math.min(0.5, p.jump / 400))).toFixed(0)}" ry="${(16 * p.s).toFixed(0)}" fill="#000" opacity="0.18"/>`;
      return shadow + critterSVG(p.x, p.y - p.jump * p.s + bob * 0, p.s, { ...p, squash: p.squash * (1 + br), armF: p.armF + sway, armB: p.armB - sway }, time, id);
    }, { z: o.z, cls: "t2-cut" });
    const c = {
      el, track: tr,
      to(t, v, d, ease) { tr.to(t, v, d, ease); return c; },
      do(t, name, extra = {}) { const P = CPRESET[name]; if (!P) throw new Error(`critter: no preset "${name}" (have ${Object.keys(CPRESET).join(", ")})`); P.forEach(([dt, v, d, ease]) => tr.to(t + dt, { ...v, ...(dt === 0 ? extra : {}) }, d, ease)); if (name === "hop") puff(cam, t + 0.43, { x: tr.at(t).x, y: tr.at(t).y, size: 0.7 * tr.at(t).s }); return c; },
      hops(times) { times.forEach((t) => c.do(t, "hop")); return c; },
      move(t, x, d = 0.4, ease = "inout") { tr.to(t, { x }, d, ease); return c; },
    };
    return c;
  }

  // ---------- titles and slams (HTML, animated on the GSAP timeline) ----------
  // impact title: big outlined letters that slam in from 2x on t (and kick the camera a little)
  function title(cam, t, text, o = {}) {
    const { y = 300, size = 120, color = "#fff", accent = C.hero, kick = true, rot = -3 } = o;
    const html = String(text).replace(/\*([^*]+)\*/g, `<span style="color:${accent}">$1</span>`);
    const el = K.add(cam, `<div class="t2-title" style="top:${y}px;font-size:${size}px;color:${color};transform:rotate(${rot}deg)">${html}</div>`);
    gsap.set(el, { autoAlpha: 0 });
    tl.set(el, { autoAlpha: 1 }, t - 0.1);
    tl.fromTo(el, { scale: 2.1, rotate: rot - 6 }, { scale: 1, rotate: rot, duration: 0.1, ease: "power4.in", immediateRender: false }, t - 0.1);
    tl.to(el, { scale: 1.04, duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: 1 }, t + 0.05);
    if (kick) hitcam(cam, t, { amp: 18, frames: false, chromaMax: 8, kick: 0.04 });
    return el;
  }
  // paper headline: one serif line with a *starred* word in the accent colour and a swoosh drawn under it
  function headline(cam, t, text, o = {}) {
    const { y = 236, size = 84 } = o;
    // split into words by hand so the swoosh svg stays inside its word (K.words would split the markup)
    const parts = String(text).split(/(\*[^*]+\*)/).flatMap((p) => (/^\*/.test(p) ? [p] : p.split(/\s+/))).filter(Boolean);
    const html = parts.map((p) => (/^\*/.test(p)
      ? `<span style="display:inline-block"><em>${p.slice(1, -1)}<svg class="t2-swoosh" viewBox="0 0 300 40" preserveAspectRatio="none"><path d="M 6 28 Q 150 4 294 22" /></svg></em></span>`
      : `<span style="display:inline-block">${p}</span>`)).join(" ");
    const el = K.add(cam, `<div class="t2-head" style="top:${y}px;font-size:${size}px">${html}</div>`);
    [...el.children].forEach((sp, i) => tl.fromTo(sp, { y: 60, autoAlpha: 0, scale: 0.8 }, { y: 0, autoAlpha: 1, scale: 1, duration: 0.35, ease: "back.out(2)", immediateRender: true }, t + i * 0.08));
    const p = el.querySelector(".t2-swoosh path");
    if (p) { gsap.set(p, { strokeDasharray: 340, strokeDashoffset: 340 }); tl.to(p, { strokeDashoffset: 0, duration: 0.35, ease: "power2.out" }, t + 0.3); }
    return el;
  }
  // a card/screen that slams in with a squash and a dust puff
  function slam(el, t, o = {}) {
    gsap.set(el, { autoAlpha: 0 });
    tl.set(el, { autoAlpha: 1 }, t - 0.12);
    tl.fromTo(el, { scale: o.from ?? 1.9, y: -40 }, { scale: 1, y: 0, duration: 0.12, ease: "power4.in", immediateRender: false }, t - 0.12);
    tl.fromTo(el, { scaleY: 0.86, scaleX: 1.1 }, { scaleY: 1, scaleX: 1, duration: 0.35, ease: "elastic.out(1.2, 0.4)", immediateRender: false }, t);
    return el;
  }
  // a hand-drawn halftone panel (comic frame) to put things in
  function panel(cam, { x = 80, y = 380, w = 920, h = 820, color = C.paper, rot = 0 } = {}) {
    return K.add(cam, `<div class="t2-panel" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${color};transform:rotate(${rot}deg)"></div>`);
  }

  // continuous FX as layers
  const speed = (cam, s, e, o = {}) => layer(cam, s, e, (f) => fx.streaks(f, o), { z: o.z ?? 1, before: o.behind !== false });
  const focus = (cam, s, e, o = {}) => layer(cam, s, e, (f) => fx.focus(f, o), { z: o.z ?? 1, before: o.behind !== false });
  const aura = (cam, s, e, o = {}) => layer(cam, s, e, (f) => fx.aura(f, o), { z: o.z ?? 2, before: o.behind !== false });
  const halftone = (cam, s, e, o = {}) => { const el = K.add(cam, `<div class="t2-halftone" style="opacity:${o.opacity ?? 0.18};background-size:${o.size ?? 16}px ${o.size ?? 16}px"></div>`); return el; };
  const smear = (cam, t, o = {}) => layer(cam, t, t + (o.dur ?? 0.25), (f) => { const n = Math.max(1, Math.round((o.dur ?? 0.25) * FPS)), p = clamp01(f / (n * 0.6)); return fx.slash({ ...o, a1: lerp(o.a0 ?? 150, o.a1 ?? 340, easeOut(p)), opacity: 1 - ramp(f, n * 0.6, n) }); }, { z: o.z ?? 26 });

  // ---------- hook everything to the renderer's clock ----------
  defs();
  finish();
  window.addEventListener("hf-seek", (e) => renderAt(e.detail && typeof e.detail.time === "number" ? e.detail.time : 0));
  // fallback for previews: follow the GSAP timeline too
  if (typeof tl !== "undefined") { const clock = { t: 0 }; tl.to(clock, { t: window.D || 60, duration: window.D || 60, ease: "none", onUpdate: () => renderAt(clock.t) }, 0); }
  const qs = new URLSearchParams(location.search);
  window.__t2render = renderAt;
  setTimeout(() => { if (lastTime < 0) renderAt(qs.has("t") ? parseFloat(qs.get("t")) : 0); }, 0);

  window.T = {
    C, FPS, W, H, fx, FLASH, KILLS, PRESETS, ICONS,
    clamp01, lerp, easeOut, easeIn, easeInOut, backOut, ramp, rng, spring, shake,
    layer, every, renderAt, hitcam, impact,
    agent, agentSVG, handPos, toWorld, target, targetSVG, kill, powerup,
    sunburst, burst, confetti, sparkles, puff, critter, critterSVG,
    title, headline, slam, panel, speed, focus, aura, halftone, smear,
  };
})();
