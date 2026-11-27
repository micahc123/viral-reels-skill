#!/usr/bin/env node
// viral-reels: one idea -> a finished 9:16 reel. Zero npm installs: Node 18+, ffmpeg, and npx (HyperFrames renders the HTML).
//
//   node reel.mjs doctor                      check your machine and which voice engine will be used
//   node reel.mjs new <slug> [--style cartoon|tech|doc|kids|ricks|roblox|toon2d|paper2d|motion]   start reels/<slug>/ (reel.json + scenes.js, or story.js for 3D styles)
//   node reel.mjs voice <dir>                 voice every line (ElevenLabs > Fish > free system voice) + word timings
//   node reel.mjs mix <dir>                   place SFX (the free CC0 pack in sfx/), add optional music, master to -14 LUFS
//   node reel.mjs sfx                         list the sound names you can use
//   node reel.mjs build <dir>                 write <dir>/index.html (the HyperFrames composition)
//   node reel.mjs snap <dir>                  render a few still frames to <dir>/out/snaps/ to look at before the full render
//   node reel.mjs render <dir> [--workers 2]  render, add the audio, write out/<slug>.mp4 + cover.jpg + caption.txt
//   node reel.mjs qa <dir>                    check size, length, loudness, black/frozen frames, caption; write a contact sheet
//   node reel.mjs all <dir>                   voice + mix + build + render + qa
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATE = path.join(HERE, "..", "template");
// 3D styles live in their own skill folder next to this one (skills/style-<name>/template), so the CLI can route to them by style name
const STYLE3D = { ricks: "style-ricks", toon3d: "style-ricks", roblox: "style-roblox", blocky: "style-roblox" };
// 2D add-on styles: scenes.js as usual, plus the style's own kit (skills/style-<name>/template) loaded before scenes.js
// [skill folder, kit name (template/<kit>.js + .css), starter file]
const STYLE2D = {
  toon2d: ["style-toon2d", "toon2d", "scenes.js"], impact: ["style-toon2d", "toon2d", "scenes.js"],
  paper2d: ["style-toon2d", "toon2d", "paper.js"], paper: ["style-toon2d", "toon2d", "paper.js"],
  motion: ["style-motion", "motion", "scenes.js"], ui: ["style-motion", "motion", "scenes.js"], infographic: ["style-motion", "motion", "scenes.js"],
};
const style2dDir = (style) => {
  const [skill, kitName] = STYLE2D[style];
  const dir = path.join(HERE, "..", "..", skill, "template");
  if (!fs.existsSync(path.join(dir, kitName + ".js"))) die(`style "${style}" needs the ${skill} skill next to make-reel (missing ${dir})`);
  return dir;
};
const style3dDir = (style) => {
  const dir = path.join(HERE, "..", "..", STYLE3D[style], "template");
  if (!fs.existsSync(path.join(dir, "engine.js"))) die(`style "${style}" needs the ${STYLE3D[style]} skill next to make-reel (missing ${dir})`);
  return dir;
};
const HF = process.env.HYPERFRAMES_VERSION ? `hyperframes@${process.env.HYPERFRAMES_VERSION}` : "hyperframes@0.9.102";
const SR = 48000;

// ---------- small helpers ----------
const die = (m) => { console.error("ERROR " + m); process.exit(1); };
const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 28, ...opts });
  if (r.error) return { ok: false, out: "", err: String(r.error) };
  return { ok: r.status === 0, out: r.stdout || "", err: r.stderr || "" };
};
const must = (cmd, args, what, opts) => { const r = run(cmd, args, opts); if (!r.ok) die(`${what} failed:\n${(r.err || r.out).split("\n").slice(-15).join("\n")}`); return r; };
const has = (cmd) => run(process.platform === "win32" ? "where" : "which", [cmd]).ok;
const readJSON = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const writeJSON = (p, o) => fs.writeFileSync(p, JSON.stringify(o, null, 2) + "\n");
const dur = (f) => parseFloat(must("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], "ffprobe").out);
const flag = (name, def) => { const i = process.argv.indexOf("--" + name); return i > 0 ? process.argv[i + 1] : def; };

// keys: environment first, then a .env / .env.local in the folder you run from
function loadEnv() {
  for (const f of [".env", ".env.local"]) {
    if (!fs.existsSync(f)) continue;
    for (const line of fs.readFileSync(f, "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
    }
  }
}
loadEnv();

function reelDir(arg) {
  if (!arg) die("give the reel folder, e.g. reels/my-reel");
  const d = path.resolve(arg);
  if (!fs.existsSync(path.join(d, "reel.json"))) die(`${d}/reel.json not found (start one with: node reel.mjs new <slug>)`);
  return d;
}
const loadReel = (d) => readJSON(path.join(d, "reel.json"));

function pickEngine(reel) {
  const want = (reel.voice && reel.voice.engine) || "auto";
  if (want !== "auto") return want;
  if (process.env.ELEVENLABS_API_KEY) return "elevenlabs";
  if (process.env.FISH_API_KEY || process.env.FISH_AUDIO_API_KEY) return "fish";
  if (process.platform === "darwin") return "say";
  if (process.platform === "win32") return "windows";
  if (has("espeak-ng") || has("espeak")) return "espeak";
  return "none";
}

// ---------- doctor ----------
function doctor() {
  const rows = [];
  const major = +process.versions.node.split(".")[0];
  rows.push([major >= 18, `Node ${process.versions.node}`, "install Node 18 or newer from nodejs.org"]);
  rows.push([has("ffmpeg"), "ffmpeg", "Mac: brew install ffmpeg · Windows: winget install ffmpeg · Linux: apt install ffmpeg"]);
  rows.push([has("ffprobe"), "ffprobe", "comes with ffmpeg"]);
  rows.push([has("npx"), "npx (renders with HyperFrames, downloaded on first use)", "comes with Node"]);
  const eng = pickEngine({});
  rows.push([eng !== "none", `voice engine: ${eng}`, "set ELEVENLABS_API_KEY or FISH_API_KEY, or install espeak-ng"]);
  for (const [ok, what, fix] of rows) console.log(`${ok ? "OK  " : "MISSING"} ${what}${ok ? "" : "  ->  " + fix}`);
  console.log(`keys seen: ELEVENLABS_API_KEY ${process.env.ELEVENLABS_API_KEY ? "yes" : "no"} · FISH_API_KEY ${process.env.FISH_API_KEY || process.env.FISH_AUDIO_API_KEY ? "yes" : "no"} (values never printed)`);
  if (rows.some((r) => !r[0])) process.exit(1);
}

// ---------- new ----------
const STARTERS = {
  cartoon: { voice: { engine: "auto", say: "Samantha", rate: 190 }, lines: [
    { say: "This little guy has one job.", scene: "hook", sfx: "click-soft-1" },
    { say: "Keep the whole town awake.", scene: "town" },
    { say: "But one morning, he forgot.", scene: "twist", sfx: "thud-1" }] },
  tech: { voice: { engine: "auto", say: "Samantha", rate: 195 }, lines: [
    { say: "Your phone does this ten thousand times a day.", scene: "hook", sfx: "click-soft-1" },
    { say: "Here is what actually happens.", scene: "explain" }] },
  doc: { voice: { engine: "auto", say: "Daniel", rate: 180 }, lines: [
    { say: "In 1928, a scientist left a dish out over the holidays.", scene: "hook" },
    { say: "When he came back, it had changed the world.", scene: "reveal", sfx: "notification-knock" }] },
  kids: { voice: { engine: "auto", say: "Samantha", rate: 180 }, lines: [
    { say: "Did you know an octopus has three hearts?", scene: "hook", sfx: "boing-1" },
    { say: "Let's count them together!", scene: "count", sfx: "click-soft-1" }] },
  ricks: { voice: { engine: "auto", say: "Daniel", rate: 200 }, lines: [
    { say: "In 1859, America and Britain nearly went to war over one pig.", scene: "hook", sfx: "thud-1" },
    { say: "Both countries claimed the same small island.", scene: "island", sfx: "click-soft-1" },
    { say: "One morning, an American farmer caught a British company's pig eating his potatoes.", scene: "potatoes" },
    { say: "So he shot it.", scene: "shot", sfx: "thud-1" },
    { say: "He offered ten dollars. The British wanted one hundred.", scene: "money", sfx: "notification-knock" },
    { say: "America sent soldiers. Britain sent three warships.", scene: "armies", sfx: "whoosh-swipe-1" },
    { say: "By August, four hundred and sixty one Americans faced over two thousand British troops.", scene: "standoff" },
    { say: "Then the British admiral refused to start a war over a pig.", scene: "admiral", sfx: "boing-1" },
    { say: "So both armies stayed. For twelve years.", scene: "stayed" },
    { say: "The only casualty was the pig.", scene: "casualty", sfx: "notification-knock" },
    { say: "And park rangers there still raise the British flag.", scene: "flag", sfx: "click-soft-1" }] },
};
STARTERS.toon3d = STARTERS.ricks;
STARTERS.roblox = { voice: { engine: "auto", say: "Daniel", rate: 215, elevenlabs: "TX3LPaxmHKxFdv7VOQHJ", speed: 1.1 }, lines: [
    { say: "In this world, the number on your chest shows how many of your friends are fake.", scene: "hook", sfx: "click-soft-1" },
    { say: "Mia has two. Pretty normal.", scene: "mia" },
    { say: "Jake has forty one. He has no idea.", scene: "jake", sfx: "boing-1" },
    { say: "But this morning, Noah woke up with a zero.", scene: "wake", sfx: "notification-knock" },
    { say: "Zero fake friends. Not a single one.", scene: "cheer", sfx: "click-soft-1" },
    { say: "He ran to school to show everyone.", scene: "run", sfx: "whoosh-swipe-1" },
    { say: "Nobody even looked at him.", scene: "nobody" },
    { say: "He waved at the kids by the lockers. They walked away.", scene: "lockers" },
    { say: "That's when Noah got it.", scene: "realize" },
    { say: "To have fake friends, you need friends first.", scene: "punch", sfx: "thud-1" },
    { say: "The next day, a new kid sat next to him.", scene: "newkid" },
    { say: "And his number went up to one.", scene: "one", sfx: "notification-knock" }] };
STARTERS.blocky = STARTERS.roblox;
STARTERS.toon2d = { voice: { engine: "auto", say: "Daniel", rate: 210, elevenlabs: "TX3LPaxmHKxFdv7VOQHJ", speed: 1.1 }, capmode: "word", lines: [
    { say: "You can now make viral 2D toon reels from one line.", scene: "hook" },
    { say: "Speed lines. Smears. Impact frames.", scene: "fx", sfx: "whoosh-fast-2" },
    { say: "Your own agent, who finishes the boring stuff in one hit.", scene: "kill" },
    { say: "It writes the script, records the voice and times every hit to the word.", scene: "how" },
    { say: "And it's free.", scene: "end" }],
  // word-timed hits: combos (kill-*, impact, powerup) expand into whip + hit + boom layers, see SFX_COMBO
  sfx: [{ at: "toon", name: "powerup", gain: -6 }, { at: "smears", name: "slash", gain: -8 }, { at: "impact", name: "impact", gain: -5 },
    { at: "finishes", name: "kill-katana", gain: -4 }, { at: "script", name: "click-soft-1" }, { at: "voice", name: "click-soft-1" }, { at: "word", name: "impact", gain: -8 },
    { at: "free", name: "impact", gain: -4 }, { at: "free", name: "stamp", gain: -6 }] };
STARTERS.impact = STARTERS.toon2d;
STARTERS.paper2d = { voice: { engine: "auto", say: "Samantha", rate: 200, speed: 1.1 }, capmode: "word", lines: [
    { say: "Your iPhone can read any screen out loud, for free.", scene: "hook" },
    { say: "Open Settings, Accessibility, then Spoken Content.", scene: "steps" },
    { say: "Turn on Speak Screen.", scene: "toggle", sfx: "click-soft-1" },
    { say: "Now swipe down from the top with two fingers, on any page.", scene: "swipe", sfx: "whoosh-fast-1" },
    { say: "And it reads the whole thing to you.", scene: "payoff", sfx: "notification-knock" }] };
STARTERS.paper = STARTERS.paper2d;
STARTERS.motion = { voice: { engine: "auto", say: "Samantha", rate: 195, elevenlabs: "nPczCjzI2devNBz1zQrb", speed: 1.05 }, overlap: 0.4,
  emph: ["sentence", "roll", "space", "word", "pastel", "free"], box: ["data", "free"], lines: [
    { say: "You can now make motion reels like this from one sentence.", scene: "hook" },
    { say: "Clean data stories, with numbers that roll.", scene: "data" },
    { say: "Tilted 3D cards that float in space.", scene: "cards" },
    { say: "Captions that land word by word.", scene: "words" },
    { say: "A floating video player on soft pastel.", scene: "player" },
    { say: "No After Effects. And it's free.", scene: "end" }],
  sfx: [{ at: "sentence", name: "typing-short", gain: -12 }, { at: "roll", name: "tap-1", gain: -10 }, { at: "tilted", name: "whoosh-air-2", gain: -10 },
    { at: "float", name: "click-soft-1", gain: -12 }, { at: "word", name: "click-soft-1", gain: -12 }, { at: "floating", name: "click-soft-1", gain: -12 }, { at: "free", name: "notification-knock", gain: -8 }] };
STARTERS.ui = STARTERS.motion; STARTERS.infographic = STARTERS.motion;
function newReel(slug) {
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) die("slug must be lowercase letters, numbers and dashes");
  const style = flag("style", "cartoon");
  if (!STARTERS[style]) die("style must be one of " + Object.keys(STARTERS).join(", "));
  const d = path.resolve("reels", slug);
  if (fs.existsSync(d)) die(`${d} already exists`);
  fs.mkdirSync(d, { recursive: true });
  const st = STARTERS[style];
  writeJSON(path.join(d, "reel.json"), {
    title: slug.replace(/-/g, " "), style, voice: st.voice, captions: true, tail: 1.0, gap: 0.12, ...(st.capmode ? { capmode: st.capmode } : {}),
    ...(st.overlap ? { overlap: st.overlap } : {}), ...(st.emph ? { emph: st.emph } : {}), ...(st.box ? { box: st.box } : {}),
    lines: st.lines, sfx: st.sfx || [], music: null, coverAt: 0.6,
    caption: "Write the Instagram caption here. First line = the hook.", hashtags: ["#animation", "#reels"],
  });
  const ids = [...new Set(st.lines.map((l) => l.scene))];
  if (STYLE3D[style]) {
    const starter = path.join(style3dDir(style), "..", "starter", "story.js");
    fs.copyFileSync(starter, path.join(d, "story.js"));
    console.log(`created ${d}\n  edit reel.json (lines) and story.js (places + one R.shot per scene id), then: node reel.mjs all ${path.relative(process.cwd(), d)}`);
    return;
  }
  if (STYLE2D[style]) {
    const starter = path.join(style2dDir(style), "..", "starter", STYLE2D[style][2]);
    fs.copyFileSync(starter, path.join(d, "scenes.js"));
    const kitVar = STYLE2D[style][1] === "motion" ? "M.* for the motion kit" : "T.* for the toon kit";
    console.log(`created ${d}\n  edit reel.json (lines) and scenes.js (one SC["id"] per scene, ${kitVar}), then: node reel.mjs all ${path.relative(process.cwd(), d)}`);
    return;
  }
  fs.writeFileSync(path.join(d, "scenes.js"), `// One function per scene id in reel.json. ({ cam, scene, s, e, lines }) -> add things to cam, animate them on tl.
// s/e = scene start/end in seconds. W("word", s) = when that word is spoken. Helpers: see the kit reference in the skill.
${ids.map((id) => `SC["${id}"] = ({ cam, s, e }) => {
  const t = K.add(cam, \`<div class="center title" style="top:520px">${id}</div>\`);
  K.pop(t, s + 0.1);
  K.float(t, s + 0.6, e);
};`).join("\n\n")}
`);
  console.log(`created ${d}\n  edit reel.json (lines) and scenes.js (visuals), then: node reel.mjs all ${path.relative(process.cwd(), d)}`);
}

// ---------- voice ----------
async function ttsLine(engine, reel, text, outWav, tmp) {
  const v = reel.voice || {};
  if (engine === "elevenlabs") {
    const id = v.elevenlabs || process.env.ELEVENLABS_VOICE_ID || "JBFqnCBsd6RMkjVDRZzb";
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${id}/with-timestamps?output_format=mp3_44100_128`, {
      method: "POST", headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ text, model_id: v.model || "eleven_multilingual_v2", voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.3, ...(v.speed ? { speed: v.speed } : {}) } }),
    });
    if (!r.ok) die(`ElevenLabs ${r.status}: ${(await r.text()).slice(0, 300)} (check your key and credits)`);
    const j = await r.json();
    const mp3 = path.join(tmp, "el.mp3"); fs.writeFileSync(mp3, Buffer.from(j.audio_base64, "base64"));
    must("ffmpeg", ["-y", "-v", "error", "-i", mp3, "-ar", SR, "-ac", "1", outWav], "decode");
    return alignToWords(j.alignment || j.normalized_alignment);
  }
  const raw = path.join(tmp, "raw");
  if (engine === "fish") {
    const headers = { Authorization: `Bearer ${process.env.FISH_API_KEY || process.env.FISH_AUDIO_API_KEY}`, "Content-Type": "application/json", model: v.fishModel || "s1" };
    const body = { text, format: "wav", latency: "normal", ...(v.speed ? { prosody: { speed: Math.min(1.3, Math.max(0.7, +v.speed)), volume: 0 } } : {}) };
    const ref = v.fish || process.env.FISH_VOICE_ID; if (ref) body.reference_id = ref;
    const r = await fetch("https://api.fish.audio/v1/tts", { method: "POST", headers, body: JSON.stringify(body) });
    if (!r.ok) die(`Fish Audio ${r.status}: ${(await r.text()).slice(0, 300)} (check your key and credits)`);
    fs.writeFileSync(raw + ".wav", Buffer.from(await r.arrayBuffer()));
  } else if (engine === "say") {
    must("say", ["-v", v.say || "Samantha", "-r", String(v.rate || 190), "-o", raw + ".aiff", text], "macOS say");
    must("ffmpeg", ["-y", "-v", "error", "-i", raw + ".aiff", raw + ".wav"], "convert say output");
  } else if (engine === "espeak") {
    must(has("espeak-ng") ? "espeak-ng" : "espeak", ["-s", String(v.rate || 165), "-w", raw + ".wav", text], "espeak");
  } else if (engine === "windows") {
    const ps = `Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; $s.Rate = 1; $s.SetOutputToWaveFile('${raw}.wav'); $s.Speak(@'\n${text}\n'@); $s.Dispose()`;
    must("powershell", ["-NoProfile", "-Command", ps], "Windows speech");
  } else die("no voice engine: set ELEVENLABS_API_KEY or FISH_API_KEY, or use a Mac / install espeak-ng");
  // trim the silence the engine leaves around the line, then estimate word times inside it
  must("ffmpeg", ["-y", "-v", "error", "-i", raw + ".wav", "-af",
    "silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.06,areverse",
    "-ar", SR, "-ac", "1", outWav], "trim");
  return estimateWords(text, dur(outWav));
}

// ElevenLabs gives a time per character: turn it into [word, start, end]
function alignToWords(a) {
  const out = []; let cur = "", st = null, en = 0;
  a.characters.forEach((ch, i) => {
    if (/\s/.test(ch)) { if (cur) out.push([cur, st, en]); cur = ""; st = null; return; }
    if (st === null) st = a.character_start_times_seconds[i];
    cur += ch; en = a.character_end_times_seconds[i];
  });
  if (cur) out.push([cur, st, en]);
  return out;
}
// no timestamps from the engine: share the line's length out by letters, with a little extra for pauses at punctuation
function estimateWords(text, total) {
  const ws = text.trim().split(/\s+/);
  const wt = ws.map((w) => { const letters = w.replace(/[^\p{L}\p{N}]/gu, "").length; const digits = (w.match(/\d/g) || []).length; return { sp: letters + 2 + digits * 2, pause: /[.!?]$/.test(w) ? 4 : /[,;:]$/.test(w) ? 2.5 : 0 }; });
  const sum = wt.reduce((a, b) => a + b.sp + b.pause, 0) - wt[wt.length - 1].pause;
  let t = 0; const k = total / sum;
  return ws.map((w, i) => { const s = t; t += wt[i].sp * k; const e = t; t += wt[i].pause * k; return [w, +s.toFixed(3), +e.toFixed(3)]; });
}

async function voice(d) {
  const reel = loadReel(d), engine = pickEngine(reel);
  if (!reel.lines || !reel.lines.length) die("reel.json has no lines");
  const vo = path.join(d, "vo"); fs.rmSync(vo, { recursive: true, force: true }); fs.mkdirSync(vo, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "vr-"));
  console.log(`voice engine: ${engine}`);
  const words = [], lines = [], list = []; let t = 0;
  const gap = reel.gap ?? 0.12;
  for (let i = 0; i < reel.lines.length; i++) {
    const L = reel.lines[i], f = path.join(vo, `${String(i).padStart(2, "0")}.wav`);
    const ws = await ttsLine(engine, reel, L.say, f, tmp);
    const len = dur(f);
    ws.forEach(([w, s, e]) => words.push([w, +(t + s).toFixed(3), +(t + e).toFixed(3), i]));
    lines.push({ i, s: +t.toFixed(3), e: +(t + len).toFixed(3) });
    list.push(f);
    const g = L.pause ?? gap; t += len;
    if (i < reel.lines.length - 1 && g > 0) {
      const gf = path.join(vo, `gap-${i}.wav`);
      must("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", `anullsrc=r=${SR}:cl=mono`, "-t", String(g), gf], "gap"); list.push(gf); t += g;
    }
    process.stdout.write(`  line ${i + 1}/${reel.lines.length} ${len.toFixed(2)} s\n`);
  }
  const concat = path.join(tmp, "list.txt"); fs.writeFileSync(concat, list.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join("\n"));
  must("ffmpeg", ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", concat, "-ar", SR, "-ac", "1", path.join(d, "vo.wav")], "join voice");
  const total = dur(path.join(d, "vo.wav"));
  writeJSON(path.join(d, "words.json"), words);
  writeJSON(path.join(d, "timing.json"), { engine, voEnd: +total.toFixed(3), D: +(total + (reel.tail ?? 1.0)).toFixed(2), lines });
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`vo.wav ${total.toFixed(2)} s, ${words.length} words -> words.json, timing.json`);
}

// ---------- sound effects (synthesised, original, short: no sustained high tones) ----------
function wav(file, samples) {
  const n = samples.length, b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVE", 8); b.write("fmt ", 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40);
  let peak = 1e-9; for (const s of samples) peak = Math.max(peak, Math.abs(s));
  const g = 0.89 / peak; for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i] * g)) * 32767), 44 + i * 2);
  fs.writeFileSync(file, b);
}
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1; }
const SFX = {
  whoosh(len = 0.5, seed = 1) { const n = Math.floor(SR * len), r = rng(seed), o = new Float32Array(n); let lp = 0, lp2 = 0;
    for (let i = 0; i < n; i++) { const x = i / n, env = Math.sin(Math.PI * Math.pow(x, 0.7)) ** 2, c = 0.02 + 0.25 * Math.sin(Math.PI * x); lp += c * (r() - lp); lp2 += c * (lp - lp2); o[i] = (lp - lp2 * 0.6) * env; } return o; },
  swish() { return SFX.whoosh(0.26, 7); },
  pop() { return SFX.knock(640, 0.012); }, // old name: now a soft woody click (bubbly pops are banned)
  knock(f = 640, tau = 0.012) { const n = Math.floor(SR * 0.06), r = rng(4), o = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i / SR; o[i] = (Math.sin(2 * Math.PI * f * t) * Math.exp(-t / tau) + 0.6 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t / (tau / 3.2)) + r() * 0.35 * Math.exp(-t / 0.0015)) * Math.min(1, i / 20); } return o; },
  click() { const n = Math.floor(SR * 0.04), r = rng(3), o = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i / n; o[i] = (r() * 0.5 + Math.sin((2 * Math.PI * 1800 * i) / SR)) * Math.exp(-x * 14); } return o; },
  thud() { const n = Math.floor(SR * 0.4), r = rng(5), o = new Float32Array(n); let ph = 0;
    for (let i = 0; i < n; i++) { const x = i / n, f = 95 * Math.pow(0.45, x); ph += (2 * Math.PI * f) / SR; o[i] = Math.sin(ph) * Math.exp(-x * 5) + r() * Math.exp(-x * 40) * 0.4; } return o; },
  ding() { const n = Math.floor(SR * 0.24), o = new Float32Array(n), a = SFX.knock(520, 0.028), b = SFX.knock(690, 0.028), at = Math.floor(SR * 0.11); // two knocks, no chime
    for (let i = 0; i < a.length; i++) { o[i] += a[i]; if (at + i < n) o[at + i] += b[i]; } return o; },
  boing() { const n = Math.floor(SR * 0.45), o = new Float32Array(n); let ph = 0;
    for (let i = 0; i < n; i++) { const x = i / n, f = 180 + 220 * x + 40 * Math.sin(x * 60); ph += (2 * Math.PI * f) / SR; o[i] = Math.sin(ph) * Math.exp(-x * 4) * Math.min(1, i / 80); } return o; },
  riser() { return SFX.whoosh(1.0, 9); }, // old name: a noise swell now (no rising tones)
  type() { const n = Math.floor(SR * 0.5), o = new Float32Array(n), c = SFX.click();
    [0, 0.09, 0.16, 0.27, 0.35].forEach((t, k) => { const at = Math.floor(t * SR); for (let i = 0; i < c.length && at + i < n; i++) o[at + i] += c[i] * (0.6 + 0.4 * (k % 2)); }); return o; },
};
// impact sounds for the 2D toon styles (all synthesised here: short, no sustained high tones)
const tanh = Math.tanh;
Object.assign(SFX, {
  whip() { const n = Math.floor(SR * 0.24), r = rng(11), o = new Float32Array(n); let lp = 0, hp = 0;
    for (let i = 0; i < n; i++) { const x = i / n, env = Math.pow(Math.sin(Math.PI * Math.pow(x, 0.45)), 2), c = 0.08 + 0.5 * x; lp += c * (r() - lp); hp = lp - hp * 0.2; o[i] = hp * env * 1.6; } return o; },
  slash() { const n = Math.floor(SR * 0.32), r = rng(13), o = new Float32Array(n); let lp = 0;
    for (let i = 0; i < n; i++) { const t = i / SR, x = i / n; lp += 0.55 * (r() - lp); const ring = (Math.sin(2 * Math.PI * 2650 * t) + 0.7 * Math.sin(2 * Math.PI * 3890 * t) + 0.4 * Math.sin(2 * Math.PI * 5230 * t)) * Math.exp(-x * 16) * 0.35;
      o[i] = ((r() - lp) * Math.exp(-x * 9) + ring) * Math.min(1, i / 40); } return o; },
  hit() { const n = Math.floor(SR * 0.3), r = rng(17), o = new Float32Array(n); let ph = 0, lp = 0;
    for (let i = 0; i < n; i++) { const x = i / n, f = 140 * Math.pow(0.35, x); ph += (2 * Math.PI * f) / SR; lp += 0.3 * (r() - lp); o[i] = tanh(2.4 * (Math.sin(ph) * Math.exp(-x * 7) + lp * Math.exp(-x * 30) * 1.2)); } return o; },
  boom() { const n = Math.floor(SR * 1.1), r = rng(19), o = new Float32Array(n); let ph = 0, lp = 0, lp2 = 0;
    for (let i = 0; i < n; i++) { const x = i / n, f = 30 + 90 * Math.pow(0.08, x); ph += (2 * Math.PI * f) / SR; lp += 0.02 * (r() - lp); lp2 += 0.2 * (r() - lp2);
      o[i] = tanh(1.8 * (Math.sin(ph) * Math.exp(-x * 3.2) + lp * 9 * Math.exp(-x * 2.5) + lp2 * Math.exp(-x * 40) * 0.8)); } return o; },
  charge() { const n = Math.floor(SR * 1.2), r = rng(23), o = new Float32Array(n); let ph = 0, lp = 0;
    for (let i = 0; i < n; i++) { const x = i / n, f = 55 + 120 * x * x; ph += (2 * Math.PI * f) / SR; lp += (0.01 + 0.06 * x) * (r() - lp);
      const crackle = r() > 0.9985 - 0.004 * x ? r() * 0.8 : 0; o[i] = (Math.sin(ph) * 0.5 + Math.sin(ph * 2.01) * 0.2 + lp * 6 + crackle) * Math.pow(x, 1.4) * Math.min(1, (n - i) / 300); } return o; },
  shatter() { const n = Math.floor(SR * 0.8), r = rng(29), o = new Float32Array(n); let hp = 0, prev = 0;
    for (let i = 0; i < n; i++) { const x = i / n, nz = r(); hp = nz - prev; prev = nz; o[i] = hp * Math.exp(-x * 7) * 0.6; }
    for (let k = 0; k < 22; k++) { const at = Math.floor((Math.abs(r()) * 0.55) * SR), f = 2200 + Math.abs(r()) * 2600, len = Math.floor(SR * 0.04);
      for (let j = 0; j < len && at + j < n; j++) o[at + j] += Math.sin((2 * Math.PI * f * j) / SR) * Math.exp(-j / (len / 5)) * 0.35; } return o; },
  zap() { const n = Math.floor(SR * 0.7), r = rng(31), o = new Float32Array(n); let ph = 0;
    for (let i = 0; i < n; i++) { const x = i / n, f = 420 * Math.pow(0.4, x) + 30 * Math.sin(i / 90); ph += (2 * Math.PI * f) / SR; const saw = (ph / Math.PI) % 2 - 1;
      o[i] = tanh(1.6 * (saw * 0.5 + r() * 0.35)) * Math.exp(-x * 3) * Math.min(1, i / 200); } return o; },
  stamp() { const n = Math.floor(SR * 0.22), r = rng(37), o = new Float32Array(n); let ph = 0;
    for (let i = 0; i < n; i++) { const x = i / n, f = 210 * Math.pow(0.5, x); ph += (2 * Math.PI * f) / SR; o[i] = Math.sin(ph) * Math.exp(-x * 10) + r() * Math.exp(-x * 60) * 0.7; } return o; },
});
// layered recipes: one name in reel.json, several sounds around the hit (offset seconds, gain dB)
const SFX_COMBO = {
  impact: [["hit", 0, 0], ["boom", 0, -3]],
  "kill-katana": [["whip", -0.45, -4], ["whip", -0.2, -2], ["slash", -0.02, 0], ["boom", 0, -1], ["shatter", 0.04, -8]],
  "kill-ko": [["whip", -0.28, -3], ["hit", 0, 0], ["boom", 0, -2], ["whip", 0.1, -8]],
  "kill-dropkick": [["whip", -0.42, -3], ["hit", 0, 0], ["boom", 0, -1], ["shatter", 0.03, -5]],
  "kill-stomp": [["whip", -0.5, -4], ["boom", 0, 0], ["hit", 0, -2], ["thud", 0.05, -4]],
  "kill-beam": [["charge", -1.0, -4], ["zap", -0.04, -2], ["boom", 0, 0]],
  powerup: [["charge", -1.2, -3], ["hit", 0, 0], ["boom", 0, 0]],
};
// The free SFX pack: <repo>/sfx/<folder>/<name>.wav, 60 sounds, all synthesised by us, CC0. Used by default.
// Set REEL_SFX_PACK to another folder of <folder>/<name>.wav files to use your own, or "sfxPack": false in reel.json for the code sounds above.
const PACK_DIR = process.env.REEL_SFX_PACK || path.join(HERE, "..", "..", "..", "sfx");
// old names -> pack sounds (no bubbly pops, no chimes, no risers)
const PACK_ALIAS = { pop: "click-soft-1", click: "click-soft-2", ding: "notification-knock", swish: "whoosh-swipe-1", whoosh: "whoosh-fast-1",
  thud: "thud-1", boing: "boing-1", type: "typing-short", riser: "whoosh-slow-1" };
function packIndex() {
  const m = {}; if (!fs.existsSync(PACK_DIR)) return m;
  for (const dir of fs.readdirSync(PACK_DIR)) { const p = path.join(PACK_DIR, dir); if (!fs.statSync(p).isDirectory()) continue;
    for (const f of fs.readdirSync(p)) if (f.endsWith(".wav")) m[f.slice(0, -4)] = path.join(p, f); }
  return m;
}
function sfxList() {
  const pack = packIndex(), by = {};
  for (const [k, f] of Object.entries(pack)) (by[path.basename(path.dirname(f))] ||= []).push(k);
  if (!Object.keys(by).length) console.log(`no SFX pack at ${PACK_DIR} (using the code sounds)`);
  for (const [dir, names] of Object.entries(by)) console.log(`${dir}/  ${names.sort().join("  ")}`);
  console.log(`old names: ${Object.entries(PACK_ALIAS).map(([a, b]) => `${a}->${b}`).join("  ")}`);
  console.log(`code sounds: ${Object.keys(SFX).join("  ")}\ncombos: ${Object.keys(SFX_COMBO).join("  ")}`);
}
function makeSfx(dir) {
  fs.mkdirSync(dir, { recursive: true });
  for (const [k, fn] of Object.entries(SFX)) { const f = path.join(dir, k + ".wav"); if (!fs.existsSync(f)) wav(f, fn()); }
}

// ---------- mix ----------
function wordTime(words, at, after = 0) {
  if (typeof at === "number") return at;
  const q = String(at).toLowerCase().replace(/[^a-z0-9'%$.-]/g, "");
  const w = words.find(([x, t]) => t >= after - 0.001 && x.toLowerCase().replace(/[^a-z0-9'%$.-]/g, "").startsWith(q));
  if (!w) die(`sfx: no spoken word starting with "${at}"`); return w[1];
}
function sceneList(reel, timing, words) {
  const out = [];
  reel.lines.forEach((L, i) => {
    const id = L.scene || `s${i}`;
    const prev = out[out.length - 1];
    if (prev && prev.id === id) { prev.lines.push(L.say); return; }
    if (out.some((s) => s.id === id)) die(`scene "${id}" comes back later: give the later part its own scene id`);
    const firstWord = words.find((w) => w[3] === i);
    out.push({ id, s: out.length ? +Math.max(0, (firstWord ? firstWord[1] : timing.lines[i].s) - 0.05).toFixed(3) : 0, lines: [L.say], line: i });
  });
  out.forEach((s, k) => (s.e = k + 1 < out.length ? out[k + 1].s : timing.D));
  return out;
}
function loudnorm(input, output, extraIn = []) {
  const p1 = run("ffmpeg", ["-hide_banner", "-i", input, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"]);
  const m = (p1.err.match(/\{[\s\S]*?\}/g) || []).pop();
  const j = m ? JSON.parse(m) : null;
  const af = j ? `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true` : "loudnorm=I=-14:TP=-1.5:LRA=11";
  must("ffmpeg", ["-y", "-v", "error", "-i", input, "-af", af + ",aresample=48000", "-ac", "2", output], "loudness");
}
function mix(d) {
  const reel = loadReel(d), timing = readJSON(path.join(d, "timing.json")), words = readJSON(path.join(d, "words.json"));
  const sfxDir = path.join(d, "sfx"); makeSfx(sfxDir);
  const cues = [];
  const scenes = sceneList(reel, timing, words);
  if (reel.autoWhoosh !== false) scenes.slice(1).forEach((s) => cues.push({ name: "swish", t: s.s - 0.12, gain: -14 }));
  reel.lines.forEach((L, i) => { [].concat(L.sfx || []).forEach((n) => cues.push({ name: n, t: timing.lines[i].s - 0.02, gain: -9 })); });
  (reel.sfx || []).forEach((c) => cues.push({ name: c.name, t: wordTime(words, c.at, c.after || 0) + (c.offset || 0), gain: c.gain ?? -9 }));
  for (let i = cues.length - 1; i >= 0; i--) { const c = cues[i], combo = SFX_COMBO[c.name]; if (combo) cues.splice(i, 1, ...combo.map(([name, dt, g]) => ({ name, t: c.t + dt, gain: c.gain + g }))); }
  const pack = reel.sfxPack === false ? {} : packIndex();
  for (const c of cues) {
    const nm = String(c.name).split("/").pop();
    c.file = pack[nm] || pack[PACK_ALIAS[nm]] || (SFX[nm] ? path.join(sfxDir, nm + ".wav") : null);
    if (!c.file) die(`unknown sfx "${c.name}". Run "node reel.mjs sfx" for the list.`);
  }
  const D = timing.D, args = ["-y", "-v", "error", "-i", path.join(d, "vo.wav")];
  const parts = [`[0]apad=whole_dur=${D},atrim=0:${D}[vo]`]; let ins = 1;
  const labels = ["[vo]"];
  cues.forEach((c, k) => { args.push("-i", c.file); const ms = Math.max(0, Math.round(c.t * 1000)); parts.push(`[${ins}]adelay=${ms}|${ms},volume=${c.gain}dB[c${k}]`); labels.push(`[c${k}]`); ins++; });
  let bus = `${labels.join("")}amix=inputs=${labels.length}:normalize=0:duration=first[pre]`;
  parts.push(bus);
  let last = "[pre]";
  if (reel.music && reel.music.path) {
    const mp = path.resolve(d, reel.music.path); if (!fs.existsSync(mp)) die(`music file not found: ${mp}`);
    args.push("-stream_loop", "-1", "-i", mp);
    parts.push(`[${ins}]atrim=0:${D},afade=t=out:st=${Math.max(0, D - 1.2)}:d=1.2,volume=${reel.music.gain ?? -18}dB,aformat=channel_layouts=mono[mu]`, `[pre]asplit[pa][pb]`, `[mu][pa]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=300[duck]`, `[pb][duck]amix=inputs=2:normalize=0:duration=first[pm]`);
    last = "[pm]";
  }
  const pre = path.join(d, "vo", "premix.wav");
  must("ffmpeg", [...args, "-filter_complex", parts.join(";"), "-map", last, "-ar", SR, path.join(pre)], "mix");
  loudnorm(pre, path.join(d, "mix.wav"));
  console.log(`mix.wav ${D} s: voice + ${cues.length} sfx${reel.music ? " + music" : ""}, mastered to -14 LUFS`);
}

// ---------- build ----------
function build(d) {
  const reel = loadReel(d), timing = readJSON(path.join(d, "timing.json")), words = readJSON(path.join(d, "words.json"));
  if (STYLE3D[reel.style]) return build3d(d, reel, timing, words);
  if (!fs.existsSync(path.join(d, "scenes.js"))) die("scenes.js missing");
  const kit = path.join(d, "_kit"); fs.rmSync(kit, { recursive: true, force: true });
  fs.cpSync(TEMPLATE, kit, { recursive: true });
  const style = reel.style || "cartoon", D = timing.D;
  const s2d = STYLE2D[style] ? style2dDir(style) : null, kitName = s2d ? STYLE2D[style][1] : "";
  if (s2d) fs.cpSync(s2d, path.join(kit, "style"), { recursive: true });
  const scenes = sceneList(reel, timing, words);
  // these ids are taken by the page itself (captions, end overlay); a scene with one of them would break the captions
  for (const s of scenes) if (["root", "caps", "capclip", "finish", "finclip"].includes(s.id)) die(`scene id "${s.id}" is reserved: rename it in reel.json and scenes.js`);
  const src = fs.readFileSync(path.join(d, "scenes.js"), "utf8");
  for (const s of scenes) if (!src.includes(`SC["${s.id}"]`) && !src.includes(`SC.${s.id} `) && !src.includes(`SC.${s.id}=`)) console.warn(`WARN scenes.js has no SC["${s.id}"]`);
  for (const s of scenes) if (s.e - s.s > 6) console.warn(`WARN scene ${s.id} runs ${(s.e - s.s).toFixed(1)} s: split it or keep it moving (nothing should sit still over ~3 s)`);
  const vars = Object.entries(reel.theme || {}).map(([k, v]) => `--${k}:${v};`).join("");
  const bg = reel.background === false ? "" : `<div class="bg-${style}"></div>`;
  // "overlap": seconds each scene stays on under the next one, so transitions (e.g. the motion style's iris) have something to open over
  const ov = Math.max(0, Math.min(1, Number(reel.overlap) || 0));
  const clips = scenes.map((s, i) => `    <div id="${s.id}" class="clip" data-start="${s.s.toFixed(3)}" data-duration="${(Math.min(D, s.e + (i < scenes.length - 1 ? ov : 0)) - s.s).toFixed(3)}" data-track-index="${(i % 2) + 1}" style="position:absolute;inset:0"><div class="scene">${bg}<div class="cam"></div></div></div>`).join("\n");
  fs.writeFileSync(path.join(d, "index.html"), `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=1080, height=1920" />
  <title>${(reel.title || "reel").replace(/</g, "")}</title>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js"></script>
  <link rel="stylesheet" href="_kit/kit.css" />${s2d ? `\n  <link rel="stylesheet" href="_kit/style/${kitName}.css" />` : ""}
  <style>#root{${vars}}${reel.css || ""}</style>
</head>
<body>
  <div id="root" class="th-${style}" data-composition-id="main" data-start="0" data-duration="${D}" data-width="1080" data-height="1920" data-fps="30">
${clips}
    <div id="capclip" class="clip" data-start="0" data-duration="${D}" data-track-index="5" style="position:absolute;inset:0;z-index:50"><div id="caps"></div></div>
    <div id="finclip" class="clip" data-start="0" data-duration="${D}" data-track-index="6" style="position:absolute;inset:0;z-index:60"><div id="finish"></div></div>
  </div>
  <script>
    window.D = ${D};
    window.WORDS = ${JSON.stringify(words.map(([w, s, e]) => [w, s, e]))};
    window.SCENES = ${JSON.stringify(scenes.map(({ id, s, e, lines }) => ({ id, s, e, lines })))};
    window.CAPTIONS = ${reel.captions !== false};
    window.CAPMODE = "${reel.capmode || ""}";
    window.CAPOPTS = ${JSON.stringify({ emph: reel.emph || [], box: reel.box || [] })};
  </script>
  <script src="_kit/kit.js"></script>${s2d ? `\n  <script src="_kit/style/${kitName}.js"></script>` : ""}
  <script src="scenes.js"></script>
  <script src="_kit/runner.js"></script>
</body>
</html>
`);
  console.log(`index.html: ${scenes.length} scenes, ${D} s (${scenes.map((s) => `${s.id} ${s.s.toFixed(1)}`).join(" · ")})`);
  const lint = run("npx", ["-y", HF, "lint", d]);
  // structural hints (sub-compositions, "no <audio>": we add the audio with ffmpeg after rendering) are expected here
  const noise = /warning\(s\)|timeline_track_too_dense|nested_structure_needs_subcomposition|audio_file_without_element|skills out of date|skills update|^\s+Fix:/;
  const out = (lint.out + lint.err).split("\n").filter((l) => /error|⚠|✖/i.test(l) && !noise.test(l)).slice(0, 12).join("\n");
  console.log(lint.ok ? "lint: ok" + (out ? "\n" + out : "") : "lint problems:\n" + out);
}

// 3D styles: one WebGL canvas (three.js, drawn by the style's engine) under the same captions and timeline
const THREE_V = "0.169.0", POSTPRO_V = "6.39.5";
function build3d(d, reel, timing, words) {
  const style = reel.style, D = timing.D;
  // optional: "footage": "studio.mp4" in reel.json puts your own recorded video (e.g. from a game engine) under the captions instead of the 3D engine
  const footage = reel.footage ? String(reel.footage) : null;
  if (footage && !fs.existsSync(path.join(d, footage))) die(`footage file not found: ${footage} (put it in the reel folder)`);
  if (!footage && !fs.existsSync(path.join(d, "story.js"))) die("story.js missing (3D styles use story.js instead of scenes.js)");
  const kit = path.join(d, "_kit"); fs.rmSync(kit, { recursive: true, force: true }); fs.cpSync(TEMPLATE, kit, { recursive: true });
  const toon = path.join(d, "_toon"); fs.rmSync(toon, { recursive: true, force: true }); fs.cpSync(style3dDir(style), toon, { recursive: true });
  const scenes = sceneList(reel, timing, words);
  const src = footage ? "" : fs.readFileSync(path.join(d, "story.js"), "utf8");
  if (!footage) for (const s of scenes) if (!src.includes(`"${s.id}"`) && !src.includes(`'${s.id}'`)) console.warn(`WARN story.js has no R.shot("${s.id}", ...)`);
  const vars = Object.entries(reel.theme || {}).map(([k, v]) => `--${k}:${v};`).join("");
  const cdn = "https://cdn.jsdelivr.net/npm";
  fs.writeFileSync(path.join(d, "index.html"), `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=1080, height=1920" />
  <title>${(reel.title || "reel").replace(/</g, "")}</title>
  <script type="importmap">
    { "imports": { "three": "${cdn}/three@${THREE_V}/build/three.module.js", "three/addons/": "${cdn}/three@${THREE_V}/examples/jsm/", "postprocessing": "${cdn}/postprocessing@${POSTPRO_V}/build/index.js" } }
  </script>
  <script src="${cdn}/gsap@3.13.0/dist/gsap.min.js"></script>
  <link rel="stylesheet" href="_kit/kit.css" />
  <style>#toon{position:absolute;left:0;top:0;width:1080px;height:1920px;display:block}#toonflash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}#root{${vars}}${reel.css || ""}</style>
  <script>window.__hf = window.__hf || {}; window.__hf.buildReady = window.__hf.buildReady || {}; window.__hf.buildReady.toon = new Promise((r) => (window.__toonReady = r));</script>
</head>
<body>
  <div id="root" class="th-${style}" data-composition-id="main" data-start="0" data-duration="${D}" data-width="1080" data-height="1920" data-fps="30">
    ${footage ? `<video id="footage" class="clip" src="${footage.replace(/"/g, "")}" data-start="0" data-duration="${D}" data-track-index="1" muted playsinline style="position:absolute;left:0;top:0;width:1080px;height:1920px;object-fit:cover"></video>` : `<div id="world" class="clip" data-start="0" data-duration="${D}" data-track-index="1" style="position:absolute;inset:0"><canvas id="toon" width="1080" height="1920"></canvas><div id="toonflash"></div></div>`}
    <div id="capclip" class="clip" data-start="0" data-duration="${D}" data-track-index="5" style="position:absolute;inset:0;z-index:50"><div id="caps"></div></div>
    <div id="finclip" class="clip" data-start="0" data-duration="${D}" data-track-index="6" style="position:absolute;inset:0;z-index:60"><div id="finish"></div></div>
  </div>
  <script>
    window.D = ${D};
    window.WORDS = ${JSON.stringify(words.map(([w, s, e]) => [w, s, e]))};
    window.SCENES = ${JSON.stringify(scenes.map(({ id, s, e, lines }) => ({ id, s, e, lines })))};
    window.CAPTIONS = ${reel.captions !== false};
    window.CAPMODE = "${reel.capmode || "word"}";
  </script>
  <script src="_kit/kit.js"></script>
  <script src="_kit/runner.js"></script>
  ${footage ? "<script>window.__toonReady && window.__toonReady();</script>" : `<script type="module">
    import { start } from "./_toon/engine.js";
    // a mistake in story.js shows up as a red message and stops the render, instead of a silent hang
    const fail = (e) => { console.error("story.js failed:", e && e.stack || e); document.body.insertAdjacentHTML("beforeend", '<pre style="position:absolute;top:80px;left:40px;right:40px;z-index:99;color:#fff;background:#b00;font:28px monospace;white-space:pre-wrap;padding:20px">' + String(e && e.stack || e).replace(/</g, "&lt;") + "</pre>"); if (window.__toonReady) window.__toonReady(); };
    import("./story.js").then(() => start()).catch(fail);
  </script>`}
</body>
</html>
`);
  console.log(`index.html (3D, ${style}${footage ? ", footage " + footage : ""}): ${scenes.length} scenes, ${D} s (${scenes.map((s) => `${s.id} ${s.s.toFixed(1)}`).join(" · ")})`);
  const lint = run("npx", ["-y", HF, "lint", d]);
  const noise = /warning\(s\)|timeline_track_too_dense|nested_structure_needs_subcomposition|audio_file_without_element|skills out of date|skills update|^\s+Fix:/;
  const out = (lint.out + lint.err).split("\n").filter((l) => /error|⚠|✖/i.test(l) && !noise.test(l)).slice(0, 12).join("\n");
  console.log(lint.ok ? "lint: ok" + (out ? "\n" + out : "") : "lint problems:\n" + out);
}

// ---------- snap / render ----------
function snap(d) {
  const reel = loadReel(d), timing = readJSON(path.join(d, "timing.json")), words = readJSON(path.join(d, "words.json"));
  const at = (flag("at") || "").split(",").filter(Boolean).map(Number);
  // default: every scene 0.15 s after it starts (catches scenes that open empty) and at its middle
  const times = at.length ? at : sceneList(reel, timing, words).flatMap((s) => [+(s.s + 0.15).toFixed(2), +((s.s + s.e) / 2).toFixed(2)]);
  const outDir = path.join(d, "out", "snaps"); fs.mkdirSync(outDir, { recursive: true });
  fs.rmSync(outDir, { recursive: true, force: true });
  const r = run("npx", ["-y", HF, "snapshot", d, "-o", outDir, "--at", times.join(","), "--no-end"]);
  if (!r.ok) die("snapshot failed:\n" + (r.out + r.err).split("\n").slice(-12).join("\n"));
  const pngs = fs.readdirSync(outDir).filter((f) => f.endsWith(".png")).sort((a, b) => parseFloat(a.replace(/[^\d.]/g, "")) - parseFloat(b.replace(/[^\d.]/g, "")));
  const sheet = path.join(d, "out", "snaps.jpg"), cols = Math.min(4, pngs.length), rows = Math.ceil(pngs.length / cols);
  const list = path.join(outDir, "list.txt"); fs.writeFileSync(list, pngs.map((f) => `file '${path.join(outDir, f)}'`).join("\n"));
  run("ffmpeg", ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", list, "-vf", `scale=360:640,tile=${cols}x${rows}:padding=8:color=white`, "-frames:v", "1", sheet]);
  console.log(`${pngs.length} stills at ${times.join(", ")} s -> ${outDir}\nsheet: ${sheet}`);
}
function render(d) {
  const reel = loadReel(d), slug = path.basename(d), out = path.join(d, "out"); fs.mkdirSync(out, { recursive: true });
  if (!fs.existsSync(path.join(d, "mix.wav"))) die("mix.wav missing: run mix first");
  const silent = path.join(out, "_silent.mp4");
  const workers = flag("workers", "2");
  console.log(`rendering with ${HF}, ${workers} workers (first run downloads HyperFrames + a headless Chrome)...`);
  const t0 = Date.now();
  const r = run("npx", ["-y", HF, "render", d, "-o", silent, "-w", workers, "-f", "30"], { stdio: ["ignore", "pipe", "pipe"] });
  if (!r.ok || !fs.existsSync(silent)) die("render failed:\n" + (r.out + r.err).split("\n").slice(-20).join("\n"));
  const mp4 = path.join(out, `${slug}.mp4`);
  must("ffmpeg", ["-y", "-v", "error", "-i", silent, "-i", path.join(d, "mix.wav"), "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", mp4], "add audio");
  fs.rmSync(silent, { force: true });
  must("ffmpeg", ["-y", "-v", "error", "-ss", String(reel.coverAt ?? 0.6), "-i", mp4, "-frames:v", "1", "-q:v", "2", path.join(out, "cover.jpg")], "cover");
  const tags = (reel.hashtags || []).slice(0, 5).join(" ");
  fs.writeFileSync(path.join(out, "caption.txt"), `${(reel.caption || "").trim()}\n\n${tags}\n`.trimStart());
  console.log(`rendered in ${((Date.now() - t0) / 1000).toFixed(0)} s -> ${mp4}`);
}

// ---------- qa ----------
function qa(d) {
  const reel = loadReel(d), timing = readJSON(path.join(d, "timing.json")), slug = path.basename(d);
  const mp4 = path.join(d, "out", `${slug}.mp4`); if (!fs.existsSync(mp4)) die(`${mp4} missing: render first`);
  const res = []; const add = (ok, name, detail, level = "FAIL") => res.push({ result: ok ? "PASS" : level, name, detail });
  const pr = JSON.parse(must("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", mp4], "ffprobe").out);
  const v = pr.streams.find((s) => s.codec_type === "video"), a = pr.streams.find((s) => s.codec_type === "audio");
  const len = parseFloat(pr.format.duration);
  add(v && v.width === 1080 && v.height === 1920, "size 1080x1920", v ? `${v.width}x${v.height}` : "no video");
  const fps = v ? eval(v.r_frame_rate) : 0; add(Math.abs(fps - 30) < 0.5, "30 fps", fps.toFixed(2));
  add(!!a, "has audio", a ? `${a.codec_name} ${a.sample_rate} Hz` : "none");
  add(Math.abs(len - timing.D) < 0.25, "length matches the voice", `${len.toFixed(2)} s (expected ${timing.D})`);
  add(len >= 7 && len <= 90, "7-90 s long", `${len.toFixed(1)} s`, "WARN");
  const eb = run("ffmpeg", ["-hide_banner", "-nostats", "-i", mp4, "-filter_complex", "ebur128=peak=true", "-f", "null", "-"]).err;
  const I = parseFloat((eb.match(/I:\s+(-?[\d.]+) LUFS/g) || []).pop()?.match(/-?[\d.]+/)[0]);
  const TP = parseFloat((eb.match(/Peak:\s+(-?[\d.]+) dBFS/g) || []).pop()?.match(/-?[\d.]+/)[0]);
  add(I >= -16 && I <= -12, "loudness -14 LUFS (+/-2)", `${I} LUFS`);
  add(TP <= -0.9, "true peak below -1 dB", `${TP} dBFS`, "WARN");
  const bd = run("ffmpeg", ["-hide_banner", "-nostats", "-i", mp4, "-vf", "blackdetect=d=0.3:pix_th=0.08", "-an", "-f", "null", "-"]).err;
  const blacks = (bd.match(/black_start:[\d.]+/g) || []).length; add(blacks === 0, "no black frames", `${blacks} black stretch(es)`);
  const fd = run("ffmpeg", ["-hide_banner", "-nostats", "-i", mp4, "-vf", "freezedetect=n=0.002:d=2.5", "-an", "-f", "null", "-"]).err;
  const freezes = (fd.match(/freeze_start: ([\d.]+)/g) || []).map((x) => parseFloat(x.split(": ")[1]).toFixed(1));
  add(freezes.length === 0, "nothing frozen over 2.5 s", freezes.length ? `still at ${freezes.join(", ")} s` : "moving", "WARN");
  const sd = run("ffmpeg", ["-hide_banner", "-nostats", "-i", mp4, "-af", "silencedetect=n=-45dB:d=1.0", "-vn", "-f", "null", "-"]).err;
  const gaps = (sd.match(/silence_start: ([\d.]+)/g) || []).map((x) => parseFloat(x.split(": ")[1])).filter((t) => t < timing.voEnd - 0.2);
  add(gaps.length === 0, "no dead air over 1 s", gaps.length ? `silence at ${gaps.map((g) => g.toFixed(1)).join(", ")} s` : "tight", "WARN");
  const cap = path.join(d, "out", "caption.txt"); const ct = fs.existsSync(cap) ? fs.readFileSync(cap, "utf8") : "";
  add(ct.length > 0 && ct.length <= 2200, "caption under 2,200 characters", `${ct.length} chars`);
  add((ct.match(/#\w+/g) || []).length <= 5, "5 hashtags or fewer", `${(ct.match(/#\w+/g) || []).length}`, "WARN");
  const hook = timing.lines[0] ? timing.lines[0].e : 0; add(hook <= 3.5, "hook line spoken within 3.5 s", `${hook.toFixed(1)} s`, "WARN");
  // contact sheet: 12 frames, read it to judge the look
  const n = 12, step = len / n, sheet = path.join(d, "out", "contact.jpg");
  run("ffmpeg", ["-y", "-v", "error", "-i", mp4, "-vf", `fps=1/${step.toFixed(3)},scale=270:480,tile=6x2:padding=6:color=white`, "-frames:v", "1", sheet]);
  writeJSON(path.join(d, "out", "qa.json"), { file: mp4, seconds: +len.toFixed(2), checks: res });
  for (const r of res) console.log(`${r.result.padEnd(4)} ${r.name}: ${r.detail}`);
  console.log(`contact sheet: ${sheet}`);
  const fails = res.filter((r) => r.result === "FAIL").length;
  console.log(fails ? `QA: ${fails} FAIL` : "QA: PASS");
  if (fails) process.exitCode = 2;
}

// ---------- main ----------
const [cmd, arg] = process.argv.slice(2);
const T = { doctor, sfx: sfxList, new: () => newReel(arg), voice: () => voice(reelDir(arg)), mix: () => mix(reelDir(arg)), build: () => build(reelDir(arg)), snap: () => snap(reelDir(arg)), render: () => render(reelDir(arg)), qa: () => qa(reelDir(arg)),
  all: async () => { const d = reelDir(arg); await voice(d); mix(d); build(d); render(d); qa(d); } };
if (!T[cmd]) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 12).map((l) => l.replace(/^\/\/ ?/, "")).join("\n")); process.exit(cmd ? 1 : 0); }
await T[cmd]();
