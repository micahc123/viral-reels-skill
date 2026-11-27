# The animation kit (what scenes.js can use)

The canvas is 1080 x 1920. There is ONE paused GSAP timeline, `tl`, and every animation goes on it at an absolute time in seconds. That is what lets the renderer jump to any frame. Never use `setTimeout`, `requestAnimationFrame`, `Math.random()` (use fixed numbers), CSS transitions or videos that autoplay.

## Globals
| name | what |
|---|---|
| `SC["id"] = ({ cam, scene, s, e, lines }) => {}` | one function per scene id in reel.json. `cam` = the layer you add things to (it gets the camera moves), `scene` = the whole scene, `s`/`e` = start/end seconds, `lines` = the spoken lines |
| `tl` | the GSAP timeline: `tl.to(el, {...}, time)`, `tl.fromTo(el, from, to, time)` (use `immediateRender: true` for things that must be hidden before they enter) |
| `W("word", from)` | start time of the first spoken word that begins with "word", at or after `from`. Use `W("three", s)` inside a scene |
| `WORDS` | `[[word, start, end], ...]` for the whole reel |
| `D` | total length in seconds |
| `gsap` | GSAP 3 (`gsap.set` for starting states) |

## K helpers
Entrances and exits
- `K.add(parent, html)`: insert HTML and return the element
- `K.pop(el, t, d=0.45)`: scale in with a bounce
- `K.in(el, t, "up"|"down"|"left"|"right", dist=140)`: slide and fade in
- `K.fade(el, t)` and `K.out(el, t)`
- `K.words(el, t, gap=0.08, onWords=false)`: split a title into words and pop each one in. With `onWords=true` each word lands when it is spoken

Emphasis and life
- `K.shake(el, t, amt=18)` and `K.punch(el, t, scale=1.15)`
- `K.push(cam, s, e, 1.08)`: slow zoom across the scene. Use it in every scene (or `K.pan`)
- `K.pan(el, s, e, dx, dy)`, `K.float(el, s, e, amp, period)`, `K.spin(el, s, e, turns)`

Text
- `K.type(el, "text", t, cps=30)`: typewriter
- `K.count(el, from, to, t, d, fmt)`: number counter, e.g. `fmt = v => "$" + Math.round(v)`

Things
- `K.win(cam, { x, y, w, h, title, term })` returns `{ el, body }`: an app window, or a terminal if `term: true`
- `K.bars(cam, x, y, [{ label, v, color }], maxH)` returns `{ el, bs }`, then `K.grow(bs, t)`
- `K.arrow(cam, x1, y1, x2, y2)` returns a path, then `K.draw(path, t)`. `K.draw` works on any SVG path
- `K.cloud(cam, x, y, scale)`

Characters
- `K.char(cam, { x, y, h, color, flip, hat })` returns a bean character `{ el, eyes, mouth, arm, arm2 }`. `x, y` = its feet
- `K.talk(c, s, e)` moves the mouth on every spoken word. `K.blink(c, s, e)`, `K.idle(c, s, e)`, `K.wave(c, t)`, `K.hop(c, t)`
- Draw your own character as inline SVG with `<g class="eyes">` and `<g class="mouth">` and return the same object shape. `K.talk` and `K.blink` then work on it (see the bread in `examples/stale-bread/scenes.js`)

## CSS classes (template/kit.css)
`center` (full-width flex row: set `top`), `abs`, `title` (big headline; `<em>` = accent colour), `sub`, `card`, `pill`, `big-num`, `stamp`, `win`/`term`, `bars`, `photo` (set `background-image`), `cloud`.
Theme variables: `--bg --bg2 --ink --accent --accent2 --card --head --body --line`, plus `--capon` (caption highlight), `--capfont` and `--captransform` for captions. Override any of them in reel.json `"theme"`. Add extra CSS with reel.json `"css"`.
Fonts included (SIL Open Font License): Archivo Black, Fredoka, Fraunces, Inter, JetBrains Mono (`"JBM"`).

## Layout numbers
- Captions: y 1330-1530 (keep visuals out of there)
- Safe for visuals: x 80-1000, y 150-1290
- The cartoon ground line sits at y ~1190. Stand characters there.

## Images
Put your own images (or ones you have rights to) in the reel folder and use `<div class="photo" style="background-image:url(img/x.jpg)">`. Animate them with `K.push`/`K.pan` (Ken Burns). Don't hotlink images from websites.
