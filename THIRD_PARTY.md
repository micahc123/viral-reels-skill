# Third-party pieces

Everything in this repo is our own code under the MIT licence (see `LICENSE`), except the items below.
No music, sound files, images, 3D models or video from anyone else are included: sound effects are
synthesized in code (the 60-sound pack in `sfx/` is made by `sfx/make_sfx.py` from noise, sines and filters, no samples, and is released as CC0 1.0, see `sfx/LICENSE`; the toon2d hit sounds are made in `reel.mjs`: whip, slash, hit, boom, charge, shatter, zap, stamp), and the 3D sets, props, textures and characters, the toon2d agent, targets, critter and effects, and the motion style's cards, charts, icons and video player are all drawn or built in code.

## Bundled in the repo

| What | Where | Licence |
|---|---|---|
| Archivo Black font | `skills/make-reel/template/fonts/ArchivoBlack-latin.woff2` | SIL Open Font License 1.1 (`OFL-ArchivoBlack.txt`) |
| Inter font | `skills/make-reel/template/fonts/Inter-latin.woff2` | SIL Open Font License 1.1 (`OFL-Inter.txt`) |
| Fraunces font | `skills/make-reel/template/fonts/Fraunces-roman-var.ttf` | SIL Open Font License 1.1 (`OFL-Fraunces.txt`) |
| Fredoka font | `skills/make-reel/template/fonts/Fredoka-var.ttf` | SIL Open Font License 1.1 (`OFL-Fredoka.txt`) |
| JetBrains Mono font | `skills/make-reel/template/fonts/JetBrainsMono-latin.woff2` | SIL Open Font License 1.1 (`OFL-JetBrainsMono.txt`) |
| Instrument Serif Italic font (latin subset) | `skills/style-motion/template/fonts/InstrumentSerif-Italic-latin.woff2` | SIL Open Font License 1.1 (`OFL-InstrumentSerif.txt`) |

## Loaded at run time (not stored in the repo)

| What | How | Licence |
|---|---|---|
| GSAP 3.13 | jsDelivr CDN | GSAP standard "no charge" licence |
| three.js 0.169.0 (incl. its `RoundedBoxGeometry` addon) | jsDelivr CDN (ricks and roblox styles) | MIT |
| postprocessing 6.39.5 | jsDelivr CDN (ricks and roblox styles) | Zlib |
| HyperFrames | `npx hyperframes` | its own licence, downloaded on first use |

## Trademarks

"Roblox" is a trademark of Roblox Corporation. The `roblox` style is named after the look it imitates ("Roblox-style").
It is not made by, affiliated with or endorsed by Roblox, and it contains no Roblox assets: its avatars, faces,
sets and props are original and built in code.
