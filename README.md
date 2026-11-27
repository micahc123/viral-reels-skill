# Viral Reels: a free Claude Code plugin

Type one idea. Get a finished vertical reel: script, voice, animation, captions, sound effects and an MP4 ready for Instagram, TikTok or Shorts.

It works for cartoon stories, tech explainers, mini documentaries and kids' animation. The whole reel is made in code (HTML + GSAP, rendered by HyperFrames), so there's no editing app and no timeline.

**Three skills:**
- `make-reel`: one idea in, a finished 1080x1920 reel out. It writes the script, records the voice (with your ElevenLabs or Fish Audio key, or your computer's free built-in voice), animates every scene, times the captions to each word, adds sound effects, renders the MP4 and checks it (size, loudness, black or frozen frames, hook timing).
- `ideas`: finds the reel formats that are working in your niche and gives you 10 ideas with hooks.
- `post-reel`: gets the reel onto Instagram. Either a ready-to-post folder (video + cover + caption) you upload or schedule in the app, or publish and schedule it through Meta's Graph API with your own token.

See `skills/make-reel/examples/stale-bread/` for a reel this made from one line: "your fridge makes bread go stale faster".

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

No plugins? Clone the repo and copy the three folders from `skills/` into `~/.claude/skills/`. Ask the same way.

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
- 3D worlds, cloning the exact style of a reel you like, and more character packs aren't in this lite kit (see below).

## Want the full kit?
This is the free lite version. The full kit (3D cartoon worlds, more styles and series formats, the method for cloning the style of any reel, and the Megaedit plugin) comes with **Megamedia Labs** on Skool: https://www.skool.com/mega-media-labs-6489/about

## Licences
Code: MIT. Fonts in `skills/make-reel/template/fonts/`: SIL Open Font License (texts included). GSAP loads from a CDN under its own free licence. HyperFrames is downloaded by `npx` on first render.
