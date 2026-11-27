# Free SFX pack for reels (CC0)

60 one-shot sound effects for short-form video: whooshes, impacts, UI clicks, glitches, cartoon sounds and transitions.
**Free for any use, commercial too, no credit needed (CC0 1.0).**

Every sound here was synthesized from scratch in Python (numpy + scipy) by `make_sfx.py`: noise, sine waves and filters.
No recordings, samples or other packs were used, copied or resampled, so we can give them away.

- 48 kHz, 24-bit PCM WAV. Mono, except the whooshes, transitions and two zips, which are stereo (they move left to right).
- Peaks at −1 dBFS (true peak). Trimmed tight, with a short fade at both ends, so nothing clicks.
- Clean for reels: no whistles, no sustained high tones, no risers or sweeps, no chimes or dings, no bubbly pops.
  Every file passes a whistle check (no narrow tone held for 0.12 s or more above 800 Hz).

## Use it

- **In this plugin:** `make-reel` uses this pack by default. Put a name in `reel.json`:
  `"sfx": "click-soft-1"` on a line, or `{ "at": "three", "name": "punch-1", "gain": -9 }` on a spoken word.
  `node skills/make-reel/scripts/reel.mjs sfx` prints the list.
- **Anywhere else:** drag the WAVs into CapCut, Premiere, Resolve, Final Cut, HyperFrames or Remotion.
- Mix them 8–10 dB under the voice (gain −9 to −14 dB). Fewer is better: one sound per beat, not one per word.
- Rebuild or change them: `python3 sfx/make_sfx.py` (needs numpy and scipy). `ONLY=punch-1 python3 sfx/make_sfx.py` makes one.

## The sounds

### `whoosh/`

| File | Length | Use it for |
|---|---|---|
| `whoosh-fast-1` | 0.31 s · stereo | Quick pass-by. Cut to the next scene or a fast camera move. |
| `whoosh-fast-2` | 0.27 s · stereo | Fast and a bit heavier. Text or an object flying in. |
| `whoosh-slow-1` | 0.99 s · stereo | Long, soft pass. Slow zoom, a big reveal pull-back. |
| `whoosh-slow-2` | 1.14 s · stereo | Deep slow swell and away. Scene change between eras or places. |
| `whoosh-air-1` | 0.53 s · stereo | Light airy breath. Soft cut, caption sliding in. |
| `whoosh-air-2` | 0.29 s · stereo | Short airy puff. Small UI movement, a card sliding. |
| `whoosh-cloth-1` | 0.41 s · stereo | Cape or jacket flap. A character spinning or jumping. |
| `whoosh-cloth-2` | 0.26 s · stereo | Quick fabric swish. Arm swing, a curtain pulled. |
| `whoosh-swipe-1` | 0.19 s · stereo | Finger swipe. Sliding to the next card or screen. |
| `whoosh-swipe-2` | 0.14 s · stereo | Tighter swipe. Swapping a list item or a photo. |

### `impact/`

| File | Length | Use it for |
|---|---|---|
| `punch-1` | 0.40 s | Hard punch. A fist, a hit word, a big claim landing. |
| `punch-2` | 0.42 s | Body punch, duller. A gut-punch fact, a stat that hurts. |
| `thud-1` | 0.55 s | Low soft thud. Bad news, a heavy word, something dropping. |
| `thud-2` | 0.60 s | Deeper thud with weight. A box or a body landing. |
| `slam-1` | 0.96 s | Door slam. The end of an argument, a hard cut to black. |
| `slam-2` | 0.66 s | Table slam, tighter. A verdict, 'and that's it'. |
| `sub-boom-1` | 2.00 s | Deep sub drop. The hook's first word, a title slam. |
| `sub-boom-2` | 1.80 s | Sub boom with a crunchy front. A twist, a huge number. |
| `metal-hit-1` | 0.50 s | Short metal clank. A pipe, a tool, a robot step. |
| `metal-hit-2` | 0.55 s | Heavy metal clunk. A vault, a lock, a machine starting. |
| `glass-crack-1` | 0.29 s | Glass/ice crack. A screen breaking, a myth cracking. |
| `glass-crack-2` | 0.51 s | Slow splintering crack. Pressure building, then breaking. |

### `ui/`

| File | Length | Use it for |
|---|---|---|
| `click-soft-1` | 0.06 s | Soft woody click. A word or icon appearing. The default UI sound. |
| `click-soft-2` | 0.05 s | Softer, lower click. Quiet list items, subtle caption beats. |
| `click-woody` | 0.05 s | Dry woodblock tick. Counting, checklist ticks, a step number. |
| `tap-1` | 0.07 s | Finger tap on glass. Pressing a button on a phone. |
| `tap-2` | 0.16 s | Double tap. Liking a post, opening an app. |
| `toggle-on` | 0.07 s | Switch flicked on. A setting turning on, a feature 'activating'. |
| `toggle-off` | 0.06 s | Switch flicked off. Turning something off, cancelling. |
| `notification-knock` | 0.23 s | Two woody knocks. A message or alert arriving (no chime). |
| `notification-tap` | 0.24 s | Three quick muted taps. A DM or comment popping in. |
| `keystroke` | 0.06 s | One key press. A single letter, the enter key on a prompt. |
| `typing-short` | 0.43 s | Five keys. Typing a short word or search. |
| `typing-long` | 1.77 s | A typed sentence. A prompt being typed into a chat box. |
| `camera-shutter` | 0.11 s | Mechanical shutter. A screenshot, a photo, a freeze frame. |
| `card-flip-1` | 0.09 s | Card flipping over. Revealing the answer, a before/after. |
| `card-flip-2` | 0.17 s | Two cards dealt fast. Two options, a list of two. |

### `glitch/`

| File | Length | Use it for |
|---|---|---|
| `glitch-digital-1` | 0.36 s | Digital glitch burst. A screen breaking up, an error. |
| `glitch-digital-2` | 0.20 s | Short, harsh glitch hit. A hard cut on a 'wrong' moment. |
| `glitch-stutter-1` | 0.49 s | Repeating stutter. A buffering video, a word repeating. |
| `glitch-stutter-2` | 0.45 s | Stutter that speeds up (tape roll). Rewinding, 'wait, what?'. |
| `glitch-data-1` | 0.60 s | Data chatter. Loading, hacking, numbers scrolling. |
| `glitch-data-2` | 0.25 s | Short data blip burst. A file arriving, a stat updating. |
| `glitch-burst` | 0.40 s | Glitch into a thump. A hard cut that also lands a hit. |

### `cartoon/`

| File | Length | Use it for |
|---|---|---|
| `boing-1` | 0.60 s | Spring boing. A bounce, a jump, a silly reaction. |
| `boing-2` | 0.35 s | Small, quick boing. A little hop, a head bob. |
| `squash-1` | 0.32 s | Soft squish. A character getting squashed, jelly, mud. |
| `squash-2` | 0.40 s | Wet splat. Something hitting a wall, a pie in the face. |
| `zip-1` | 0.28 s | Zipper zip. Zipping a bag shut, 'sealed', 'done'. |
| `zip-2` | 0.16 s · stereo | Speedy zip-away. A character dashing off screen. |
| `zip-3` | 0.21 s · stereo | Short zip-in. Something zipping into frame and stopping. |
| `thump-1` | 0.33 s | Cartoon thump with a little bounce. Landing on the ground. |
| `thump-2` | 0.70 s | Big heavy cartoon thump. Something big falling over. |

### `transition/`

| File | Length | Use it for |
|---|---|---|
| `hit-stop-duck-1` | 0.90 s · stereo | Hit-stop: a hard hit, then everything goes muffled. Freeze frames. |
| `hit-stop-duck-2` | 0.70 s · stereo | Shorter hit-stop with a low tape-stop drop. Impact frames. |
| `dot-wipe-1` | 0.43 s · stereo | Dots popping across the screen in a wipe. Grid or dot transitions. |
| `dot-wipe-2` | 0.31 s · stereo | Shorter dot wipe the other way. Wiping back. |
| `page-turn-1` | 0.44 s · stereo | Page turn. Next chapter, next step, a book or notebook look. |
| `page-turn-2` | 0.21 s · stereo | Quick page flick. A fast flip between two paper scenes. |
| `page-flip-fast` | 0.50 s · stereo | Riffling several pages. Flipping through a timeline or history. |

## Licence: CC0 1.0 Universal (public domain)

The sound files in this folder (`*/*.wav`) are dedicated to the public domain under
[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). To the extent possible under law, the authors
have waived all copyright and related or neighbouring rights to them. You can copy, modify, distribute and use them,
even commercially, without asking permission and without credit. See `LICENSE` in this folder.

`make_sfx.py` (the code that makes them) is under the repo's MIT licence.
