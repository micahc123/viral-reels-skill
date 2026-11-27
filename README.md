# Viral Reels: a free Claude Code plugin

Type one idea. Get a finished vertical reel: script, voice, animation, captions, sound effects and an MP4 ready for Instagram, TikTok or Shorts.

It works for cartoon stories, tech explainers, mini documentaries, kids' animation, 3D cartoon story shorts, Roblox-style story shorts, 2D toon reels (anime-style impact hits or a calm paper cut-out look), and UI motion infographic reels (rolling numbers, tilted 3D cards, a floating video player). The whole reel is made in code (HTML + GSAP + three.js, rendered by HyperFrames), so there's no editing app and no timeline.

**Seven skills:**
- `make-reel`: one idea in, a finished 1080x1920 reel out. It writes the script, records the voice (with your ElevenLabs or Fish Audio key, or your computer's free built-in voice), animates every scene, times the captions to each word, adds sound effects, renders the MP4 and checks it (size, loudness, black or frozen frames, hook timing).
- `ideas`: finds the reel formats that are working in your niche and gives you 10 ideas with hooks.
- `style-ricks`: the 3D cartoon story style. Flat 2D cartoon people with ink outlines walk around a painted 3D world (towns, fields, rivers, ships, rooms), with gliding cameras, blurred backgrounds, pop-up signs and a deadpan narrator telling a strange true story. It runs in the browser: no Blender.
- `style-roblox`: the Roblox-style story short. Blocky avatar characters with drawn faces act out a narrated "in this world..." story in a blocky 3D world (studded grass, streets, bedrooms, school halls), with glowing numbers on their chests, chat bubbles, pop-up text and confetti. It runs in the browser: no Roblox Studio, no Blender. Everything is built in code; no Roblox assets.
- `style-toon2d`: viral 2D toon reels. Speed lines, smears, impact frames, halftone and screen shake that land on the spoken word, plus a suited agent character who finishes a "boring task" in one hit (katana, KO punch, dropkick, stomp, beam). It also has a paper look: flat paper cut-outs on cream stock with a little square critter that reacts on every beat. All drawn and voiced in code, sound effects included.
- `style-motion`: UI motion infographic reels. Clean white and grid data stories with numbers that roll like an odometer, charts that draw themselves and selection boxes; UI cards that fly in and float tilted in 3D; a prompt box that types and a cursor that clicks; a floating video player on a soft pastel ground; and captions at the top that land word by word, with an italic serif on the words you stress. All drawn in code.
- `post-reel`: gets the reel onto Instagram. Either a ready-to-post folder (video + cover + caption) you upload or schedule in the app, or publish and schedule it through Meta's Graph API with your own token.

**Plus a free sound-effects pack** (`sfx/`): 60 whooshes, impacts, UI clicks, glitches, cartoon sounds and transitions, 48 kHz 24-bit WAV, all synthesized in code by us and released as **CC0** (use them anywhere, no credit needed). `make-reel` uses them by default; the list is in `sfx/README.md`.

See `skills/make-reel/examples/stale-bread/` for a reel this made from one line: "your fridge makes bread go stale faster".

## Styles
Set the style with `--style` (or just say it in your request):

| Style | What you get |
|---|---|
| `cartoon` | A story with flat, ink-outlined characters in a bright 2D world. |
| `tech` | Dark UI, terminals, code and charts. |
| `doc` | A warm mini documentary: serif titles, archival look. |
| `kids` | Bright, bouncy, simple words. |
| `ricks` | 3D cartoon story shorts: 2D cartoon people in a painted 3D world. Comes with a full example story (the Pig War of 1859). Also called `toon3d`. |
| `roblox` | Roblox-style story shorts: blocky avatars in a blocky 3D world, glowing chest numbers, chat bubbles. Comes with a full example story ("The Zero"). Also called `blocky`. |
| `toon2d` | 2D toon reels with impact hits: speed lines, smears, impact frames, a suited agent who one-shots a "boring task". Comes with a starter reel. Also called `impact`. |
| `paper2d` | Paper cut-out explainers: cream paper, a reacting critter, sunbursts and stickers. Comes with a phone-tip starter. Also called `paper`. |
| `motion` | UI motion infographic reels: rolling counters, charts, tilted 3D cards, a floating video player on pastel, word-by-word captions at the top. Comes with a starter reel. Also called `ui` or `infographic`. |

```
/viral-reels:make-reel a ricks reel about the war that started over a pig
/viral-reels:make-reel a roblox reel: in this world, your chest shows how many friends are fake
/viral-reels:make-reel a toon2d reel where the agent one-shots my inbox
/viral-reels:make-reel a paper2d reel: the iPhone setting that reads any screen to you
/viral-reels:make-reel a motion reel: one surprising number about sleep, as a data story
```

## Install (3 steps)
1. **Install Node and ffmpeg** (skip any you have):
   - Mac: `brew install node ffmpeg`
   - Windows: `winget install OpenJS.NodeJS Gyan.FFmpeg`
   - Linux: `sudo apt install nodejs npm ffmpeg espeak-ng`
2. **Add the plugin in Claude Code.** Type these two lines in Claude Code:
   ```
   /plugin marketplace add micahc123/viral-reels-skill
   /plugin install viral-reels@viral-reels
   ```
   Then restart Claude Code.
3. **Ask for a reel** in any folder:
   ```
   /viral-reels:make-reel a 30 second cartoon reel about why cats knock things off tables
   ```
   Your video lands in `reels/<name>/out/`. The first render downloads the renderer (about a minute). After that, a 30 s reel renders in about a minute on a normal laptop.

No plugins? Clone the repo and copy the folders from `skills/` into `~/.claude/skills/` (keep `make-reel` and the `style-*` folders side by side). Ask the same way.

## Better voice (optional)
The free built-in voice works on Mac, Windows and Linux, but it sounds robotic. For a natural voice, make a file called `.env` in the folder you work in and add one key:
```
ELEVENLABS_API_KEY=your-key        # elevenlabs.io
# or
FISH_API_KEY=your-key              # fish.audio
FISH_VOICE_ID=optional-voice-id
```
The plugin only sends your script to the voice service you choose. Nothing else leaves your computer.

## Posting to Instagram
Ask "post this reel" (`/viral-reels:post-reel`).
- **No setup:** you get a folder with the video, cover and caption, plus a checklist. Upload it in the Instagram app and use its built-in "Schedule".
- **Automatic:** connect your own free Meta developer token (the skill walks you through it). Then it can publish now, or queue reels for a time you pick.

## What it can't do
- It can't promise views. The idea and the first 3 seconds decide that.
- It doesn't use copyrighted characters, music or footage. Bring your own music if you want a track.
- Cloning the exact style of a reel you like, and more character packs, aren't in this lite kit (see below).

## Want the full kit?
This is the free lite version. The full kit (more styles and series formats, the method for cloning the style of any reel, and the Megaedit plugin) comes with **Megamedia Labs** on Skool: https://www.skool.com/mega-media-labs-6489/about

## Licences
Code: MIT. Sound effects in `sfx/`: CC0 1.0 (public domain), made by us in code (`sfx/make_sfx.py`). "Roblox" is a trademark of Roblox Corporation; this kit is not affiliated with or endorsed by Roblox, and the `roblox` style uses no Roblox assets (its characters and worlds are built in code). Fonts in `skills/make-reel/template/fonts/` and `skills/style-motion/template/fonts/`: SIL Open Font License (texts included). GSAP, three.js (MIT) and postprocessing (Zlib) load from a CDN under their own licences. HyperFrames is downloaded by `npx` on first render. Every third-party piece is listed in `THIRD_PARTY.md`.
