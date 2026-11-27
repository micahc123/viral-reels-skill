---
name: style-ricks
description: The "ricks" style for make-reel - a 3D cartoon story short. Flat 2D bean-head characters with thick ink outlines stand in a painted, ink-lined three.js world (towns, fields, rivers, rooms, a stage), with gliding cameras, depth of field, pop-up wooden signs, one deadpan narrator and a surprising true story. Runs in a normal browser: Node, ffmpeg and Chrome are all it needs (no Blender). Use when the user asks for a "ricks" reel, a "3D cartoon" or "2D toon in a 3D world" short, a history / weird-fact story with cartoon characters, or `--style ricks` / `--style toon3d`.
---

# style-ricks: 3D cartoon story shorts

A 30 to 70 second vertical short. A narrator tells one strange true story in a dry voice, and every
line has its own shot: flat cartoon people (drawn in code, with ink outlines) standing in a small
painted 3D world. The camera glides, the background goes soft, signs pop up on key words, and the
picture shakes when the story lands a punch.

It plugs into **make-reel**: same script file, same voice, captions, sound effects, mix, render and QA.
Only the picture is different: instead of `scenes.js` (HTML scenes) you write `story.js` (3D shots).

## Quick start

```bash
node skills/make-reel/scripts/reel.mjs new pigwar --style ricks   # starter: a full 11-shot story
node skills/make-reel/scripts/reel.mjs voice reels/pigwar
node skills/make-reel/scripts/reel.mjs build reels/pigwar
node skills/make-reel/scripts/reel.mjs snap reels/pigwar --at 2,8,15   # look at stills first
node skills/make-reel/scripts/reel.mjs mix reels/pigwar
node skills/make-reel/scripts/reel.mjs render reels/pigwar            # out/pigwar.mp4
```

`--style toon3d` is the same style under a plain name.

## How a reel is made

1. **Find the story.** True, checkable, and odd. Use the formula in [docs/story.md](docs/story.md).
   Check every number and name in two sources before you write it down.
2. **Write `reel.json` lines.** One sentence per line, 8 to 14 lines, each with a `scene` id.
   Short words land better in captions. Spell numbers the way they are said ("four hundred and sixty one").
3. **Voice it** (`voice`). This writes `words.json`, so every word has a time.
4. **Write `story.js`.** Build the places once (`R.place`), then one `R.shot("<scene id>", {...})`
   per line. Hang events on spoken words: `at: "pig"` fires when the narrator says "pig".
   The full list of options is in [docs/api.md](docs/api.md).
5. **Check stills** with `snap --at ...` and look at `out/snaps.jpg`. Fix framing before rendering.
6. `mix`, `render`, `qa`.

## Rules that make it look right

- **The frame is tall and narrow.** With the default lens (fov 40) the picture is only about
  0.41 x distance wide. At 7 m that is 2.9 m, so two people go at about x = -0.9 and +0.9.
  Signs are 0.9 to 1.3 m wide and sit just above heads (y 2.6 to 3.1).
- **The camera always moves.** Two keys per shot is enough (`t: 0` and `t: 1`). The engine also pushes
  in slowly (`creep`, default 0.2 % of the frame per frame, up to 30 %). For wide two-person shots set
  `creep: 0.08` so nobody gets cut off by the end.
- **One idea per shot**, and the shot changes on every line. Reuse places, not shots.
- **Hit the words.** Expressions (`act`), signs (`boards`), effects (`fx`) and shakes (`kick`) all
  take a spoken word. Put the shake on the punch word, the sign on the number.
- **Blur the back.** `dof: 6` to `14` keeps the background soft. Use `focus: [x, y, z]` when the subject
  is not where the camera looks.
- **Day for the setup, golden for the turn.** `light: "golden"` (sunset) on the place or the shot
  makes the twist feel different.
- Characters are paper cut-outs that always face the camera. Keep the camera in front of them
  (within about 60 degrees). Side views come from `side: true` or walking (`path`).

## What is in the folder

| Path | What it is |
|---|---|
| `template/engine.js` | The shot engine: places, cameras, cast, crowds, signs, cards, effects, render loop. |
| `template/sets.js` | Sets (town, field, river, room, stage, empty) and props (house, tree, ship, flag...). |
| `template/toon.js` | Draws the characters (bodies, faces, hats, poses) on a canvas. |
| `template/paint.js` | Painted textures (grass, cobbles, planks, roofs, clouds, water). |
| `template/ink.js`, `lensblur.js`, `grade.js`, `shade.js`, `cardshade.js`, `lights.js` | The look: ink outlines, depth of field, colour grade, two-tone shading, light presets. |
| `starter/story.js` | A finished example (the Pig War, 11 shots). `new --style ricks` copies it. |
| `docs/api.md` | Every option for places, shots, cast, crowds, signs, cards and effects. |
| `docs/story.md` | The story formula and a checklist. |

## Needs

Node 18+, ffmpeg, and Chrome (HyperFrames downloads its own). three.js, postprocessing and GSAP load
from the jsDelivr CDN, so the first build needs internet. A render of a 40 s reel takes a few minutes on a
laptop; add `--workers 1` to `render` if the machine is short on memory. No Blender, no paid tools. A paid voice
(ElevenLabs or Fish Audio key) sounds better, but the free system voice works.

## When something breaks

- **Red box with an error on the stills**: a mistake in `story.js`. The message names the line.
- **"buildReady never resolved"**: the page could not load three.js (offline?) or WebGL failed. Run
  `snap` again with internet, and make sure Chrome can use WebGL on this machine.
- **Someone is missing from the shot**: they are outside the narrow frame. Move them toward the
  camera's `look` point or move the camera back.
- **A word cue does nothing**: the word must be spoken inside that shot. The console prints
  `W(): no spoken word "..."` when it cannot find it.
