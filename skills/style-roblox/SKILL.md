---
name: style-roblox
description: The "roblox" style for make-reel - a Roblox-style story short. Blocky avatar characters (block bodies, round-cylinder heads with drawn faces, chunky hair) act out a narrated "in this world..." story in a blocky 3D world (studded grass, streets, houses, bedrooms, school halls, obby platforms), with glowing numbers on their chests, chat bubbles, pop-up text, confetti and moving cameras. Runs in a normal browser: Node, ffmpeg and Chrome are all it needs (no Roblox Studio, no Blender). Use when the user asks for a "roblox" or "blocky" reel, a Roblox-style story short, an "in this world everyone has a number" story, or `--style roblox` / `--style blocky`.
---

# style-roblox: Roblox-style story shorts

A 25 to 45 second vertical short. A fast narrator tells one "in this world..." story, and every line has its
own shot: blocky avatars standing, walking, cheering and reacting in a small blocky 3D world. The number on
someone's chest glows, changes on a spoken word, and pops. Chat bubbles appear over heads, big game-style text
pops up, and the camera never stops moving.

It plugs into **make-reel**: same script file, same voice, captions, sound effects, mix, render and QA.
Only the picture is different: instead of `scenes.js` (HTML scenes) you write `story.js` (3D shots).

The characters, sets and props are all built in code from boxes and canvases. Nothing is taken from Roblox:
no Roblox assets, models, logos or fonts. "Roblox" is a trademark of Roblox Corporation; this kit is not made by,
affiliated with or endorsed by Roblox. Say "Roblox-style" when you describe what it makes.

## Quick start

```bash
node skills/make-reel/scripts/reel.mjs new zero --style roblox   # starter: a full 12-shot story ("The Zero")
node skills/make-reel/scripts/reel.mjs voice reels/zero
node skills/make-reel/scripts/reel.mjs build reels/zero
node skills/make-reel/scripts/reel.mjs snap reels/zero --at 2,8,15,25   # look at stills first
node skills/make-reel/scripts/reel.mjs mix reels/zero
node skills/make-reel/scripts/reel.mjs render reels/zero               # out/zero.mp4
```

`--style blocky` is the same style under a plain name.

## How a reel is made

1. **Write the story.** Use the formula in [docs/story.md](docs/story.md): the rule of this world, a quick
   example or two, one kid with the extreme case, a run of tries, the turn, a deadpan last line.
2. **Write `reel.json` lines.** One sentence per line, 10 to 14 lines, each with its own `scene` id.
   Fast and short: about 4 words a second. Spell numbers the way they are said ("forty one").
3. **Voice it** (`voice`). This writes `words.json`, so every word has a time.
4. **Write `story.js`.** Build the places once (`R.place`), then one `R.shot("<scene id>", {...})` per line.
   Hang events on spoken words: `at: "zero"` fires when the narrator says "zero". The full option list is
   in [docs/api.md](docs/api.md).
5. **Check stills** with `snap --at ...` and look at `out/snaps.jpg`. Fix framing before rendering.
6. `mix`, `render`, `qa`.

## Rules that make it look right

- **Frame with `frame`, not raw positions.** `frame: { on: [x, z], size: "ms" }` points the camera at a
  person. Sizes from wide to tight: `ews ws fs ms mcu cu ecu`, plus `chest` (the number). Add `height: "low"`
  for a win, `"high"` for a loss, and a `move` (`push pull left right orbit rise crash still`).
- **The frame is tall and narrow.** At `ms` it shows about 2 m across. Two people side by side go at about
  x = -0.6 and +0.6 (sitting) or -0.9 and +0.9 (standing a step apart). A crowd behind goes 1.5 m or more back.
- **The chest number is the hook.** Keep it readable: `ms`, `mcu` or `chest` framing, arms not crossed in
  front of it, and change it on a spoken word with `chestAt`. Green for good, red for bad.
- **Cut on every line, move on every shot.** Reuse places, not shots. Change the size or angle each time.
- **Hit the words.** Faces and poses (`act`), chat bubbles (`say`), numbers (`chestAt`), pop-up text
  (`boards`), effects (`fx`) and shakes (`kick`) all take a spoken word.
- **Light the turn.** `light: "sunset"` or `"night"` on the place or shot makes the twist feel different;
  `"red"` for danger.
- Captions sit low (y about 1390 to 1490), so keep chest numbers and faces in the upper two thirds.

## What is in the folder

| Path | What it is |
|---|---|
| `template/engine.js` | The shot engine: places, light, cameras (`frame` helper), cast, crowds, chest numbers, chat bubbles, pop-up text, effects, render loop. |
| `template/avatar.js` | Builds the blocky avatars (looks, hair, faces drawn on a canvas, poses and animations). |
| `template/world.js` | Sets (baseplate, town, park, room, hallway, obby, empty) and props (house, tree, car, bed, desk, lockers...). |
| `template/lensblur.js` | Depth of field (shared with the ricks style). |
| `starter/story.js` | A finished example ("The Zero", 12 shots). `new --style roblox` copies it. |
| `docs/api.md` | Every option for places, shots, cast, crowds, numbers, bubbles, text and effects. |
| `docs/story.md` | The story formula and a checklist. |

## Needs

Node 18+, ffmpeg, and Chrome (HyperFrames downloads its own). three.js, postprocessing and GSAP load from the
jsDelivr CDN, so the first build needs internet. A 30 s reel renders in a few minutes on a laptop; add
`--workers 1` to `render` if the machine is short on memory. A paid voice (ElevenLabs or Fish Audio key)
sounds better, but the free system voice works.

## Optional: use real game footage (Roblox Studio or any game)

The default path needs no game engine. If you would rather act the story out in your own game in
Roblox Studio (or any other game or 3D app), you can use that footage instead of the code-built world:

1. Write `reel.json` and run `voice` as usual, so you know how long each line is (`timing.json`).
2. Build and act the scenes in your own place, and record them in portrait (1080x1920) with any screen
   recorder, for example OBS. Cut them together in the order of the lines, the same length as the voice.
3. Save the video as `studio.mp4` in the reel folder and add `"footage": "studio.mp4"` to `reel.json`.
4. `build`, `mix`, `render` as usual. The video plays under the captions; the voice and sound effects are added.
   `story.js` is ignored while `footage` is set.

Use only things you have the rights to: your own builds and avatars, or free models whose licence allows
reuse. Roblox's own terms apply to anything you record in their app.

## When something breaks

- **Red box with an error on the stills**: a mistake in `story.js`. The message names the line.
- **"buildReady never resolved"**: the page could not load three.js (offline?) or WebGL failed. Run
  `snap` again with internet, and make sure Chrome can use WebGL on this machine.
- **Someone is missing from the shot**: they are outside the narrow frame. Move them toward the
  `frame.on` point, or use a wider `size`.
- **A word cue does nothing**: the word must be spoken inside that shot. The console prints
  `W(): no spoken word "..."` when it cannot find it.
