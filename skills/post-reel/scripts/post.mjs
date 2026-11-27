#!/usr/bin/env node
// viral-reels post: get a finished reel onto Instagram through routes YOU control. Zero npm installs (Node 18+, ffprobe).
//
//   node post.mjs ready <reel out/ folder or .mp4> [--to ~/ReadyToPost] [--at "2026-12-01 18:00"]
//        -> a ready-to-post folder: reel.mp4, cover.jpg, caption.txt, POST.md (manual upload or the app's own scheduler)
//   node post.mjs check                         test IG_ACCESS_TOKEN / IG_USER_ID against the Graph API (token never printed)
//   node post.mjs publish <ready folder> [--dry-run]   upload + publish now through the Instagram Graph API
//   node post.mjs schedule <ready folder> --at "YYYY-MM-DD HH:MM"   add it to the local queue (queue.json next to the folder)
//   node post.mjs run-due [--to ~/ReadyToPost] [--dry-run]           publish everything in the queue whose time has come (run from cron)
//   node post.mjs queue [--to ~/ReadyToPost]                         list the queue
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const API_VERSION = process.env.IG_API_VERSION || "v23.0";
const die = (m) => { console.error("ERROR " + m); process.exit(1); };
const flag = (n, d) => { const i = process.argv.indexOf("--" + n); return i > 0 ? process.argv[i + 1] : d; };
const has = (n) => process.argv.includes("--" + n);
const home = (p) => p.replace(/^~(?=$|\/)/, os.homedir());
const ROOT = path.resolve(home(flag("to", process.env.READY_TO_POST_DIR || "~/ReadyToPost")));

for (const f of [".env", ".env.local"]) if (fs.existsSync(f)) for (const line of fs.readFileSync(f, "utf8").split("\n")) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}

function probe(mp4) {
  const r = spawnSync("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", mp4], { encoding: "utf8" });
  if (r.status !== 0) die("ffprobe could not read " + mp4);
  const j = JSON.parse(r.stdout), v = j.streams.find((s) => s.codec_type === "video"), a = j.streams.find((s) => s.codec_type === "audio");
  return { w: v?.width, h: v?.height, codec: v?.codec_name, audio: a?.codec_name, sec: parseFloat(j.format.duration), mb: +j.format.size / 1e6 };
}
function specCheck(mp4) {
  const p = probe(mp4), warn = [];
  if (!p.w || Math.abs(p.w / p.h - 9 / 16) > 0.01) warn.push(`not 9:16 (${p.w}x${p.h})`);
  if (p.codec !== "h264" && p.codec !== "hevc") warn.push(`video codec ${p.codec} (Instagram wants H.264 or HEVC)`);
  if (p.audio && p.audio !== "aac") warn.push(`audio codec ${p.audio} (Instagram wants AAC)`);
  if (p.sec < 3 || p.sec > 900) warn.push(`${p.sec.toFixed(1)} s (reels via the API: 3 s to 15 min)`);
  if (p.mb > 300) warn.push(`${p.mb.toFixed(0)} MB (keep it under 300 MB)`);
  return { p, warn };
}

// ---------- ready ----------
function ready(src) {
  if (!src) die("give the reel's out/ folder or an .mp4");
  src = path.resolve(home(src));
  let mp4 = src, dir = path.dirname(src);
  if (fs.statSync(src).isDirectory()) { dir = src; mp4 = fs.readdirSync(src).filter((f) => f.endsWith(".mp4") && !f.startsWith("_")).map((f) => path.join(src, f))[0]; }
  if (!mp4 || !fs.existsSync(mp4)) die("no .mp4 found in " + src);
  const slug = path.basename(mp4, ".mp4"), day = new Date().toISOString().slice(0, 10);
  const out = path.join(ROOT, `${day}_${slug}`); fs.mkdirSync(out, { recursive: true });
  fs.copyFileSync(mp4, path.join(out, "reel.mp4"));
  const cover = path.join(dir, "cover.jpg"); if (fs.existsSync(cover)) fs.copyFileSync(cover, path.join(out, "cover.jpg"));
  const capSrc = path.join(dir, "caption.txt"); const caption = fs.existsSync(capSrc) ? fs.readFileSync(capSrc, "utf8").trim() : "";
  fs.writeFileSync(path.join(out, "caption.txt"), caption + "\n");
  const { p, warn } = specCheck(mp4);
  const tags = (caption.match(/#\w+/g) || []).length;
  if (caption.length > 2200) warn.push(`caption is ${caption.length} characters (Instagram cuts at 2,200)`);
  if (tags > 30) warn.push(`${tags} hashtags (Instagram allows 30; 3-5 works better)`);
  const at = flag("at");
  fs.writeFileSync(path.join(out, "POST.md"), `# Ready to post: ${slug}
${at ? `\nPost at: **${at}**\n` : ""}
- reel.mp4: ${p.w}x${p.h}, ${p.sec.toFixed(1)} s, ${p.mb.toFixed(1)} MB
- cover.jpg: ${fs.existsSync(path.join(out, "cover.jpg")) ? "yes" : "none (pick a frame in the app)"}
- caption.txt: ${caption.length} characters, ${tags} hashtags
${warn.length ? "\n**Check first:** " + warn.join("; ") + "\n" : ""}
## Post it by hand (free, no setup)
1. AirDrop / send reel.mp4 and cover.jpg to your phone (or use instagram.com on a computer).
2. Instagram: + then Reel, pick reel.mp4. Leave the original audio on.
3. Cover: "Edit cover", then "Add from camera roll", pick cover.jpg.
4. Paste caption.txt into the caption.
5. To schedule it: "More options" (Advanced settings), then "Schedule this reel", pick the time. Or schedule it in Meta Business Suite (free, on desktop).

## Or publish it from here (Graph API, your own token)
node post.mjs publish "${out}"
`);
  console.log(`ready: ${out}${warn.length ? "\n  check: " + warn.join("; ") : ""}`);
  if (at) schedule(out, at);
  return out;
}

// ---------- Graph API ----------
function creds() {
  const token = process.env.IG_ACCESS_TOKEN, id = process.env.IG_USER_ID;
  if (!token) die("IG_ACCESS_TOKEN is not set. See the post-reel skill: 'Connect the Graph API'.");
  const host = process.env.IG_GRAPH_HOST || (token.startsWith("IG") ? "graph.instagram.com" : "graph.facebook.com");
  return { token, id, host };
}
async function api(c, method, p, params = {}) {
  const u = new URL(`https://${c.host}/${API_VERSION}/${p}`);
  const body = new URLSearchParams({ ...params, access_token: c.token });
  const r = method === "GET" ? await fetch(u + "?" + body) : await fetch(u, { method, body });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) die(`Graph API ${method} ${p}: ${j.error ? `${j.error.message} (code ${j.error.code}${j.error.error_subcode ? "/" + j.error.error_subcode : ""})` : r.status}`);
  return j;
}
async function check() {
  const c = creds();
  if (!c.id && c.host === "graph.instagram.com") { const me = await api(c, "GET", "me", { fields: "user_id,username" }); console.log(`token OK for @${me.username}. Set IG_USER_ID=${me.user_id}`); return; }
  if (!c.id) die("IG_USER_ID is not set (your Instagram professional account id)");
  const me = await api(c, "GET", c.id, { fields: "username" });
  console.log(`token OK: @${me.username} via ${c.host} ${API_VERSION}`);
}
async function publish(folder) {
  if (!folder) die("give a ready folder (made by: node post.mjs ready ...)");
  folder = path.resolve(home(folder));
  const mp4 = path.join(folder, "reel.mp4"); if (!fs.existsSync(mp4)) die("no reel.mp4 in " + folder);
  const caption = fs.existsSync(path.join(folder, "caption.txt")) ? fs.readFileSync(path.join(folder, "caption.txt"), "utf8").trim() : "";
  const { warn } = specCheck(mp4); if (warn.length) console.warn("check: " + warn.join("; "));
  const size = fs.statSync(mp4).size;
  if (has("dry-run")) {
    console.log(`DRY RUN (nothing sent)\n  1 POST /{IG_USER_ID}/media media_type=REELS upload_type=resumable share_to_feed=true caption=${JSON.stringify(caption.slice(0, 60))}...\n  2 POST rupload.facebook.com/ig-api-upload/${API_VERSION}/{container} ${(size / 1e6).toFixed(1)} MB\n  3 GET /{container}?fields=status_code until FINISHED\n  4 POST /{IG_USER_ID}/media_publish creation_id={container}`);
    return { dry: true };
  }
  const c = creds(); if (!c.id) die("IG_USER_ID is not set");
  const params = { media_type: "REELS", upload_type: "resumable", share_to_feed: "true", caption };
  if (process.env.IG_THUMB_OFFSET_MS) params.thumb_offset = process.env.IG_THUMB_OFFSET_MS;
  const cont = await api(c, "POST", `${c.id}/media`, params);
  console.log(`container ${cont.id}: uploading ${(size / 1e6).toFixed(1)} MB`);
  const up = await fetch(cont.uri || `https://rupload.facebook.com/ig-api-upload/${API_VERSION}/${cont.id}`, {
    method: "POST", headers: { Authorization: `OAuth ${c.token}`, offset: "0", file_size: String(size) }, body: fs.readFileSync(mp4),
  });
  if (!up.ok) die(`upload failed ${up.status}: ${(await up.text()).slice(0, 300)}`);
  for (let i = 0; i < 60; i++) {
    const st = await api(c, "GET", cont.id, { fields: "status_code,status" });
    if (st.status_code === "FINISHED") break;
    if (st.status_code === "ERROR" || st.status_code === "EXPIRED") die(`Instagram could not process the video: ${st.status || st.status_code}`);
    process.stdout.write(`  processing (${st.status_code})...\n`); await new Promise((r) => setTimeout(r, 5000));
    if (i === 59) die("still processing after 5 minutes; run publish again later");
  }
  const pub = await api(c, "POST", `${c.id}/media_publish`, { creation_id: cont.id });
  const info = await api(c, "GET", pub.id, { fields: "permalink" }).catch(() => ({}));
  const rec = { media_id: pub.id, permalink: info.permalink || null, published_at: new Date().toISOString() };
  fs.writeFileSync(path.join(folder, "PUBLISHED.json"), JSON.stringify(rec, null, 2) + "\n");
  console.log(`published: ${rec.permalink || rec.media_id}`);
  return rec;
}

// ---------- local schedule queue (the Graph API has no scheduled publishing for reels, so a cron job runs it) ----------
const QF = () => path.join(ROOT, "queue.json");
const loadQ = () => (fs.existsSync(QF()) ? JSON.parse(fs.readFileSync(QF(), "utf8")) : []);
const saveQ = (q) => { fs.mkdirSync(ROOT, { recursive: true }); fs.writeFileSync(QF(), JSON.stringify(q, null, 2) + "\n"); };
function parseAt(s) { const d = new Date(String(s).replace(" ", "T")); if (isNaN(d)) die(`can't read time "${s}" (use "YYYY-MM-DD HH:MM", your local time)`); return d; }
function schedule(folder, at) {
  at = at || flag("at"); if (!folder || !at) die('usage: schedule <ready folder> --at "YYYY-MM-DD HH:MM"');
  folder = path.resolve(home(folder)); const when = parseAt(at);
  if (when < new Date()) console.warn("note: that time is in the past, so the next run-due will post it");
  const q = loadQ().filter((x) => x.folder !== folder); q.push({ folder, at: when.toISOString(), done: false }); q.sort((a, b) => a.at.localeCompare(b.at)); saveQ(q);
  const me = fileURLToPath(import.meta.url);
  const nodeBin = (spawnSync(process.platform === "win32" ? "where" : "which", ["node"], { encoding: "utf8" }).stdout || "").split("\n")[0].trim() || process.execPath;
  console.log(`queued for ${when.toString().slice(0, 21)} in ${QF()}\n  it posts when this runs after that time (add once with "crontab -e"):\n  */15 * * * * cd "${process.cwd()}" && "${nodeBin}" "${me}" run-due --to "${ROOT}" >> "${path.join(ROOT, "post.log")}" 2>&1\n  the computer must be awake. No cron? Use the Instagram app's own "Schedule" with the ready folder instead.`);
}
async function runDue() {
  const q = loadQ(), now = new Date(); let n = 0;
  for (const item of q) {
    if (item.done || new Date(item.at) > now) continue;
    console.log(`${now.toISOString()} posting ${item.folder}`);
    const r = await publish(item.folder); n++;
    if (!r.dry) { item.done = true; item.result = r; saveQ(q); }
  }
  if (!n) console.log(`${now.toISOString()} nothing due (${q.filter((x) => !x.done).length} waiting)`);
}
function listQ() { const q = loadQ(); if (!q.length) return console.log("queue is empty"); for (const x of q) console.log(`${x.done ? "posted " : "waiting"} ${new Date(x.at).toString().slice(0, 21)}  ${x.folder}`); }

const [cmd, arg] = process.argv.slice(2);
const T = { ready: () => ready(arg), check, publish: () => publish(arg), schedule: () => schedule(arg), "run-due": runDue, queue: listQ };
if (!T[cmd]) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 11).map((l) => l.replace(/^\/\/ ?/, "")).join("\n")); process.exit(cmd ? 1 : 0); }
await T[cmd]();
