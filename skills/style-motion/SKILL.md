---
name: style-motion
description: The "motion" style for make-reel - UI motion infographic reels. Clean white and grid data stories with rolling (odometer) counters, bar, line and ring charts, little-people grids and selection boxes; tilted 3D UI cards that fly in and float on a dark or light ground; a typing prompt box, a clicking cursor, toggles, checks and notifications; a floating video player on a soft pastel ground; and word-by-word captions at the top with italic-serif and selection-box emphasis. Runs in a normal browser: Node, ffmpeg and Chrome. Use when the user asks for a "motion", "UI", "infographic", "data story", "SaaS/app promo", "dashboard" or "floating cards" reel, or `--style motion|ui|infographic`.
---

# style-motion: UI motion infographic reels

The look of a clean product or data reel:

- **Grounds**: off-white with a faint grid, plain white, near-black with a soft spotlight, warm beige with rings,
  or a soft pastel wash (peach, butter, sky, lilac) with floating stars and clouds. Each scene picks one, and the
  ground drifts slowly so nothing sits still.
- **Data**: numbers that roll like an odometer, bars that grow and light up one bar, a line chart that draws
  itself, a ring chart that fills, a grid of little people where some turn the accent colour, and a selection box
  with corner handles that snaps around the thing that matters.
- **UI**: cards with a window bar that fly in tipped back, then hang tilted in 3D and drift; a prompt box that
  types; a mouse pointer that glides and clicks; toggles, checks and phone-style notifications.
- **The player**: a floating video player card (screen, progress bar, real-time timestamp, title row, a heart you
  can "like") on the pastel ground. Anything you build with the kit can play inside its screen.
- **Captions**: at the top of the screen, word by word. Each word blurs in just before it is spoken, small words
  (a, the, and...) are lighter, chosen words switch to an italic serif, and chosen words get a selection box.
- **Cuts**: a circle wipe that opens the next scene from any point (often the thing that was just clicked), or a
  defocus cut.

It plugs into **make-reel**: same `reel.json`, voice, SFX, mix, render and QA. You write `scenes.js` like any 2D
style; the motion kit is loaded for you as the global `M`.

Every card, chart, icon and the player are drawn in code. The only file it ships is one font (Instrument Serif
Italic, SIL Open Font License).

## Quick start

```bash
SK=<path to this plugin>/skills/make-reel
node "$SK/scripts/reel.mjs" new my-reel --style motion
# edit reels/my-reel/reel.json (lines, emph, box) and reels/my-reel/scenes.js
node "$SK/scripts/reel.mjs" voice reels/my-reel
node "$SK/scripts/reel.mjs" build reels/my-reel && node "$SK/scripts/reel.mjs" snap reels/my-reel   # look at out/snaps.jpg
node "$SK/scripts/reel.mjs" mix reels/my-reel
node "$SK/scripts/reel.mjs" render reels/my-reel --workers 1
node "$SK/scripts/reel.mjs" qa reels/my-reel
```

`new` writes a 6-scene starter that already works: a "you can now make motion reels like this" promo that shows
every part of the kit (prompt + cursor + tilted cards, a rolling counter and bars, dark tilted cards with a toggle
and a notification, the caption look, the player on pastel, a checklist and a payoff word). Change the lines
first, then the scenes.

## How a scene is written

```js
SC["stat"] = ({ cam, scene, s, e }) => {
  M.ground(scene, "white", s, e);                 // pick the ground (also sets the caption colour)
  M.iris(scene, s, { x: 540, y: 900 });           // open over the last scene
  M.counter(cam, { x: 540, y: 640, to: 12480, prefix: "$", at: s + 0.1, size: 200 });
  M.bars(cam, { x: 140, y: 900, vals: [4, 6, 5, 8, 12], labels: ["M", "T", "W", "T", "F"], at: s + 0.3, hi: 4, hiAt: W("best", s) });
  K.push(cam, s, e, 1.06);                        // slow camera push
};
```

- `cam` = the layer you add to (it gets the camera push). `scene` = the whole scene (ground, transitions).
  `s`, `e` = scene start and end in seconds.
- `W("word", s)` = when that word is spoken (from the voice timings). Put every reveal on a word.
- `K.*` is the base kit (pop, push, float). `M.*` is the motion kit. Full list: `docs/api.md`.
- Script formulas: `docs/story.md`.

## reel.json extras for this style

| Key | What it does |
| --- | --- |
| `"overlap": 0.4` | Each scene stays on 0.4 s under the next one, so `M.iris` has something to open over. Keep it (the starter sets it). |
| `"emph": ["free", "sentence"]` | These spoken words show in the italic serif in the captions. 3-6 per reel. |
| `"box": ["data", "free"]` | These words get a selection box behind them in the captions. 1-3 per reel. |

## Rules that keep it looking right

1. **Captions live at the top (y 200-460).** Keep visuals between y 500 and y 1450. The bottom ~300 px is covered by
   the app's buttons and text.
2. **One hero per scene**: one counter, one chart or one card group. Labels are 1-3 words; the captions carry the
   sentence.
3. **Reveal on the word.** Counters, bar highlights, boxes, clicks and likes use `W(...)`.
4. **Tilt, don't spin.** Rest tilts of 10-20 degrees read as 3D; more looks broken. Cards that sit side by side
   tilt toward the centre (left card `ry: 16`, right card `ry: -16`).
5. **Something on screen within 0.15 s of every scene start** (a ground plus one entrance at `s` or `s + 0.05`).
6. **Use example numbers honestly.** If the data is made up for a demo, label it ("Example dashboard"). If it's a
   real stat, it has to be true and checkable.
7. **Scene ids can't be** `root`, `caps`, `capclip`, `finish` or `finclip` (the page uses them); `build` stops if one is.
8. Snap and look (`snap` writes `out/snaps.jpg`) before every full render.

## Sound and voice

Same as make-reel (the free SFX pack, `sfx/README.md`). Good cues for this style: `typing-long` under the prompt,
`tap-1` or `toggle-on` on a cursor click or a toggle, `click-soft-1` or `card-flip-1` on a card or a check,
`whoosh-air-2` on an iris, `notification-knock` on the payoff number. Keep them quiet (gain -10 to -14):
this style is clean, not loud. Voice: ElevenLabs if `ELEVENLABS_API_KEY` is set, Fish Audio if `FISH_API_KEY` is
set, otherwise the free system voice. A calm, clear narrator at `"speed": 1.05` fits.

## Folder

| Path | What it is |
| --- | --- |
| `template/motion.js` | the motion kit (`M`): grounds, transitions, cards, tilt, counters, charts, player, prompt, cursor, captions |
| `template/motion.css` | the theme (`th-motion`), grounds, cards, pills, player, captions |
| `template/fonts/` | Instrument Serif Italic + its licence (OFL) |
| `starter/scenes.js` | the starter reel |
| `docs/api.md` | every `M` function with its options |
| `docs/story.md` | script formulas for this style |

make-reel copies `template/` into each reel's `_kit/style/` at build time and loads it before `scenes.js`.

## Needs

Node 18+, ffmpeg, and a Chrome that HyperFrames can drive (`npx hyperframes` finds or downloads one). Nothing else.
No After Effects, no Blender, no design app.

## Troubleshooting

- **No captions, or a scene squashed into a strip at the top**: a scene id is `caps` (or another reserved id). Rename it.
- **A counter or the player's timestamp doesn't move in a still**: they are drawn on the `hf-seek` event. If you
  wrote your own HTML, keep the `_kit/style/motion.js` script tag that `build` writes.
- **The circle wipe opens over the background, not the last scene**: set `"overlap": 0.4` in `reel.json`.
- **Words of two caption lines overlap**: the line was too long for the gap before the next one. Split the sentence
  with a comma or full stop, or say it a little slower.
- **A tilted card looks flat**: it needs `M.tilt(card.el, t, e)`; `M.card` alone is flat.
