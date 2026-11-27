# style-ricks: story.js API

`story.js` builds the world once, then describes one shot per scene id in `reel.json`.

```js
import { R } from "./_toon/engine.js";
R.place("farm", "field", { light: "day" }).add("house", { at: [-7, -6] });
R.shot("hook", { place: "farm", cam: [{ t: 0, pos: [0, 1.7, 9], look: [0, 1.3, 0] }, { t: 1, pos: [0, 1.5, 7], look: [0, 1.3, 0] }],
  cast: [{ who: R.folk(1), at: [0, 0], expr: "stern", act: [{ at: "pig", expr: "shock", hop: 0.3 }] }] });
```

**Units**: metres, local to each place. `x` = right, `y` = up, `z` = toward the default camera. Ground is `y = 0`.
A person is about 2.1 m tall. 2D positions on the ground are `[x, z]`; 3D positions are `[x, y, z]`.

**Time (`at`)**: a spoken word (`"pig"`: the first word starting with "pig" said inside this shot), a number of
seconds after the shot starts (`1.5`), or `{ w: "pig", d: 0.2 }` (that word plus 0.2 s).

## R

| Call | What it does |
|---|---|
| `R.place(name, set, opts)` | Builds a place. Returns it, so you can chain `.add(prop, opts)` and `.custom((group, { THREE, M, PROPS }) => {...})`. |
| `R.shot(sceneId, spec)` | One shot. Unknown scene ids get the previous shot. |
| `R.look({...})` | A character look (see below). |
| `R.folk(i)` | A ready-made townsperson; `i` picks one of many. |
| `R.onFrame((t, ctx) => {})` | Runs every frame (`ctx`: `shot`, `place`, `cam`, `THREE`, `group`). |
| `R.ink({...})` | Tunes the ink outlines for the whole reel. |
| `R.M(colour)` | A two-tone material for your own meshes (so the ink pass outlines them). |
| `R.THREE`, `R.PROPS`, `R.W(word, from)`, `R.duration` | three.js, the prop builders, word time lookup, reel length. |

## Sets (`R.place(name, set, opts)`)

All take `light: "day" | "golden"` and `seed` (changes the random layout).

| Set | Options |
|---|---|
| `town` | Cobbled street with houses on both sides, lamps, barrels. `houses` (5), `width` (8), `trees` (true) |
| `field` | Grass, a dirt path, trees, a fence. `path`, `fence` |
| `river` | Grass banks, stone walls, flowing water along x. `width` (14), `bridge` (true: a wooden footbridge at x = 0), `water` (colour) |
| `room` | Indoors: floor, walls, a window. `w` (10), `d` (8), `h` (4.2), `wall`, `trim`, `floor` |
| `stage` | A plain curved backdrop, good for diagrams and "the facts" shots. `floor`, `wall` (colours) |
| `empty` | Ground and hills only; build your own. `ground: "grass" | "cobble" | "planks" | "stone" | "none"`, `hills` |

## Props (`.add(prop, opts)`)

Every prop takes `at: [x, z]`, and most take `yaw` (degrees) and `s` (scale).

`house` (`w`, `d`, `h`, `style` 0-7) · `tree` (`color`) · `bush` · `lamp` · `fence` (`from`, `to`) · `cart` · `barrel` ·
`crate` · `bench` · `table` · `chair` · `ship` (`flag` colour; sits on water) · `flag` (`color`, `color2`, `h`) · `well` ·
`rock` · `hill` (`r`, `h`, `color`) · `boat` · `block` (`w`, `h`, `d`, `color`: a box for anything).

## Looks (`R.look({...})`)

| Key | Values |
|---|---|
| `jacket`, `pants`, `boots`, `skin`, `buttons`, `belt`, `sash`, `moustache`, `dress` | colours (`dress` replaces the trousers) |
| `hat` | `tophat`, `cap` (colour: `cap`), `hair` (colour: `hair`), `bonnet`, `shako`, `shako_tall` |
| `build` | `adult` (default), `stout`, `kid` |
| `rifle`, `sword` | `true` to carry one |

## Shot spec (`R.shot(id, {...})`)

| Key | What it does |
|---|---|
| `place` | Name of a place. |
| `light` | Override the place light: `"day"` or `"golden"`. |
| `cam` | Keys: `{ t: 0..1 }` or `{ at: word }`, plus `pos`, `look`, `fov` (40), `roll` (degrees). Moves ease smoothly between keys. |
| `creep` | Slow push-in, % of the frame per frame (0.2, max 30 % in total). Use 0.08 for wide two-person shots. |
| `dof` | Background blur strength (0 = off; 6 to 14 is typical). |
| `focus` | `[x, y, z]` to keep sharp (default: the camera's look point). |
| `cast` | People (below). |
| `crowd` | A block of people, or an array of blocks (below). |
| `boards` | Wooden signs that pop in: `{ text, sub, pos, at, until, w, h, color, ink, yaw, tilt, pop }`. |
| `cards` | Your own canvas drawings in the world (below). |
| `fx` | `{ kind, at, pos, size, dur, color, variant }`, kinds: `burst`, `stars`, `puff`, `ring`, `note`, `creak`, `splash`. |
| `kick` | Words that shake the picture (`["war", "pig"]`). |
| `flash` | `true`: a white flash at the start of the shot. |
| `sunAz`, `sunEl`, `fogNear`, `fogFar` | Fine-tune sun direction and fog. |
| `update(t, ctx)` | Your own per-frame code for this shot (`ctx.u` = 0..1 through the shot). |

### cast

`{ who, at: [x, z], expr, mode, look, wave, act: [...] }`

| Key | What it does |
|---|---|
| `who` | A look from `R.look` or `R.folk`. |
| `at` | Where they stand. |
| `path`, `from`, `to`, `gait` | Walk along `[[x, z], ...]` between times `from` and `to` (`gait`: `stroll` or `march`). |
| `mode` | `stand`, `stroll`, `march`, `sit`, `fall` (arms up). |
| `expr` | `neutral`, `stern`, `grin`, `laugh`, `whistle`, `nervous`, `shock`, `relief`, `relief_open`, `dazed`, `pained`, `smile`, `smile_closed`, `lick`. |
| `look` | Eyes left/right, -1 to 1. |
| `wave` | `true`: one arm raised. |
| `tilt`, `headTilt` | Lean the body / head (degrees). |
| `scale`, `y` | Size and height off the ground (stand on a box with `y`). |
| `side`, `facing` | `side: true` for a profile; `facing: "left"` mirrors. |
| `show`, `hide` | Times to appear / disappear. |
| `shadow` | `false` removes the contact shadow. |
| `act` | Changes over time: `{ at, expr, mode, wave, look, hop (metres), talk (true: mouth moves) }`. |

### crowd

`{ n, at: [x, z], size: [w, d], looks: [...], expr (or array), mode, walk: [dx, dz], act, scale, seed }`
spreads `n` people in a `w` x `d` box. `walk` moves them all during the shot.

### cards

Draw anything with the same ink pen the characters use:

```js
cards: [{ cw: 600, ch: 400, w: 1.4, pos: [0, 0.5, 0], at: "pig", pop: true,
  draw: (pen, g, u) => { pen.ell(300, 220, 170, 110, "#f7a8b8"); pen.dot(450, 170, 10); } }]
```

`cw`/`ch` = canvas size, `w` = width in metres (height follows), `pos` = centre. `frames` + `dur` animate it:
`u` steps from 0 to 1 over `dur` seconds in `frames` steps. `flat: true` lays it on the ground; `yaw` fixes its turn
(otherwise it faces the camera). `until` hides it.

Pen: `poly(points, fill)`, `ell(cx, cy, rx, ry, fill)`, `line(points, colour, width)` (inked),
`stroke(points, width, colour)`, `arc(cx, cy, rx, ry, a0, a1, width)`, `dot(x, y, r, colour)`. `g` is the raw canvas 2D context.
