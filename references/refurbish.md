# Refurbish pass: motion, interruption, worst-case data

Run after the §5 acceptance checks pass, before you call the site done. The
checks prove the site works; this pass makes it feel finished. Four gates,
each proven on the CNA transfer trials (both scored close 9.0 *before* this
pass existed; the defects below are what it found anyway).

Rule for all four: **only fix what you can prove.** A finding needs a
contract (a rule or a contradiction visible in the rendered page), a runtime
path (the code actually reaches that surface), and one deterministic
correction. Anything else is a candidate — discard it. Report findings as a
Before/After table, worst first, then fix.

## Gate 1 — Motion economy (Emil Kowalski)

The donor shell already passes almost all of this; audit it, don't churn it.
Your new code (figures, controls) is where violations creep in.

| Smell | Rule |
| --- | --- |
| `transition: all …` | Name properties. Animate `transform`/`opacity` only. |
| `scale(0)` entrance | Start at `scale(0.95)` + `opacity: 0`. Nothing appears from nothing. |
| bare `ease-in` | Feels sluggish. Use a strong ease-out, e.g. `cubic-bezier(0.23, 1, 0.32, 1)`. Travel (moving on screen) is `ease-in-out`. |
| UI motion > 300ms | 100–200ms for controls/tooltips; drawers, sheets and toasts may reach 500ms. Figure frame-steps are explanatory motion: ≤300ms. |
| Hover effect without media gate | Wrap in `@media (hover: hover) and (pointer: fine)` or touch devices stick. |
| Missing `:active` on a pressable | `transform: scale(0.97)` within 100–160ms. |
| Popover `transform-origin: center` | Scale from the trigger (`var(--transform-origin)`). Modals stay centered. |
| Animation on keyboard steps | None. Arrow-key frame steps land instant; pointer steps may tween. |
| Keyframes on a rapidly re-triggered element | CSS transitions retarget mid-flight; keyframes restart from zero. |

## Gate 2 — Interruptibility

Every animation must survive being interrupted halfway. Test at full speed
and slowed 2–5×, and record what breaks:

- **Theme toggle 5× in one second** ends in the last click's state. Proven
  defect pattern: flipping inside `setTimeout(flip, 100)` — the second
  click reads the not-yet-flipped DOM, computes the same target, and two
  toggles collapse into one. Fix: state changes on the click; the
  animation (fade-up, 180ms ease-out) runs after and retargets from the
  current opacity.
- **Frame step mid-tween**: clicking Next during a tween retargets from
  the current `t`, never restarts from the last frame's start. (Donor host
  already does this — keep it that way when you touch the host.)
- **Slider drag during a tween** cancels the tween and lands on the slider
  value instantly.
- **Drawer**: Escape halfway closes, focus returns to the trigger; clicks
  pass through the backdrop as soon as closing starts (`pointer-events:
  none` on `[data-ending-style]`).
- Never disable the button, ignore the click, or queue input behind an
  animation. The animation shows the state; it never decides it.

## Gate 3 — Worst-case data (break it before readers do)

The donor pattern is a dev-only fixture at the data boundary
(`src/dev-worst.ts`, `?data=worst|empty|one`, `import.meta.env.DEV` gate) —
components are never hand-edited to fake a break. Keep it, extend it with
your subject's worst realistic values (longest plausible title, unbreakable
URL, count of exactly 1, zero reports), and flip through every state at
320px and at 200% zoom. Check the failure signatures:

- flex/grid children need `min-width: 0` (`minmax(0, 1fr)`); fixed boxes
  and avatars need `flex-shrink: 0`; emails/URLs need `overflow-wrap:
  anywhere`; badges need `white-space: nowrap`.
- Numbers that update or align in columns: `tabular-nums` (donor shell has
  it — verify your new readouts do too).
- Counts: pluralize properly ("1 report", "0 reports" — never "1 reports").
- Canvas text does not inherit any of this. Plain `serif`/`mono` draws
  print `^` and `_` literally: scripts go through `mathText`/`eqRow`, or
  use unicode glyphs in mono details (`hⱼ`, `δⱼˡ`, `|δ|ₖ`, `k²`). Code
  identifiers (`down_proj`) are names, not math — keep them literal.

## Gate 4 — Proven findings only

Before fixing, re-open every cited source and try to falsify it: wrong
line, rule doesn't govern this surface, deliberate difference, or two
defensible corrections → discard. One row per root problem, highest
leverage first, at most three per pass. Everything else is taste — leave
it. (On the CNA trials this gate killed most candidates: the inherited
shell was already Emil-clean, so the pass fixed four things, not forty.)

## Machine gate

```
python3 .skill/<this-skill>/scripts/refurbish_check.py src
```

Fails on: `transition: all`, `scale(0)`, bare `ease-in`, >300ms UI motion
outside `rfl-` drawers, `setTimeout(... flip)` theme toggles, `^` in plain
canvas text, `_` scripts in plain stage details. It is a regression floor,
not a taste judge — Gates 1–3 above are the judgment.
