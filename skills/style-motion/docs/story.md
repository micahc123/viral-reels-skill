# Writing a motion reel

This style sells a clear idea with clean pictures: one number, one chart, one card at a time. The voice is calm and
sure. The pictures do the work, so every line names something you can show.

## Three formulas that fit

**1. "You can now..." (tool or feature launch), 15-25 s**
1. Hook: "You can now [do the thing] from [one small input]." Show the input (a prompt box typing, a toggle).
2. Three short beats, each one a thing it makes: "[Thing one]. [Thing two]. [Thing three]." One scene each.
3. Proof: the result playing (the player on pastel) or a notification ("Render done").
4. Payoff: the price, the time saved, or a checklist. "And it's free." / "In under a minute."

**2. Data story (one surprising number), 20-35 s**
1. Hook: the number, as a question or a claim. A big rolling counter.
2. What it means: compare it to something people know (bars, the people grid: "1 in 3 of you").
3. Why: two beats, one chart each (a line going up, a ring filling).
4. Turn: the part that surprises ("but most of it happens on Fridays") with the box on that bar.
5. Rule: what the viewer should do with it.

**3. Before / after (a workflow), 20-30 s**
1. Hook: "This used to take [time]." A dark card with a slow, painful step.
2. The new way, step by step: prompt types, cursor clicks, toggle flips, check pops.
3. The result: the player or a toast. Payoff: the new time, as a counter.

## Rules for the words

- One short sentence per line, 6-10 lines. Each line is one scene, or two short lines share one.
- Name things you can draw: numbers, cards, charts, buttons, a video. Avoid abstract lines with nothing to show.
- Real numbers must be true and checkable. Demo numbers get a label on screen ("Example dashboard").
- Pick 3-6 words for `emph` (the words you'd stress out loud) and 1-3 for `box` (the key noun or the payoff).
- End on the payoff, not "follow for more".

## Scene recipes

| Beat | Ground | Pieces |
| --- | --- | --- |
| Input / hook | `grid` | `M.prompt` + `M.cursor` clicking send, two `M.card`s flying out with `M.tilt` |
| Big number | `white` | `M.counter` + a small grey label above it, `M.bars` or `M.line` below, `M.box` on the word that matters |
| Features | `dark` | 2-3 tilted dark cards (`M.card({ dark: true })` + `M.tilt`), a `M.toggle` or `M.toast` on the word |
| Emphasis | `beige` | one big serif word (`M.text` + `m-serif`), `M.box` around it, a `M.pill` or two |
| Result | `pastel` | `M.player` tilted and floating, `M.decor`, `M.like` on the payoff word |
| Payoff | `grid` | a checklist (`M.check` + `M.text`), the payoff word in the accent colour, `M.burst` |

Join scenes with `M.iris` (open from the thing that was just clicked) or `M.focus`. Alternate light and dark
grounds so each cut reads.
