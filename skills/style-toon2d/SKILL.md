---
name: style-toon2d
description: The "toon2d" style for make-reel - viral 2D toon reels. Anime and gaming impact graphics (speed lines, smears, impact frames, halftone, screen shake, chroma split), a suited agent character with poses and weapons who finishes "boring task" targets in one hit (katana, KO punch, dropkick, stomp, beam), power-ups, slammed titles and word-timed hits. Also ships the "paper2d" look - flat paper cut-outs on cream stock, a square critter that reacts on every beat, sunbursts and burst stickers - for calm explainers and phone tips. Runs in a normal browser: Node, ffmpeg and Chrome. Use when the user asks for a "toon2d", "2D toon", "impact", "anime-style", "kill/finisher" or "paper" reel, or `--style toon2d|impact|paper2d|paper`.
---

# style-toon2d: 2D toon reels (impact look + paper look)

Two looks in one kit:

- **toon2d** (also `impact`): a dark ink ground, big outlined upper-case captions, and hits that land on the
  spoken word. Speed lines, smears, white or inverted impact frames, halftone, shake, chroma split, shards and
  rings. A suited agent character (shades, quiff, earpiece, badge) dashes, slashes, punches and cheers, and can
  finish a "boring task" target in one hit.
- **paper2d** (also `paper`): flat paper cut-outs on cream stock with one warm light, a white pill caption,
  a small square critter that hops and points on the beat, sunbursts, burst stickers, sparkles and confetti.
  Good for calm "here is how" explainers and phone tips.

It plugs into **make-reel**: same `reel.json`, voice, captions, SFX, mix, render and QA. You write
`scenes.js` like any 2D style; the toon kit is loaded for you as the global `T`.

Every character, effect and sound is drawn or synthesized in code. No images, fonts or sounds are downloaded.

## Quick start

```bash
SK=<path to this plugin>/skills/make-reel
node "$SK/scripts/reel.mjs" new my-reel --style toon2d     # or --style paper2d
# edit reels/my-reel/reel.json (lines) and reels/my-reel/scenes.js
node "$SK/scripts/reel.mjs" voice reels/my-reel
node "$SK/scripts/reel.mjs" build reels/my-reel && node "$SK/scripts/reel.mjs" snap reels/my-reel   # look at out/snaps.jpg
node "$SK/scripts/reel.mjs" mix reels/my-reel
node "$SK/scripts/reel.mjs" render reels/my-reel --workers 1
node "$SK/scripts/reel.mjs" qa reels/my-reel
```

`new` writes a 5-scene starter that already works: the toon2d one is a "you can now make viral 2D toon reels"
promo (power-up hook, speed lines / smears / impact frames, a katana kill, a three-card "how", a FREE stamp);
the paper2d one is an iPhone "Speak Screen" tip. Change the lines first, then the scenes.

## How a scene is written

```js
SC["kill"] = ({ cam, s, e }) => {
  // the hit lands on the spoken word "finishes"; from: s plays a short stand-off first
  T.kill(cam, "katana", { at: W("finishes", s), from: s, label: "BORING TASK", icon: "timeline", stamp: "DONE", end: e });
};
```

- `cam` = the layer you add to (it gets camera pushes and the impact shake). `s`, `e` = scene start and end in seconds.
- `W("word", s)` = when that word is spoken (from the voice timings). Put every hit on a word.
- `K.*` is the base kit (text, pops, pushes). `T.*` is the toon kit. Full list: `docs/api.md`.
- Script formulas for both looks (hook, beats, finisher, payoff): `docs/story.md`.

## Rules that keep it looking right

1. **One hit per beat, on the word.** Impacts, slams and kills use `W(...)`. Never place them by guessing seconds.
2. **Big hits are rare.** Impact frames (`frames: true`) flash for 2-3 frames; use them 2-4 times per reel, not on every word.
3. **Text sits in the safe zone**: titles y 180-600, stamps y 400-520, characters stand on y ~1220-1300, captions start at y 1380.
4. **Clear one slammed title before the next one** (`tl.set(el, { autoAlpha: 0 }, next - 0.12)`), or they stack.
5. **Land the kill early in its line** so the aftermath (shards, stamp, smoke) plays under the rest of the sentence.
6. Paper look: one headline per scene (`T.headline`), cut-outs get the `t2-cut` class for the paper shadow, keep it calm: no impact frames.
7. Snap and look (`snap` writes `out/snaps.jpg`) before every full render.

## Sound

The kit's SFX are made in code by `reel.mjs mix` (no sound files). New sounds for this style: `whip`, `slash`,
`hit`, `boom`, `charge`, `shatter`, `zap`, `stamp`. Combos that layer them into one cue:
`impact`, `powerup`, `kill-katana`, `kill-ko`, `kill-dropkick`, `kill-stomp`, `kill-beam`. Cue them on words in
`reel.json`: `"sfx": [{ "at": "finishes", "name": "kill-katana", "gain": -4 }]`. A combo's parts are timed around
the word (the wind-up whips start before it), so cue the combo on the same word as the hit.

## Voice

Same as make-reel: ElevenLabs if `ELEVENLABS_API_KEY` is set, Fish Audio if `FISH_API_KEY` (or `FISH_AUDIO_API_KEY`)
is set, otherwise the free system voice (macOS `say`, Windows SAPI, Linux espeak). `voice.speed` (0.7-1.3) speeds the
paid voices up; toon2d starters use 1.1 because this style wants a fast read. Captions run in `capmode: "word"`
(1-3 words at a time, hard swaps).

## Folder

| Path | What it is |
| --- | --- |
| `template/toon2d.js` | the toon kit (`T`): per-frame SVG effects, impact camera, agent, targets, kills, critter, titles |
| `template/toon2d.css` | the two themes (`th-toon2d`, `th-paper2d`) and grounds, titles, cards, panels |
| `starter/scenes.js` | the toon2d starter reel |
| `starter/paper.js` | the paper2d starter reel |
| `docs/api.md` | every `T` function with its options |
| `docs/story.md` | script formulas for both looks |

make-reel copies `template/` into each reel's `_kit/style/` at build time and loads it before `scenes.js`.

## Needs

Node 18+, ffmpeg, and a Chrome that HyperFrames can drive (`npx hyperframes` finds or downloads one). Nothing else.

## Troubleshooting

- **Nothing moves in a still**: the toon kit draws on the `hf-seek` event. If you wrote your own HTML, keep the
  runner and `_kit/style/toon2d.js` script tags that `build` writes.
- **`kill: no kill named ...`**: names are `katana`, `ko`, `dropkick`, `stomp`, `beam`.
- **`sfx: no spoken word starting with ...`**: the `at` word must be in a line (it matches the start of a spoken word).
- **Two titles on top of each other**: hide the first one before the second slams in (rule 4).
- **Captions cover the character**: characters stand at y <= 1300; move them up or set a smaller `s`.
