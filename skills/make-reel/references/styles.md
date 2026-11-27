# Style recipes

Set `"style"` in reel.json. Each style sets colours, fonts and a background. Everything else is in your scenes.

## cartoon: story with characters
- Look: sky gradient, green ground, ink-outlined flat shapes, bean or prop characters with faces.
- Scenes: a character in a place, a "zoom in" circle to explain, a big number, a closing rule card.
- Motion: hops, squash and stretch (`K.hop`), talking mouths (`K.talk`), blinking, clouds drifting.
- Sound: `click-soft-1` on entrances, `thud-1` on bad news, `boing-1` for jokes, `notification-knock` or `card-flip-1` on the answer.
- Voice: warm and quick (say: Samantha 195-205; ElevenLabs: a friendly narrator).
- Good for: "why does X happen", food and home science, history told as a story, fables.

## tech: explainer
- Look: near-black ground with a faint grid, Archivo Black titles, Inter body text, a mint accent.
- Scenes: app windows (`K.win`), terminals typing (`K.win({term:true})` + `K.type`), arrows between boxes (`K.arrow` + `K.draw`), bar charts (`K.bars`), counters.
- Motion: snappy slides (`K.in`), typewriter text, numbers counting up, small camera pushes.
- Sound: `keystroke`/`typing-short` on typing, `whoosh-swipe-1` between steps, `sub-boom-1` on the reveal.
- Voice: clear and fast. Short sentences.
- Good for: "how X works", tool demos, "3 steps to...", before/after.

## doc: mini documentary
- Look: dark warm vignette, Fraunces serif titles, sepia cards, a gold accent. Use `photo` frames with your own or public-domain images, plus slow Ken Burns moves.
- Scenes: a date stamp (`K.count` on a year), a map or photo with a slow pan, a quote card, a timeline bar.
- Motion: slow. Long pushes, fades, one punch at the twist.
- Sound: low `thud-2` on the twist, soft `whoosh-slow-1` or `page-turn-1` between eras. Add music only if you own it.
- Voice: calm and lower (say: Daniel 175-185).
- Good for: "the story of...", inventions, mysteries, "this happened 100 years ago today".

## kids: simple animation for children
- Look: pastel paper, round Fredoka type, big friendly characters, bright accents.
- Scenes: count along (one thing pops per spoken number), colour or shape reveals, a character asks a question and the answer pops.
- Motion: bouncy (`back.out`), everything pops, nothing scary or fast-flashing.
- Sound: `boing-2`, `click-soft-2`, `thump-1`. Keep it soft.
- Voice: slow and warm (say: Samantha 170-180). Simple words, one fact per line.
- Good for: animal facts, counting, letters, "why is the sky blue".

## ricks: 3D cartoon story short
- Look: flat 2D cartoon people with ink outlines in a painted three.js world (town, field, river, room, stage), ink lines on everything, blurred backgrounds, day or golden light.
- Picture: written in `story.js` (one `R.shot` per scene id), not `scenes.js`. Full guide: the `style-ricks` skill (`skills/style-ricks/SKILL.md`, `docs/api.md`).
- Scenes: a person reacting in a place, crowds facing off, a wooden sign popping on the number, a canvas drawing (a map, an animal, a flag).
- Motion: gliding camera on every shot, a slow push-in, a shake on the punch word, hops and expression changes on spoken words.
- Sound: `sub-boom-1` on the hook, `click-soft-1` on signs, `hit-stop-duck-1` on the twist. Captions: one to three big words at a time (`"capmode": "word"`, the default here).
- Voice: one dry, deadpan narrator (say: Daniel 195-205; ElevenLabs: a calm British storyteller).
- Good for: strange true history, "the only casualty was...", tiny causes with huge results.

## roblox: Roblox-style story short
- Look: blocky avatars (block bodies, round-cylinder heads with drawn faces, chunky hair) in a bright blocky 3D world (studded grass, a street with houses, a bedroom, a school hall, obby platforms), soft shadows, a glow on bright things, blurred backgrounds.
- Picture: written in `story.js` (one `R.shot` per scene id), not `scenes.js`. Full guide: the `style-roblox` skill (`skills/style-roblox/SKILL.md`, `docs/api.md`).
- Scenes: a crowd showing the rule, one kid reacting, a glowing number on a chest that changes on a word, a chat bubble, a run across town, the same kid alone on an empty plate.
- Motion: every shot moves (`frame.move`), a cut on every line, a shake on the punch word, confetti on wins.
- Sound: `click-woody` on the rule, `glitch-data-2` when a number changes, `thud-1` on the punch line. Captions: one to three big words at a time, low on the screen.
- Voice: fast and flat (say: Daniel 210-220; ElevenLabs: a young narrator, `"speed": 1.1`).
- Good for: "in this world..." stories, what-if rules, short twists with a dark last line.

## toon2d: 2D toon impact reel
- Look: a dark plum ink ground with halftone at the edges, big outlined upper-case titles, a suited agent (shades, quiff, earpiece, badge) in coral and ink, white or inverted impact frames on the big hits.
- Picture: `scenes.js` with the toon kit `T` (`T.impact`, `T.kill`, `T.agent`, `T.powerup`, `T.title`, `T.speed`, `T.smear`). Full guide: the `style-toon2d` skill (`skills/style-toon2d/SKILL.md`, `docs/api.md`, `docs/story.md`).
- Scenes: power-up hook, three short nouns with one effect each, a "boring task" finished in one hit (`T.kill`), three slammed cards, a stamp on the payoff.
- Motion: every hit on its word (`W`), 2-4 impact frames per reel, slammed titles cleared before the next one.
- Sound: the combos `powerup`, `impact`, `kill-katana` (or `kill-ko`, `kill-dropkick`, `kill-stomp`, `kill-beam`) cued on the hit word. Captions: `"capmode": "word"`.
- Voice: fast (say: Daniel 210; paid voices `"speed": 1.1`).
- Good for: "you can now..." launches, tool promos, "this kills that chore" reels.

## paper2d: paper cut-out explainer
- Look: cream paper lit from the top left, flat cut-outs with a soft paper shadow (`t2-cut`), a serif headline with a swoosh under one word, a white pill caption, a small square critter.
- Picture: `scenes.js` with `T.headline`, `T.critter`, `T.burst`, `T.sunburst`, `T.sparkles`, `T.confetti` (the `style-toon2d` skill).
- Scenes: the surprising fact, the exact steps as cards, the switch flipping, the gesture, the payoff with confetti.
- Sound: `card-flip-1` on each card, `notification-knock` on the result, a soft `whoosh-air-2` on gestures. No impact frames.
- Good for: phone and app tips, calm how-tos, "did you know" facts.

## motion: UI motion infographic
- Look: off-white grid, plain white, near-black or warm beige grounds, and a soft pastel wash for the player; one violet accent; clean sans-serif with an italic serif on stressed words.
- Picture: `scenes.js` with the motion kit `M` (`M.ground`, `M.counter`, `M.bars`, `M.line`, `M.donut`, `M.card` + `M.tilt`, `M.prompt`, `M.cursor`, `M.player`, `M.iris`). Full guide: the `style-motion` skill (`skills/style-motion/SKILL.md`, `docs/api.md`, `docs/story.md`).
- Scenes: one hero per scene (a number, a chart, a card group, the player), joined by circle wipes or defocus cuts, light and dark grounds alternating.
- Captions: drawn by the kit at the top, word by word. Set `"emph"` (serif words) and `"box"` (boxed words) in reel.json, and keep `"overlap": 0.4`.
- Sound: quiet `typing-short`, `tap-1`, `toggle-on`, `notification-tap` (gain -10 to -14). Voice: calm and clear, `"speed": 1.05`.
- Good for: "you can now..." tool launches, data stories built on one number, app and SaaS promos, before/after workflows.

## Any other style
- Change the colours: `"theme": { "bg": "#111", "bg2": "#222", "ink": "#fff", "accent": "#ff3d7f" }`.
- Draw your own world: `"background": false`, then add your own layers in each scene (gradients, SVG hills, a room).
- Change the captions: `"theme": { "capon": "#00e0ff", "capfont": "Inter", "captransform": "uppercase" }`, or `"captions": false`.
