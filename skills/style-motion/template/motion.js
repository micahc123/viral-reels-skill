// motion: the UI motion infographic kit for make-reel. Loaded after kit.js and before scenes.js, so scenes can use `M`.
// Clean grounds (grid, white, dark, beige, pastel), UI cards that tilt and float in 3D, rolling counters, charts,
// a floating video player, a typing prompt box, a cursor that clicks, and word-by-word captions at the top.
// Entrances are GSAP tweens on the one paused timeline `tl`; things that change every frame (counters, typing,
// timestamps) are drawn from the time alone on HyperFrames' `hf-seek` event, so any frame renders on its own.
(() => {
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const eo = (t) => 1 - Math.pow(1 - clamp(t), 3);
  const eio = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const EASE = { out: eo, inOut: eio, linear: (t) => clamp(t), expo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(t))) };
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const css = (name) => getComputedStyle(document.getElementById("root")).getPropertyValue(name).trim();
  const fmtTime = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

  // ---------- per-frame drawing ----------
  const TICKS = [];
  const tick = (fn) => { TICKS.push(fn); return fn; };
  const renderAt = (t) => { for (const f of TICKS) { try { f(t); } catch (err) { console.error("motion tick: " + err.message); } } };

  const M = {
    tick,

    // ---------- grounds + transitions ----------
    // M.ground(scene, "grid" | "white" | "dark" | "beige" | "pastel", s, e): the scene's background. It drifts slowly
    // and also sets the caption colour (white on dark, ink on the rest) from time s.
    ground(scene, kind = "grid", s = 0, e = s + 5) {
      const old = scene.querySelector(":scope > [class^='bg-'], :scope > .m-ground");
      const g = document.createElement("div"); g.className = `m-ground ${kind}`;
      old ? scene.replaceChild(g, old) : scene.insertBefore(g, scene.firstChild);
      const len = Math.max(0.5, e - s + 0.6);
      if (kind === "pastel") {
        const blobs = [[120, 80, 820, "#f6cdb6"], [980, 760, 640, "#f7e8c6"], [540, 1960, 920, "#dbe6f0"], [-60, 1320, 540, "#eadbf2"]];
        blobs.forEach(([x, y, r, c], i) => {
          const b = K.add(g, `<div class="m-blob" style="left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px;background:radial-gradient(circle, ${c} 0%, ${c}00 70%)"></div>`);
          tl.fromTo(b, { x: 0, y: 0 }, { x: (i % 2 ? -1 : 1) * 40, y: (i < 2 ? 1 : -1) * 30, duration: len, ease: "sine.inOut", immediateRender: false }, s);
        });
      } else if (kind !== "white") {
        const grid = K.add(g, `<div class="m-grid"></div>`);
        tl.fromTo(grid, { x: 0, y: 0 }, { x: -9 * len, y: -20 * len, duration: len, ease: "none", immediateRender: false }, s);
      }
      const caps = document.getElementById("caps");
      if (caps) tl.set(caps, kind === "dark" ? { "--mcap": "#ffffff", "--mcapdim": "rgba(255,255,255,.55)" } : { "--mcap": "#0d0d0f", "--mcapdim": "rgba(13,13,15,.48)" }, Math.max(0, s - 0.06));
      return g;
    },
    // circle wipe: the new scene opens from (x, y) over the last one. Needs "overlap" in reel.json (the motion starter uses 0.4).
    iris(scene, s, { x = 540, y = 960, d = 0.32 } = {}) {
      const host = scene.parentElement || scene;
      const R = Math.ceil(Math.hypot(Math.max(x, 1080 - x), Math.max(y, 1920 - y)) + 30);
      tl.fromTo(host, { clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${R}px at ${x}px ${y}px)`, duration: d, ease: "power2.inOut", immediateRender: true }, s);
      return host;
    },
    // defocus cut: the new scene comes in out of focus and sharpens
    focus(scene, s, d = 0.3, px = 16) { tl.fromTo(scene, { filter: `blur(${px}px)` }, { filter: "blur(0px)", duration: d, ease: "power2.out", immediateRender: false }, s); return scene; },
    // floating stars, dots and clouds for the pastel ground
    decor(scene, s, e, { opacity = 1 } = {}) {
      const g = scene.querySelector(".m-ground") || scene;
      const star = (sz, c) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24"><path d="M12 1.8l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9l7.1-.6z" fill="${c}"/></svg>`;
      const cloud = (sz) => `<svg width="${sz}" height="${sz * 0.62}" viewBox="0 0 50 31"><path d="M12 29h28a9 9 0 0 0 0-18 12 12 0 0 0-22-3A9 9 0 0 0 12 29z" fill="#fff" stroke="#eadfd2" stroke-width="1.6"/></svg>`;
      const dot = (sz, c) => `<div style="width:${sz}px;height:${sz}px;border-radius:50%;background:${c}"></div>`;
      const items = [[980, 250, star(56, "#f08ac0")], [60, 980, star(52, "#ef6a4c")], [880, 1610, dot(30, "#5aa0e6")], [150, 1650, star(56, "#f6c445")],
        [1010, 930, dot(30, "#8c7be6")], [1000, 1780, star(44, "#f6c445")], [200, 135, star(40, "#f6c445")], [820, 112, cloud(120)], [70, 1580, cloud(110)]];
      items.forEach(([x, y, html], i) => {
        const el = K.add(g, `<div class="abs" style="left:${x}px;top:${y}px;opacity:${opacity}">${html}</div>`);
        gsap.set(el, { xPercent: -50, yPercent: -50 });
        tl.fromTo(el, { scale: 0 }, { scale: 1, duration: 0.4, ease: "back.out(2.2)", immediateRender: true }, s + 0.05 + i * 0.04);
        tl.fromTo(el, { y: 0, rotation: -6 }, { y: -12, rotation: 6, duration: 1.3 + (i % 3) * 0.3, ease: "sine.inOut", yoyo: true, repeat: Math.max(1, Math.ceil((e - s) / 1.3)), immediateRender: false }, s + 0.45);
      });
    },

    // ---------- text ----------
    // M.text(cam, "Sleep <span class='m-serif'>debt</span>", { y: 600, size: 110 }) -> centred heading (x given = left aligned at x)
    text(parent, html, { x = null, y = 600, size = 96, weight = 800, color = "", align = "center", w = 940, cls = "" } = {}) {
      const pos = x == null ? `left:${(1080 - w) / 2}px;width:${w}px;text-align:${align}` : `left:${x}px;width:${w}px;text-align:${align}`;
      return K.add(parent, `<div class="abs m-h ${cls}" style="${pos};top:${y}px;font-size:${size}px;font-weight:${weight};${color ? "color:" + color : ""}">${html}</div>`);
    },
    // blur-in + rise (the default entrance of this style). pop: true adds a small overshoot.
    rise(el, t, { dy = 40, blur = 12, d = 0.3, pop = false } = {}) {
      tl.fromTo(el, { autoAlpha: 0, y: dy, filter: `blur(${blur}px)`, scale: pop ? 0.9 : 1 }, { autoAlpha: 1, y: 0, filter: "blur(0px)", scale: 1, duration: d, ease: pop ? "back.out(1.8)" : "power3.out", immediateRender: true }, t);
      return el;
    },
    // blur-out exit
    drop(el, t, { d = 0.22, blur = 10 } = {}) { tl.to(el, { autoAlpha: 0, filter: `blur(${blur}px)`, duration: d, ease: "power2.in" }, t); return el; },

    // ---------- cards ----------
    // const c = M.card(cam, { x: 140, y: 620, w: 800, h: 520, title: "Revenue", dark: false }); c.body is where content goes
    card(parent, { x = 140, y = 600, w = 800, h = null, title = null, dark = false, glass = false, r = 30 } = {}) {
      const el = K.add(parent, `<div class="m-card ${dark ? "dark" : ""} ${glass ? "glass" : ""}" style="left:${x}px;top:${y}px;width:${w}px;${h ? `height:${h}px;` : ""}border-radius:${r}px">
        ${title != null ? `<div class="m-bar"><i></i><i></i><i></i><span>${esc(title)}</span></div>` : ""}<div class="m-body"></div></div>`);
      return { el, body: el.querySelector(".m-body") };
    },
    // 3D tilt: the card flies in (from below, tipped back and blurred) at t, then hangs tilted and drifts until e.
    // rx/ry/rz = the resting tilt in degrees. enter: false skips the fly-in.
    tilt(el, t, e, { rx = 14, ry = -18, rz = 3, drift = 7, float = 12, enter = true, from = "bottom", d = 0.55 } = {}) {
      gsap.set(el, { transformPerspective: 1900, transformOrigin: "50% 50%" });
      const fromV = { bottom: { y: 520, x: 0 }, left: { x: -700, y: 120 }, right: { x: 700, y: 120 }, top: { y: -520, x: 0 } }[from] || { y: 520, x: 0 };
      let t0 = t;
      if (enter) {
        tl.fromTo(el, { ...fromV, rotationX: rx + 42, rotationY: ry - 22, rotationZ: rz - 6, autoAlpha: 0, filter: "blur(14px)" },
          { x: 0, y: 0, rotationX: rx, rotationY: ry, rotationZ: rz, autoAlpha: 1, filter: "blur(0px)", duration: d, ease: "power3.out", immediateRender: true }, t);
        t0 = t + d;
      } else gsap.set(el, { rotationX: rx, rotationY: ry, rotationZ: rz });
      const len = Math.max(0.3, e - t0 + 0.5);
      tl.to(el, { rotationY: ry + drift, rotationX: rx - drift * 0.45, rotationZ: rz - drift * 0.2, y: -float, duration: len, ease: "sine.inOut" }, t0);
      return el;
    },
    // flatten a tilted card to face the camera (e.g. to read it), over d seconds from t
    flat(el, t, d = 0.5) { tl.to(el, { rotationX: 0, rotationY: 0, rotationZ: 0, duration: d, ease: "power3.inOut", overwrite: false }, t); return el; },

    // ---------- small UI ----------
    pill(parent, text, { x = 540, y = 600, kind = "accent", size = 34, dot = false } = {}) {
      const el = K.add(parent, `<div class="m-pill ${kind}" style="left:${x}px;top:${y}px;font-size:${size}px">${dot ? `<span class="dot"></span>` : ""}${text}</div>`);
      gsap.set(el, { xPercent: -50 });
      return el;
    },
    // a selection box with corner handles that snaps open at `at` (optionally with a small tag above it)
    box(parent, { x, y, w, h, at, tag = "", d = 0.2 }) {
      const el = K.add(parent, `<div class="m-box" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">
        <i style="left:-9px;top:-9px"></i><i style="right:-9px;top:-9px"></i><i style="left:-9px;bottom:-9px"></i><i style="right:-9px;bottom:-9px"></i>${tag ? `<div class="tag">${esc(tag)}</div>` : ""}</div>`);
      tl.fromTo(el, { scaleX: 0, scaleY: 0, autoAlpha: 0 }, { scaleX: 1, scaleY: 1, autoAlpha: 1, duration: d, ease: "power3.out", immediateRender: true }, at);
      return el;
    },
    toggle(parent, { x, y, at, on = "var(--ok)" }) {
      const el = K.add(parent, `<div class="m-toggle" style="left:${x}px;top:${y}px"><i></i></div>`);
      tl.to(el.querySelector("i"), { x: 56, duration: 0.22, ease: "power3.out" }, at);
      tl.to(el, { backgroundColor: on, duration: 0.22, ease: "power1.out" }, at);
      return el;
    },
    check(parent, { x, y, size = 70, at, color = "var(--ok)" }) {
      const el = K.add(parent, `<div class="m-check" style="left:${x}px;top:${y}px;width:${size}px;height:${size}px;background:${color}">
        <svg viewBox="0 0 24 24" width="${size}" height="${size}"><path d="M6.5 12.5l3.6 3.6 7.4-7.6" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`);
      K.pop(el, at, 0.35);
      K.draw(el.querySelector("path"), at + 0.12, 0.25);
      return el;
    },
    // a phone-style notification that drops in at `at`
    toast(parent, { x = 90, y = 560, w = 900, icon = "✓", color = "var(--accent)", title = "", text = "", at }) {
      const el = K.add(parent, `<div class="m-toast" style="left:${x}px;top:${y}px;width:${w}px"><div class="ic" style="background:${color}">${icon}</div><div><b>${title}</b><span>${text}</span></div></div>`);
      tl.fromTo(el, { y: -160, autoAlpha: 0, filter: "blur(10px)" }, { y: 0, autoAlpha: 1, filter: "blur(0px)", duration: 0.42, ease: "back.out(1.4)", immediateRender: true }, at);
      return el;
    },
    // a chat/prompt box that types `text` from `at` (cps = characters per second), then the send button pulses at `send`
    prompt(parent, { x = 90, y = 700, w = 900, text = "", at, cps = 24, placeholder = "Describe your reel...", send = null }) {
      const el = K.add(parent, `<div class="m-prompt" style="left:${x}px;top:${y}px;width:${w}px"><span class="tx"></span><span class="caret"></span><div class="send"></div></div>`);
      const tx = el.querySelector(".tx"), caret = el.querySelector(".caret");
      let last = null;
      tick((t) => {
        const n = Math.round(clamp((t - at) * cps, 0, text.length));
        const key = n === 0 && t < at ? -1 : n;
        if (key !== last) { tx.innerHTML = key < 0 || n === 0 ? `<span class="ph">${esc(placeholder)}</span>` : esc(text.slice(0, n)); last = key; }
        const typing = t >= at && n < text.length;
        caret.style.opacity = typing || Math.floor(t * 2.2) % 2 === 0 ? 1 : 0;
      });
      if (send != null) K.punch(el.querySelector(".send"), send, 1.25);
      return el;
    },
    // a mouse pointer that glides through keys [[t, x, y], ...] and clicks at each time in clicks[]
    cursor(parent, keys, { clicks = [], color = "#111", size = 64 } = {}) {
      const el = K.add(parent, `<div class="abs" style="left:0;top:0;width:${size}px;height:${size}px;z-index:20"><div class="ring abs" style="left:-30px;top:-30px;width:60px;height:60px;border-radius:50%;border:4px solid var(--accent);opacity:0"></div>
        <svg viewBox="0 0 24 24" width="${size}" height="${size}" style="filter:drop-shadow(0 4px 6px rgba(0,0,0,.25))"><path d="M4 2.5l15 9.2-6.6 1.3 3.9 7.4-2.9 1.5-3.9-7.5-5 4.6z" fill="${color}" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg></div>`);
      const [k0, ...rest] = keys;
      gsap.set(el, { x: k0[1], y: k0[2] });
      tl.fromTo(el, { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.2, ease: "back.out(2)", immediateRender: true }, k0[0]);
      let prev = k0;
      rest.forEach((k) => { tl.fromTo(el, { x: prev[1], y: prev[2] }, { x: k[1], y: k[2], duration: Math.max(0.05, k[0] - prev[0]), ease: "power2.inOut", immediateRender: false }, prev[0]); prev = k; });
      const svg = el.querySelector("svg"), ring = el.querySelector(".ring");
      clicks.forEach((c) => {
        tl.to(svg, { scale: 0.82, transformOrigin: "20% 10%", duration: 0.08, yoyo: true, repeat: 1, ease: "power1.inOut" }, c);
        tl.fromTo(ring, { scale: 0.3, autoAlpha: 0.9 }, { scale: 1.6, autoAlpha: 0, duration: 0.4, ease: "power2.out", immediateRender: false }, c + 0.04);
      });
      return el;
    },
    // ring + dot burst on a beat
    burst(parent, x, y, t, { r = 110, color = "var(--accent)", n = 10 } = {}) {
      const el = K.add(parent, `<div class="abs" style="left:${x}px;top:${y}px;width:0;height:0"></div>`);
      const ring = K.add(el, `<div class="abs" style="left:${-r}px;top:${-r}px;width:${2 * r}px;height:${2 * r}px;border-radius:50%;border:4px solid ${color}"></div>`);
      gsap.set(ring, { autoAlpha: 0 });
      tl.fromTo(ring, { scale: 0.1, autoAlpha: 0.9 }, { scale: 1, autoAlpha: 0, duration: 0.45, ease: "power2.out", immediateRender: false }, t);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + 0.3, dEl = K.add(el, `<div class="abs" style="left:-7px;top:-7px;width:14px;height:14px;border-radius:3px;background:${color}"></div>`);
        gsap.set(dEl, { autoAlpha: 0 });
        tl.fromTo(dEl, { x: 0, y: 0, autoAlpha: 1 }, { x: Math.cos(a) * r * 1.2, y: Math.sin(a) * r * 1.2, autoAlpha: 0, duration: 0.45, ease: "power2.out", immediateRender: false }, t);
      }
      return el;
    },

    // ---------- numbers + charts ----------
    // a rolling (odometer) counter: every digit is a strip that rolls. align: "center" | "left" | "right" around x.
    // M.counter(cam, { x: 540, y: 700, to: 2400000, at: W("million", s), size: 190, prefix: "$" })
    counter(parent, { x = 540, y = 700, from = 0, to, at, d = 1.4, size = 180, prefix = "", suffix = "", decimals = 0, color = "", align = "center", ease = "out", weight = 800, sep = "," }) {
      const scale = Math.pow(10, decimals), F = Math.round(from * scale), T = Math.round(to * scale);
      const N = Math.max(decimals + 1, String(Math.max(Math.abs(F), Math.abs(T))).length);
      const el = K.add(parent, `<div class="m-count" style="left:${x}px;top:${y}px;font-size:${size}px;line-height:1;font-weight:${weight};${color ? "color:" + color : ""}"></div>`);
      gsap.set(el, { xPercent: align === "center" ? -50 : align === "right" ? -100 : 0 });
      if (prefix) K.add(el, `<span>${prefix}</span>`);
      const cols = [];
      for (let i = N - 1; i >= 0; i--) {
        const col = K.add(el, `<span class="m-col" style="width:0.62em;height:1em"><span class="m-strip">${Array.from({ length: 11 }, (_, k) => `<b style="height:1em;width:0.62em">${k % 10}</b>`).join("")}</span></span>`);
        const c = { i, col, strip: col.firstChild };
        cols.push(c);
        if (i > 0 && i === decimals) K.add(el, `<span>.</span>`);
        else if (sep && i > decimals && (i - decimals) % 3 === 0) c.sep = K.add(el, `<span class="m-sep">${sep}</span>`);
      }
      if (suffix) K.add(el, `<span style="margin-left:0.04em">${suffix}</span>`);
      const ez = EASE[ease] || eo;
      tick((t) => {
        const V = F + (T - F) * ez((t - at) / Math.max(0.01, d));
        for (const c of cols) {
          const p10 = Math.pow(10, c.i);
          let p = c.i === 0 ? V % 10 : (Math.floor(V / p10) % 10) + Math.max(0, (V % p10) - (p10 - 1));
          c.strip.style.transform = `translateY(${(-p).toFixed(4)}em)`;
          // leading zeros stay hidden until the number reaches that digit
          const vis = c.i <= decimals || V >= p10 - 0.5;
          c.col.style.width = vis ? "0.62em" : "0px";
          if (c.sep) c.sep.style.display = vis ? "" : "none";
        }
      });
      return el;
    },
    // a ring chart that fills from `from`% to `to`% with the number in the middle
    donut(parent, { x = 540, y = 900, size = 420, from = 0, to = 75, at, d = 1.2, label = "", color = "var(--accent)", track = "#e8e8ec", stroke = 46, textColor = "" }) {
      const r = (size - stroke) / 2, C = 2 * Math.PI * r;
      const el = K.add(parent, `<div class="abs" style="left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px">
        <svg width="${size}" height="${size}" style="transform:rotate(-90deg)"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}"/>
        <circle class="arc" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg>
        <div class="abs m-h" style="left:0;right:0;top:${size / 2 - size * 0.13}px;text-align:center;font-size:${size * 0.22}px;${textColor ? "color:" + textColor : ""}"><span class="v">0</span>%</div>
        ${label ? `<div class="abs m-sub" style="left:0;right:0;top:${size / 2 + size * 0.11}px;text-align:center;font-size:${size * 0.075}px">${label}</div>` : ""}</div>`);
      const arc = el.querySelector(".arc"), v = el.querySelector(".v");
      tick((t) => { const p = from + (to - from) * eo((t - at) / d); arc.setAttribute("stroke-dashoffset", (C * (1 - p / 100)).toFixed(2)); v.textContent = Math.round(p); });
      return el;
    },
    // bars that grow from the floor. hi = index of the bar to light up in the accent colour at hiAt (default: when they finish).
    bars(parent, { x = 120, y = 700, w = 840, h = 560, vals, labels = [], at, hi = -1, hiAt = null, color = "#d9d9de", hiColor = "var(--accent)", fmt = (v) => Math.round(v).toLocaleString("en-US"), dark = false }) {
      const top = Math.max(...vals), n = vals.length, gap = 26, bw = (w - gap * (n - 1)) / n;
      const el = K.add(parent, `<div class="abs" style="left:${x}px;top:${y}px;width:${w}px;height:${h + 70}px"></div>`);
      K.add(el, `<div class="abs" style="left:0;right:0;top:${h}px;height:3px;background:${dark ? "#333" : "#d6d6da"}"></div>`);
      vals.forEach((v, i) => {
        const bh = Math.max(6, (v / top) * (h - 70));
        const b = K.add(el, `<div class="abs" style="left:${i * (bw + gap)}px;top:${h - bh}px;width:${bw}px;height:${bh}px;border-radius:14px 14px 4px 4px;background:${color}"></div>`);
        const val = K.add(el, `<div class="abs m-h" style="left:${i * (bw + gap) - 20}px;width:${bw + 40}px;top:${h - bh - 58}px;text-align:center;font-size:40px;font-weight:700"></div>`);
        if (labels[i] != null) K.add(el, `<div class="abs m-sub" style="left:${i * (bw + gap) - 20}px;width:${bw + 40}px;top:${h + 16}px;text-align:center;font-size:30px">${labels[i]}</div>`);
        const t0 = at + i * 0.1;
        tl.fromTo(b, { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.6, ease: "power3.out", immediateRender: true }, t0);
        tick((t) => { const p = eo((t - t0) / 0.6); val.textContent = p <= 0 ? "" : fmt(v * p); val.style.opacity = clamp((t - t0) / 0.15); });
        if (i === hi) tl.to(b, { backgroundColor: hiColor, duration: 0.25 }, hiAt != null ? hiAt : at + n * 0.1 + 0.5);
      });
      return el;
    },
    // a line chart that draws itself; pts = numbers (y values), left to right
    line(parent, { x = 120, y = 700, w = 840, h = 460, pts, at, d = 1.1, color = "var(--accent)", fill = true, dot = true }) {
      const lo = Math.min(...pts), hi = Math.max(...pts), n = pts.length;
      const P = pts.map((v, i) => [(i / (n - 1)) * w, h - ((v - lo) / Math.max(1e-9, hi - lo)) * (h - 40) - 20]);
      const dStr = P.map(([px, py], i) => (i ? "L" : "M") + px.toFixed(1) + " " + py.toFixed(1)).join(" ");
      const el = K.add(parent, `<svg class="abs" style="left:${x}px;top:${y}px;overflow:visible" width="${w}" height="${h}">
        <defs><linearGradient id="mlg${TICKS.length}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".28"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
        ${fill ? `<path class="area" d="${dStr} L${w} ${h} L0 ${h} Z" fill="url(#mlg${TICKS.length})"/>` : ""}
        <path class="ln" d="${dStr}" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
        ${dot ? `<circle class="end" cx="${P[n - 1][0]}" cy="${P[n - 1][1]}" r="18" fill="${color}" stroke="#fff" stroke-width="6"/>` : ""}</svg>`);
      K.draw(el.querySelector(".ln"), at, d);
      const area = el.querySelector(".area"); if (area) K.fade(area, at + d * 0.5, 0.5);
      const end = el.querySelector(".end"); if (end) { gsap.set(end, { transformOrigin: "50% 50%", transformBox: "fill-box" }); K.pop(end, at + d - 0.05, 0.35); }
      return el;
    },
    // a grid of little people; `hi` of them turn the accent colour at hiAt (a "1 in 3 people" picture)
    people(parent, { x = 120, y = 700, cols = 6, rows = 4, size = 120, gap = 24, at, hi = 0, hiAt = null, color = "#cfcfd6", hiColor = "var(--accent)" }) {
      const el = K.add(parent, `<div class="abs" style="left:${x}px;top:${y}px"></div>`);
      const icons = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const p = K.add(el, `<svg class="abs" style="left:${c * (size + gap)}px;top:${r * (size + gap)}px" width="${size}" height="${size}" viewBox="0 0 24 24"><g fill="${color}"><circle cx="12" cy="7" r="4.4"/><path d="M3.5 22c0-5.2 3.8-8.6 8.5-8.6s8.5 3.4 8.5 8.6z"/></g></svg>`);
        icons.push(p);
        K.pop(p, at + (r * cols + c) * 0.025, 0.3);
      }
      const ht = hiAt != null ? hiAt : at + icons.length * 0.025 + 0.3;
      icons.slice(0, hi).forEach((p, i) => tl.to(p.querySelector("g"), { fill: hiColor, duration: 0.15 }, ht + i * 0.04));
      return el;
    },

    // ---------- the floating video player ----------
    // M.player(cam, { x, y, w, title, sub, play, s, e, length }) -> { el, screen }. Put anything in `screen` (it is 16:9 by default).
    // The play button gets pressed at `play`, then the progress bar and the timestamp run until e.
    player(parent, { x = 90, y = 560, w = 900, ratio = 16 / 9, title = "Your video", sub = "", play = null, s = 0, e = s + 5, length = 42, avatar = "", screenBg = "" } = {}) {
      const pad = 22, sw = w - pad * 2, sh = Math.round(sw / ratio);
      const el = K.add(parent, `<div class="m-player" style="left:${x}px;top:${y}px;width:${w}px;padding:${pad}px">
        <div class="m-screen" style="width:${sw}px;height:${sh}px;border-radius:22px;${screenBg ? "background:" + screenBg : "background:linear-gradient(135deg,#2c2450,#6b4cff 55%,#ff9a76)"}"><div class="m-play"></div></div>
        <div style="padding:26px 8px 4px"><div class="m-track"><div class="m-fill"></div><div class="m-knob" style="left:0"></div></div>
          <div class="m-mono" style="display:flex;justify-content:space-between;margin-top:14px;font-size:24px;color:var(--sub)"><span class="cur">0:00</span><span>${fmtTime(length)}</span></div>
          <div style="display:flex;align-items:center;gap:20px;margin-top:16px">
            <div style="width:74px;height:74px;border-radius:50%;flex:none;background:linear-gradient(135deg,var(--accent),#ff9a76);color:#fff;display:grid;place-items:center;font:800 34px Inter">${esc(avatar || title.trim()[0] || "")}</div>
            <div style="flex:1;min-width:0"><div style="font:700 36px/1.2 Inter;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${title}</div>${sub ? `<div style="font:500 27px/1.3 Inter;color:var(--sub)">${sub}</div>` : ""}</div>
            <svg class="heart" width="58" height="58" viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.2 0 3.7 1.3 4.6 2.7.9-1.4 2.4-2.7 4.6-2.7 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z" fill="none" stroke="#c8c8ce" stroke-width="1.8"/></svg>
          </div></div></div>`);
      const screen = el.querySelector(".m-screen"), playBtn = el.querySelector(".m-play"), fill = el.querySelector(".m-fill"), knob = el.querySelector(".m-knob"), cur = el.querySelector(".cur");
      const p0 = play != null ? play : s + 0.4;
      tl.to(playBtn, { scale: 0.85, duration: 0.08, yoyo: true, repeat: 1 }, p0 - 0.08);
      tl.to(playBtn, { autoAlpha: 0, scale: 1.25, duration: 0.25, ease: "power2.in" }, p0 + 0.1);
      const tw = sw - 16;
      tick((t) => {
        const sec = clamp(t - p0, 0, length), k = sec / length;   // plays in real time
        fill.style.width = (k * 100).toFixed(2) + "%";
        knob.style.left = (k * tw).toFixed(1) + "px";
        cur.textContent = fmtTime(sec);
      });
      return { el, screen, heart: el.querySelector(".heart path") };
    },
    // fill the heart at t (a "like")
    like(pl, t) { tl.to(pl.heart, { attr: { fill: "#ff4d6d", stroke: "#ff4d6d" }, duration: 0.12 }, t); K.punch(pl.heart.parentNode, t, 1.35); return pl; },
  };

  // ---------- captions: word by word at the top ----------
  // Words blur in just before they are spoken. Small words (a, the, and...) are lighter. reel.json "emph": ["word", ...]
  // turns a word into the italic serif; "box": ["word", ...] draws a selection box behind it. A group clears when the next starts.
  const STOP = new Set("a an and the it it's its to of in on at for with so is are was be you your i my me we our but or if then this that do how what as by from".split(" "));
  const norm = (w) => String(w).toLowerCase().replace(/[^a-z0-9'%$]/g, "");
  window.STYLECAPS = (caps) => {
    const opt = window.CAPOPTS || {}, EMPH = new Set((opt.emph || []).map(norm)), BOX = new Set((opt.box || []).map(norm));
    const groups = []; let cur = [], chars = 0;
    WORDS.forEach((w, i) => {
      cur.push(w); chars += w[0].length + 1;
      const end = /[.?!]$/.test(w[0]), soft = /[,:;]$/.test(w[0]) && cur.length >= 3;
      const nx = WORDS[i + 1], gapAfter = nx ? nx[1] - w[2] : 0;
      if (end || soft || cur.length >= 6 || chars > 26 || gapAfter > 0.6 || i === WORDS.length - 1) { groups.push(cur); cur = []; chars = 0; }
    });
    groups.forEach((g, k) => {
      const box = K.add(caps, `<div class="m-cap"></div>`);
      const t0 = Math.max(0, g[0][1] - 0.08), next = groups[k + 1] ? Math.max(0.01, groups[k + 1][0][1] - 0.08) : D + 1;
      const lastEnd = g[g.length - 1][2];
      const clear = Math.min(next, lastEnd + 1.6);
      gsap.set(box, { autoAlpha: 0 });
      tl.set(box, { autoAlpha: 1 }, t0);
      g.forEach(([w, ws]) => {
        const n = norm(w), serif = EMPH.has(n), boxed = BOX.has(n), dim = !serif && !boxed && STOP.has(n);
        const sp = K.add(box, `<span class="m-cw ${serif ? "serif" : ""} ${boxed ? "boxed" : ""} ${dim ? "dim" : ""}">${boxed ? `<span class="sel"><i style="left:-6px;top:-6px"></i><i style="right:-6px;bottom:-6px"></i></span>` : ""}<span class="txt">${esc(w)}</span></span>`);
        const at = Math.max(0, ws - 0.07);
        tl.fromTo(sp, { autoAlpha: 0, y: 18, filter: "blur(9px)" }, { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 0.17, ease: "power3.out", immediateRender: true }, at);
        if (boxed) tl.fromTo(sp.querySelector(".sel"), { scaleX: 0 }, { scaleX: 1, duration: 0.2, ease: "power3.out", immediateRender: true }, at + 0.07);
      });
      // the old line lifts and blurs away a beat before the next line's first word lands
      tl.to(box, { autoAlpha: 0, y: -46, filter: "blur(10px)", duration: 0.14, ease: "power2.in" }, Math.max(t0 + 0.2, clear - 0.08));
    });
  };

  window.addEventListener("hf-seek", (e) => renderAt(e.detail && typeof e.detail.time === "number" ? e.detail.time : 0));
  // also follow the GSAP timeline, for previews that play it instead of seeking
  if (typeof tl !== "undefined") tl.eventCallback("onUpdate", () => renderAt(tl.time()));
  window.M = M;
  window.addEventListener("load", () => renderAt(0));
})();
