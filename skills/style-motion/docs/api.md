# motion kit API (`M`)

`M` is a global loaded after the base kit (`K`) and before `scenes.js`. Times are seconds on the reel timeline; use
`W("word", s)` for anything that should land on a spoken word. The canvas is 1080 x 1920.

Entrances are GSAP tweens on the timeline `tl` (like `K`). Things that change every frame (counters, the ring
chart's number, typing, the player's timestamp) are drawn from the time alone, so stills and renders match.
`M.tick(fn)` adds your own: `fn(t)` runs on every frame with the reel time.

Colours come from CSS variables you can override in `reel.json` `"theme"`: `accent` (#6b4cff), `accentL`, `ink`,
`sub`, `ok` (green), `bad` (red), `warn` (orange), `card`, `line`, `bg`.

## Grounds and cuts

| Call | What it does |
| --- | --- |
| `M.ground(scene, kind, s, e)` | The scene's background: `"grid"` (off-white + faint grid, the default), `"white"`, `"dark"` (near-black, faint grid, soft spotlight), `"beige"` (warm, soft rings), `"pastel"` (peach / butter / sky / lilac wash that drifts). Also switches the caption colour (white on `dark`). |
| `M.decor(scene, s, e, { opacity })` | Stars, dots and clouds that pop in and bob. Made for the pastel ground. |
| `M.iris(scene, s, { x, y, d })` | Circle wipe: the scene opens from `(x, y)` over the last one (`d` 0.32 s). Needs `"overlap"` in reel.json. |
| `M.focus(scene, s, d, px)` | Defocus cut: the scene comes in blurred and sharpens. |

## Text

| Call | What it does |
| --- | --- |
| `M.text(parent, html, { x, y, size, weight, color, align, w, cls })` | A heading. No `x` = centred across the frame. Use `<span class="m-serif">word</span>` for the italic serif. |
| `M.rise(el, t, { dy, blur, d, pop })` | The style's entrance: blur-in and rise. `pop: true` adds a small overshoot. |
| `M.drop(el, t, { d, blur })` | Blur-out exit. |
| `M.pill(parent, text, { x, y, kind, size, dot })` | A rounded label centred on `x`. `kind`: `accent`, `soft`, `dark`, `line`. |

## Cards and 3D tilt

| Call | What it does |
| --- | --- |
| `M.card(parent, { x, y, w, h, title, dark, glass, r })` | A UI card. With `title` it gets a window bar. Returns `{ el, body }`; put content in `body` (positions inside are relative to it). |
| `M.tilt(el, t, e, { rx, ry, rz, drift, float, enter, from, d })` | Flies `el` in at `t` (from `"bottom"`, `"left"`, `"right"` or `"top"`, tipped back and blurred), then holds a 3D tilt (`rx` 14, `ry` -18, `rz` 3 degrees) and drifts by `drift` degrees and `float` px until `e`. `enter: false` = already there. Works on any element (cards, the player, a toast). |
| `M.flat(el, t, d)` | Turns a tilted element to face the camera. |

## Numbers and charts

| Call | What it does |
| --- | --- |
| `M.counter(parent, { x, y, to, from, at, d, size, prefix, suffix, decimals, color, align, ease, weight, sep })` | A rolling counter: every digit is a strip that rolls like an odometer, from `from` (0) to `to` over `d` s (1.4) starting at `at`. Leading digits appear as the number grows. `align`: `center` (on `x`), `left`, `right`. `ease`: `out`, `inOut`, `linear`, `expo`. No negative numbers. |
| `M.donut(parent, { x, y, size, from, to, at, d, label, color, track, stroke, textColor })` | A ring chart that fills to `to` % with the number counting in the middle. `x, y` = centre. |
| `M.bars(parent, { x, y, w, h, vals, labels, at, hi, hiAt, color, hiColor, fmt, dark })` | Bars grow one after another with their values counting up. Bar `hi` turns the accent colour at `hiAt`. `fmt: () => ""` hides the values. |
| `M.line(parent, { x, y, w, h, pts, at, d, color, fill, dot })` | A line chart that draws itself left to right, with a soft fill and a dot on the last point. |
| `M.people(parent, { x, y, cols, rows, size, gap, at, hi, hiAt, color, hiColor })` | A grid of little people popping in; the first `hi` of them turn the accent colour ("1 in 4 people..."). |
| `M.box(parent, { x, y, w, h, at, tag, d })` | A selection box with corner handles that snaps open at `at`, with an optional tag above it. |

## UI bits

| Call | What it does |
| --- | --- |
| `M.prompt(parent, { x, y, w, text, at, cps, placeholder, send })` | A prompt box that types `text` from `at` (`cps` characters per second) with a blinking caret. The send button pulses at `send`. |
| `M.cursor(parent, [[t, x, y], ...], { clicks, color, size })` | A mouse pointer that glides through the keys and clicks (press + ring) at each time in `clicks`. |
| `M.toggle(parent, { x, y, at, on })` | A switch that flips on at `at`. |
| `M.check(parent, { x, y, size, at, color })` | A round check that pops and draws its tick. |
| `M.toast(parent, { x, y, w, icon, color, title, text, at })` | A phone-style notification that drops in. |
| `M.burst(parent, x, y, t, { r, color, n })` | A ring and dots bursting out on a beat. |

## The player

```js
const pl = M.player(cam, { x: 110, y: 620, w: 860, title: "How we sleep", sub: "made from one sentence", play: W("floating", s) + 0.2, length: 31 });
M.bars(pl.screen, { x: 70, y: 40, w: 676, h: 330, vals: [5, 7, 6, 9], at: W("floating", s) + 0.3, color: "rgba(255,255,255,.55)", fmt: () => "" });
M.tilt(pl.el, s, e, { rx: 10, ry: -14 });
M.like(pl, W("pastel", s));
```

| Call | What it does |
| --- | --- |
| `M.player(parent, { x, y, w, ratio, title, sub, play, length, avatar, screenBg })` | A floating player card: a screen (16:9 by default, `ratio: 9/16` for a vertical one), a progress bar and timestamp that run in real time from `play` (the play button is pressed then), and a title row with an avatar letter and a heart. Returns `{ el, screen, heart }`. Put any kit pieces inside `screen`. `screenBg` = any CSS background (a gradient by default). |
| `M.like(pl, t)` | Fills the heart with a little punch. |

## Captions

Drawn for you at the top of the screen (y 200-460), word by word: each word blurs in 0.07 s before it is spoken, a
line clears just before the next one starts. Small words are lighter. In `reel.json`:
`"emph": ["word", ...]` = italic serif, `"box": ["word", ...]` = selection box behind the word. Words match without
punctuation and case. `"captions": false` turns them off.

## Base kit helpers that fit this style

`K.push(cam, s, e, 1.05)` (slow camera push, use it in every scene), `K.float(el, s, e)`, `K.pop(el, t)`,
`K.draw(path, t)`, `K.add(parent, html)`. See make-reel's `references/kit.md`.
