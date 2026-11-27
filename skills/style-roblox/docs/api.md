# story.js reference (roblox style)

```js
import { R } from "./_toon/engine.js";
R.place("street", "town");
R.shot("hook", { place: "street", frame: { on: [0, 0], size: "ms" }, cast: [{ who: R.folk(0), at: [0, 0], chest: "7" }] });
```

Units are metres. y is up. The camera side is +z: a person at `yaw: 0` faces the camera, and sets put their
backgrounds toward -z. A person is about 2.1 m tall.

## Times (`at`, `from`, `to`, `until`)
- a spoken word: `"zero"` (the first word in this shot that starts with "zero")
- seconds after the shot starts: `1.2`
- a word plus an offset: `{ w: "zero", d: -0.1 }`
- a fraction of the shot: `{ t: 0.5 }`

## Places
`R.place(name, kind, opts)` builds a set and returns it. Chain props with `.add(prop, opts)` or build anything
with `.custom((group, { THREE, M, PROPS }) => { ... })`.

| kind | what | opts |
|---|---|---|
| `baseplate` | a huge studded green plate, trees far away | `grass`, `trees: false` |
| `town` | grass, a road behind the actors (z -5 to -11), houses at z -17, trees, lamps, parked cars | `cars: false`, `city: true` (tall buildings far back) |
| `park` | grass, a sand path at z -3, trees, bushes, flowers, a fence | `grass` |
| `room` | a 10 x 9 m room: wood floor, back wall at z -4.5, side walls, a window, a ceiling light | `wall`, `floor`, `w`, `d`, `window: false`, `windowX` |
| `hallway` | a school hall: checker floor, lockers on the back wall (z -2.8), doors, posters, light panels | `wall`, `trim`, `lockers`, `floor`, `floor2` |
| `obby` | bright floating platforms over a glowing lava floor | |
| `empty` | sky and a grey plate | `floor: false`, `grass` |

All kinds take `light`: `day` (outdoor default), `sunset`, `night`, `indoor` (room/hallway default), `red`.

**Props** (`opts.at = [x, z]`, `rot` degrees, `scale`; most take `color`):
`house` (`roof`, `door`, `w`, `d`, `h`, `lit`), `tree` (`size`), `pine`, `bush`, `rock`, `flowers`, `lamp` (`on`),
`bench`, `car`, `fence` (`n`), `building` (`w`, `d`, `h`, `lit`), `sign` (`text`, `ink`, `wall`),
`bed` (`frame`), `desk` (`computer: false`, `screen`), `chair`, `table` (`w`), `sofa`, `tv` (`on`, `screen`),
`shelf`, `rug` (`w`, `d`), `window` (`w`, `h`, `y0`, `sky`), `door`, `poster` (`y0`), `lockers` (`n`),
`platform` (`w`, `h`, `d`; `at: [x, y, z]` to float it), `pad`, `coin` (`y0`), `chest`, `block` (`size: [w, h, d]`, `glow`).

## Looks
`R.look({ ... })` returns a look. `R.folk(i)` is ready-made look number i.

| key | values |
|---|---|
| `skin` | any colour (`"#f5cd30"` is the classic yellow) |
| `shirt`, `pants`, `shoes` | colours |
| `sleeves` | `short` (default) or `long` |
| `hair` | `short`, `spiky`, `long`, `bun`, `cap`, `bald` |
| `hairColor`, `capColor` | colours |
| `glasses` | `true` |
| `height` | 1 (adult), 0.8 for a kid |

## Shots
`R.shot(id, spec)`. One per scene id in `reel.json`.

| key | what |
|---|---|
| `place` | the place name |
| `frame` | camera helper: `{ on, size, angle, height, move, amt, side, lift, dist, fov }` (below) |
| `cam` | or exact camera keys: `[{ t: 0, pos: [x, y, z], look: [x, y, z], fov, roll }, { t: 1, ... }]`; a key can use `at` (a time) instead of `t` |
| `creep` | extra slow push-in, % of the distance per frame (default 0.1, max 25 %) |
| `dof` | background blur, 0 (off) to 16 (default 8) |
| `focus` | `[x, y, z]` to focus on, when it is not the look point |
| `light` | override the place's light for this shot |
| `kick` | a time or list of times: a short camera shake |
| `flash` | `true` (shot start) or a time: a white flash |
| `cast` | people (below) |
| `crowd` | a group, or a list of groups (below) |
| `boards` | pop-up text: `[{ text, at, until, pos: [x, y, z], color, size, front: false }]` |
| `fx` | effects: `[{ kind, at, pos: [x, y, z], n, dur, color }]`, kind `confetti`, `coins`, `poof`, `sparkle`, `hearts` |
| `update` | `(t, { cam, THREE, group, u }) => {}` runs every frame of this shot |

**frame**: `on` is `[x, z]`, `[x, y, z]` (y lifts the target: use `-0.32` for someone sitting), or a cast index.
`size`: `ews ws fs ms mcu cu ecu chest`. `angle`: degrees around the target (0 = straight in front, positive
moves the camera to the right). `height`: `eye` (default), `low`, `high`, `top`, or metres. `move`: `push`
(default), `pull`, `left`, `right`, `orbit`, `rise`, `crash` (fast push in the first 12 %), `still`. `amt`: how far
(default 0.25). `side` slides the look point sideways, `lift` raises it, `dist` scales the distance.

## Cast
`cast: [{ ... }]`

| key | what |
|---|---|
| `who` | a look |
| `at` | `[x, z]` |
| `y` | stand on something (metres) |
| `yaw` | degrees, 0 faces the camera side |
| `face` | `[x, z]`: turn toward this point instead |
| `path` | `[[x, z], [x, z], ...]`: walk (or `run: true`) from `from` to `to` (default: the whole shot); `endYaw` after arriving; `ease` 0 to 1 |
| `anim` | `idle talk walk run wave point cheer shock scared sad angry think facepalm shrug cross lookdown stretch dance jump sit sitsad lie laugh` |
| `expr` | `neutral smile grin laugh shock scared sad worried angry smug think cry dead blink sleep scream` |
| `act` | `[{ at, anim, expr }]`: change pose and/or face on a word |
| `talk` | `true` or `[from, to]`: the mouth opens and closes on each spoken word |
| `chest` | the number or text on the chest: `"41"` |
| `chestColor` | `green` (default), `red`, `gold`, `blue`, `white`, `pink`, `purple`, `orange`, or a hex colour |
| `chestAt` | `[{ at, text, color }]` switch the number on a word (it pops), or `[{ at, count: [0, 100], dur: 0.8, prefix, suffix, color }]` count it |
| `glow` | how bright the number glows (default 1.7) |
| `say` | chat bubbles: `[{ at, text, until | dur }]` |
| `tag` | a name tag over the head |
| `scale` | size (1 = adult) |

## Crowd
`crowd: { n, at: [x, z], size: [w, d], seed, looks, anims, expr, yaw, chests, chestColors, chestColor, walk: [dx, dz], run, scale }`.
Lists (`looks`, `anims`, `expr`, `chests`, `chestColors`) are used in turn. Without `looks`, each person gets a
ready-made look. `walk` makes everyone walk by that much during the shot.

## Other
- `R.onFrame((t, ctx) => {})` runs every frame of every shot.
- `R.W("word", fromSeconds)` returns when a word is spoken.
- `R.LIGHTS` holds the light presets (edit them before building places to change the look).
- Preview a moment in a browser: open `index.html?t=12.5` (served from the reel folder), or `?play`.
