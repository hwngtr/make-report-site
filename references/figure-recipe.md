# Figure recipe

A figure is a `FigureSpec` object in `src/figures/0N.ts`, added to that file's
exported array. `src/figures/registry.ts` already spreads all four arrays, so
nothing else needs editing.

```ts
import { Plot } from './kernel'
import { box, claimStrip, mathText, mono, numParam, serif } from './plate'
import type { FigureSpec } from './types'

export const figures01: ReadonlyArray<FigureSpec> = [
  {
    id: 'canvas-toy',
    title: 'Damped cosine',
    summary: 'A wave whose envelope decays with the slider; the frames show the envelope closing.',
    controls: [
      { kind: 'Slider', id: 'decay', label: 'Decay', min: 0, max: 1, step: 0.05, value: 0.3, unit: '' },
    ],
    frames: [
      { caption: 'The full envelope: amplitude 1 at the left edge.', t: 0 },
      { caption: 'Half the envelope has closed; the wave keeps its period.', t: 0.5 },
      { caption: 'At the right edge the envelope is near zero.', t: 1 },
    ],
    height: (w) => (w < 560 ? 300 : 240),
    draw: (g, params, frame) => {
      const decay = numParam(params, 'decay', 0.3)
      /* The claim strip owns the top 48px. Start the drawing below `top`. */
      const top = claimStrip(g, 'Envelope decays, period holds', `decay ${decay.toFixed(2)}`)
      const x0 = 24
      const x1 = g.w - 24
      const y0 = top + 12
      const y1 = g.h - 30
      box(g, x0, y0, x1 - x0, y1 - y0)
      g.ctx.save()
      g.ctx.beginPath()
      for (let i = 0; i <= 120; i += 1) {
        const u = i / 120
        const env = Math.exp(-decay * 5 * u) * (1 - frame.t * 0.5)
        const x = x0 + u * (x1 - x0)
        const y = (y0 + y1) / 2 - Math.cos(u * Math.PI * 6) * env * (y1 - y0) * 0.36
        if (i === 0) g.ctx.moveTo(x, y)
        else g.ctx.lineTo(x, y)
      }
      g.ctx.strokeStyle = Plot.COLOR.system
      g.ctx.lineWidth = 2
      g.ctx.stroke()
      g.ctx.restore()
      /* An exponent in the bottom margin, typeset by mathText. */
      mathText(g, 'A(t) = e^{-0.3t}', x0, y1 + 14, 'left', Plot.COLOR.muted)
      mono(g, `frame ${frame.index + 1}`, g.w - 16, g.h - 12, 'right', Plot.COLOR.muted)
    },
  },
]
```

## The contract

- `draw(g, params, frame)`: `g` is `{ ctx, w, h, dpr, canvas }` in CSS pixels.
  Never assume 880x300; lay out from `g.w` and `g.h`.
- `params` holds slider values by `id` and the checked radio value by `name`.
  `numParam(params, 'decay', 0.3)` returns a number with a fallback.
- `frame` is `{ index, t, ambient }`. `t` runs 0..1 across the storyboard; use it
  for continuous reveals. Keyboard steps are instant, pointer steps tween.
- `frames` needs at least two entries to show the step controls. A figure with
  no frames redraws on control changes only.
- `height` is a function of the live width: use a taller layout under 560px.
- Colours come from `Plot.COLOR` (`system`, `counter`, `reference`, `ink`,
  `muted`, `rule`, `grid`). Never write a hex value.

## Text and math

- `claimStrip(g, claim, readout)` draws the one-line claim and a muted readout,
  and returns the y where the drawing should start (48). Every figure uses it.
- `mathText(g, text, x, y, align, color, size, font, weight)` is the only helper
  that typesets `^` and `_`. It renders `T_1^{-c}` with a real subscript `1` and
  superscript `-c`. Use it for every symbol with an index or an exponent.
- A superscript run is literal text: it cannot contain a subscript. Inside
  `^{...}`, drop the underscore and write the name with its Greek letter
  directly: `U^{rα}`, `U^{sα}`, never `U^{r_α}` (which draws the underscore).
  Subscripts only at base level: `s_{α}` alone, `T_1^{-c}` with a plain `-c`.
- `eqRow(g, y, w, name, expr, result, color)` draws one equation row: name left,
  expression in the middle, result right. Under 520px the expression drops to a
  second muted line instead of colliding.
- `serif` and `mono` draw plain text. They print `^` and `_` literally, so give
  them names and numbers, never an expression.
- Sizes: 12px or larger everywhere. `Plot.SIZE.label` for names, `tick` for
  numbers, `claim` for the strip.

## Placement

- Top 48px: the claim strip. Bottom 24px: the frame counter. Nothing else.
- Leave a 16px margin at every plate edge.
- A label sits in its own row or 8px past the end of its line. Never put a
  label where a data line can pass through it; if the line reaches the label,
  move the label to the margin or shorten it.
- Control labels are drawn by the host above the canvas, one per slider. Keep
  each under 20 characters, and leave `unit` empty unless it is one or two
  characters.
- No placeholder text. Words like `pending`, `…`, or a row name with an empty
  result column read as an unfinished worksheet. If a storyboard reveals rows
  step by step, later rows are simply not drawn yet, and `height` plus the row
  spacing are sized so the drawn rows fill the plate between the claim strip
  and the frame counter.
- The drawing and the controls never disagree. Whatever the sliders currently
  say, the canvas highlights and computes from those values on frame 1 too.
- A flow diagram draws boxes in space: parties left to right, arrows between
  them carrying the step number. Vertical name lists belong in prose.
- Storyboard frames highlight, they do not reveal-and-hide. All rows are drawn
  on all frames; the frame's step only changes which row is emphasised. Hiding
  rows forces the reader to hold the earlier rows in memory, which is exactly
  the comparison the figure exists to make.
- Frame `caption` strings are plain text. No `^`, `_`, or `{}` LaTeX notation
  in them: spell the symbol out or use Unicode subscripts. (Block captions in
  the content files are different: they accept `$...$` KaTeX markup.)

## Checks a figure must pass

1. It compiles: `npm run typecheck`.
2. It draws something on first paint (not blank, not all one colour).
3. Pressing `Next frame` changes the canvas.
4. A slider at min and at max draws two different canvases.
5. The last frame's caption names the result the reader should see.
6. Nothing is drawn outside `0..g.w` / `0..g.h`; labels have 16px of margin.
7. Its `r*-f*.png` capture from `figure_shots.mjs` shows no text over text and
   no text over a line.
8. Every row carries a computed value (no `pending`, no blank result column),
   and the drawn content fills most of the plate height.
9. The capture's highlight matches the slider values printed above the canvas.
