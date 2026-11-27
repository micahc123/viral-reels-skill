# toon2d kit API (`T`)

Everything is a global `T` loaded after the base kit (`K`) and before `scenes.js`. Times are seconds on the reel
timeline; use `W("word", s)` for anything that should land on a spoken word. Canvas is 1080 x 1920.

Most pieces are **per-frame layers**: an SVG redrawn on every frame from `(frame, time)`, so they are exact in
stills and renders (no randomness; every scatter uses a seeded random). HTML pieces (titles, cards) animate on the
GSAP timeline `tl` like the base kit.

## Hits and camera

| Call | What it does |
| --- | --- |
| `T.impact(cam, t, o)` | The full hit on `t`: camera hit-stop + shake, impact frames, focus lines, rings, sparks, optional shards and a stamp word. Options: `x, y` (840 default y), `color`, `lines`, `rings`, `sparks`, `shards` (true/false), `flash` (`"ink"`, `"hero"`, `"manga"`, `"red"`, `"soft"`), `amp` (shake px, 40), `frames` (false = no flash frames), `stamp` (text), `stampY` (1180; use 400-520 to clear captions), `chroma` (max split px), `seed`, `power`. |
| `T.hitcam(cam, t, o)` | Only the camera part: 2-frame hit-stop push, flash frames, shake, kick, chroma. Options: `amp, flash, frames, chromaMax, kick`. |
| `T.smear(cam, t, o)` | A curved slash smear that sweeps open and fades. Options: `cx, cy, r, a0, a1` (degrees), `width, dur, color`. |
| `T.speed(cam, s, e, o)` | Horizontal speed lines from `s` to `e`. Options: `n, y0, y1, color, dir`. |
| `T.focus(cam, s, e, o)` | Anime focus lines pointing at `cx, cy`. Options: `n, inner, color, opacity`. |
| `T.aura(cam, s, e, o)` | A flickering power aura around a point. |
| `T.halftone(cam, s, e, o)` | A halftone dot overlay. Options: `opacity, size`. |

## The agent

`const ag = T.agent(cam, s, e, { x, y, s, flip, pose })` draws the suited agent (shades, quiff, earpiece, badge).
`y` is where the feet stand (1250 default), `s` is scale (1.2).

| Method | |
| --- | --- |
| `ag.do(t, "name")` | play a pose preset at `t`: `idle, point, punch, uppercut, cheer, shrug, charge, dash, kick, slash, glint, land, hop, fold, hold` |
| `ag.move(t, x, y, d, ease)` | walk/dash to a spot (`y` null = stay) |
| `ag.to(t, {...}, d, ease)` | set any pose value: `weapon` (`"katana"`, `"pen"`, `"laptop"`, `"phone"`, null), `face` (`smirk, cold, grit, shout, grin`), `flip`, `ghosts` (after-images, 0-4), `jump`, `armF`, `armB`, `legF`, `legB`, `lean`, `fist`, `opacity` |
| `ag.set(t, {...})` | same, instantly |
| `ag.hand(time)`, `ag.head(time)` | where the front hand / head are at a time (to aim effects) |

Eases: `out, in, inout, back, linear, snap`.

## Targets and kills

`T.target(cam, s, e, { x, y, s, label, icon, color, color2 })` draws a "boring task" card with a face. Icons:
`app, doc, play, chat, cam, box, clock, money, timeline`. Methods: `scare(t)`, `hit(t)`, `die(t)`, `pop(t)`.

`T.kill(cam, name, o)` plays a whole finisher with the agent and a target, the hit landing exactly on `o.at`:

| Name | The move |
| --- | --- |
| `katana` | dash in, one cut, the card splits and falls |
| `ko` | wind-up and a giant-fist punch, the card flies off |
| `dropkick` | flying kick through the card, into a brick wall |
| `stomp` | drop from above, the card is flattened |
| `beam` | charge from the hand, a beam that pixel-dissolves the card |

Options: `at` (hit time, required), `from` (start a stand-off earlier, usually the scene start `s`), `end`,
`label`, `icon`, `color`, `color2`, `stamp` (word that slams in, e.g. `"DONE"`), `stampY` (430), `flash`, `amp`, `z`.
Returns `{ start, end, hit }`. Cue the matching sound: `{ "at": "<word>", "name": "kill-katana" }`.

`T.powerup(cam, s, { at, end, x, y, s, color, flash })`: the agent charges up from `s` and bursts on `at`.

## Paper pieces

| Call | What it does |
| --- | --- |
| `T.critter(cam, s, e, o)` | the square paper critter. Options: `x, y` (1295), `s, flip, color, dark, prop` (`cap, bow, party, glasses, headphones`), `mouth` (`smile, grin, o, dash, frown`), `sign` (text on a sign it holds). Methods: `do(t, "hop" \| "cheer" \| "point" \| "shake" \| "rest" \| "hold")`, `hops([t...])`, `move(t, x, d, ease)`, `to(...)` |
| `T.headline(cam, t, "Text with *one* word", { y, size })` | serif headline (y 236), the starred word in the accent colour with a swoosh drawn under it |
| `T.sunburst(cam, s, e, { x, y, n, colors, r, speed, opacity })` | slowly turning rays behind everything |
| `T.burst(cam, t, { x, y, r, color, text, dur })` | a comic burst sticker that pops |
| `T.confetti(cam, t, { x, y, n, colors, dur })` | paper confetti that falls with gravity |
| `T.sparkles(cam, s, e, { x, y, rad, n, color })` | twinkling sparkles around a point |
| `T.puff(cam, t, { x, y, size, color })` | a cloud puff (landings, exits) |

Give HTML cut-outs the class `t2-cut` for the paper drop shadow; `t2-card` is a ready-made card (big text, thick
border) that looks right in both themes.

## Titles and slams

| Call | What it does |
| --- | --- |
| `T.title(cam, t, "Text *accent*", { y, size, color, accent, kick, rot })` | huge outlined title that slams in from 2x and kicks the camera |
| `T.slam(el, t, { from })` | slam any element in on `t` (scale from 1.9 with a squash) |
| `T.panel(cam, { x, y, w, h, color, rot })` | a thick-bordered comic panel with a halftone wash |

## Lower level

`T.layer(parent, s, e, draw(frame, time), { z, style, before, html })` makes your own per-frame SVG layer;
`T.fx.*` (`focus, streaks, rings, sparks, shards, splat, dust, crack, slash, bloom, motes, star, bolt, aura, stamp, drift`)
return SVG markup for one frame. `T.C` is the palette, `T.rng(seed)` a seeded random, `T.spring`, `T.shake`, `T.ramp` and
the eases are the maths helpers. Set `window.T2_GRAIN = false` in `scenes.js` to turn off the film grain.
