// runner (do not edit): runs every scene from scenes.js, adds the scene-in punch, builds the captions, registers the timeline.
(() => {
  SCENES.forEach((sc) => {
    const host = document.getElementById(sc.id);
    if (!host) return; // 3D styles draw every scene on one canvas (no scene divs)
    const scene = host.querySelector(".scene"), cam = host.querySelector(".cam");
    if (typeof SC[sc.id] !== "function") { console.error("scenes.js has no SC['" + sc.id + "']"); return; }
    try { SC[sc.id]({ cam, scene, s: sc.s, e: sc.e, lines: sc.lines }); } catch (err) { console.error("scene " + sc.id + ": " + err.message); }
    if (sc.s > 0.01) tl.fromTo(scene, { scale: 1.07 }, { scale: 1, duration: 0.35, ease: "power3.out", immediateRender: false }, sc.s);
  });

  // a style kit can bring its own captions (window.STYLECAPS); otherwise the default chunked captions below
  if (CAPTIONS && typeof window.STYLECAPS === "function") window.STYLECAPS(document.getElementById("caps"));
  else if (CAPTIONS) {
    const caps = document.getElementById("caps"), chunks = []; let cur = [];
    const cs = getComputedStyle(document.getElementById("root"));
    const ON = (cs.getPropertyValue("--capon") || cs.getPropertyValue("--accent2")).trim() || "#ffd23f";
    const OFF = cs.getPropertyValue("--capoff").trim() || "#ffffff"; // idle word colour (dark on light caption pills)
    // "word" mode (3D story styles): one word at a time, two or three when they are short, hard swaps
    const ONE = window.CAPMODE === "word", MAXN = ONE ? 3 : 3, MAXC = ONE ? 9 : 16;
    WORDS.forEach((w, i) => {
      const next = WORDS[i + 1];
      cur.push(w);
      const txt = cur.map((x) => x[0]).join(" ");
      const fits = next && (txt + " " + next[0]).length <= MAXC && (!ONE || next[0].length <= 3 || w[0].length <= 3);
      if (/[.,?!:;]$/.test(w[0]) || cur.length >= MAXN || !fits || i === WORDS.length - 1) { chunks.push(cur); cur = []; }
    });
    chunks.forEach((ch, k) => {
      const t0 = Math.max(0, ch[0][1] - 0.03), next = k + 1 < chunks.length ? Math.max(0.01, chunks[k + 1][0][1] - 0.03) : D;
      const t1 = Math.min(next, ch[ch.length - 1][2] + 0.5);
      const el = K.add(caps, `<div class="chunk"></div>`);
      const spans = ch.map(([w]) => K.add(el, `<span class="w">${w.replace(/</g, "&lt;")}</span>`));
      gsap.set(el, { autoAlpha: 0 });
      tl.set(el, { autoAlpha: 1 }, t0); tl.set(el, { autoAlpha: 0 }, t1);
      if (!ONE) tl.fromTo(el, { scale: 0.85 }, { scale: 1, duration: 0.14, ease: "back.out(3)", immediateRender: false }, t0);
      spans.forEach((sp, j) => { gsap.set(sp, { color: OFF }); tl.set(sp, { color: ON }, Math.max(0, ch[j][1] - 0.02)); if (j < spans.length - 1) tl.set(sp, { color: OFF }, Math.max(0.005, ch[j + 1][1] - 0.02)); });
    });
  }
  tl.set({}, {}, D);
  window.__timelines = window.__timelines || {};
  window.__timelines["main"] = tl;
})();
