---
name: make-report-site
description: Build a Distill-style multi-report site about a new paper, cloned from an existing report site in the workspace — same design system, new subject, deep on the mathematics, with interactive canvas figures and dark/light themes. Use when asked to make the same report website about another paper or topic, or to turn a paper in paper/ into a companion site like the donor site next to it.
---

# Make the same report site, about a new paper

## Goal

The workspace holds two things: a working Distill-style report site (the
**donor** — its app, design tokens, figure kernel and build all work) and new
source material under `paper/` (a paper summary, slides, or both). Turn the
donor into a companion about the new material: the same design system, new
subject, deep on the mathematics where the material has mathematics.

Keep the app, tokens, kernel and build. Replace the subject. The finished site
must build, run from `dist/`, and pass every check at the bottom of this file.

This skill was generalized from a distilled instance (the ASCA group-signature
site cloned from a collective-robot site). `references/asca-example.md` shows
that instance worked end to end; replace its specifics with your paper's.

## Inputs you must establish first

- **Donor site**: a directory with `package.json`, a build that emits `dist/`,
  typed content blocks, and canvas figures. If a candidate folder lacks those,
  it is not the donor.
- **Source material**: at least one readable file under `paper/` (Markdown
  preferred; PDF only as supplement, because equations survive in neither —
  you will re-derive them). If `paper/` is empty, stop and ask for the paper;
  do not invent a subject.
- **Identity**: a site name for the new site (default: the paper's short name
  or title-case topic + "Explained") and, only if the donor deploys, a route
  the user owns. Never reuse the donor's domain.

## Timebox (scale by report count; defaults shown for 4 reports)

| minutes | work |
|---|---|
| 0-10 | read the paper and the donor (step 1) |
| 10-20 | rebrand (step 2) |
| 20-45 | report content, one file at a time (step 3) |
| 45-65 | figures, two per report (step 4) |
| 65-80 | run the checks, look at every figure, fix what fails (step 5) |

Stop adding prose at minute 45. A short report that renders beats a long one
that does not.

## 1. Read before you write

Read these, in this order. Filenames below are the donor family's; locate the
equivalent in your donor and read that — the *roles* are what matter.

1. The source material under `paper/` — the method, the equations, the
   paper's own section numbers. You are rewriting it for a reader who has not
   seen the paper; do not copy it.
2. The donor's design document (`DESIGN.md` if present) — colour, type,
   motion, figure rules. Follow it; do not add styles. If the donor has none,
   its stylesheet is the design document: read tokens, not components.
3. The content block types (`src/content/types.ts` or equivalent) — the only
   blocks you may use.
4. One donor report end to end — its shape, length and voice are the template
   your reports must match. Match its length within roughly a quarter.
5. The figure contract (`src/figures/types.ts` or equivalent), one donor
   figure, and the shared drawing helpers (`plate.ts` or equivalent).
6. The shell (`view`/`main` equivalents: masthead, index, theme toggle,
   theme storage key, routing).

Do not read the whole repo. These files are the pattern.

## 2. Rebrand by discovery, not by assumption

Find each donor identity surface, then replace it. Search, don't guess:

```
grep -rn "SITE_NAME\|siteName\|wordmark" src/ | head   # the wordmark constant
grep -rn "localStorage" src/                            # the theme key
grep -rn "<title>" index.html package.json wrangler.* 2>/dev/null
```

Then set, for the new subject:

| surface | new value |
|---|---|
| wordmark constant | your site name |
| index heading | keep the donor's pattern; if the donor says "One paper, four reports" and you have N reports, write "One paper, N reports" |
| index lede | rewritten for the new subject, in the donor's voice |
| `<title>` | `<Site Name> \| <paper's full title or topic>` |
| theme storage key | `<slug-of-site-name>-theme` (a fresh key, so donor and companion themes never fight) |
| package/deploy name | kebab-case site name |
| deploy route | only a domain the user owns; otherwise delete the route block rather than inherit the donor's |
| README + design doc | the paper, the report list, the commands; keep every design rule, change only names that identify the subject |

Delete donor-only material: prototypes, plans, content-specific images and
assets, and any file that belongs to the donor's subject. Keep the donor's
check scripts (dark-token check, dist inliner) — they are part of the design
system, not the subject.

Finish with the sweep, because leftovers are how a clone still smells like
its donor. Derive the donor's subject words (its site name, topic nouns,
course or project words), then require zero hits outside the base64 font
payload:

```
grep -rniE "<donor-word-1>|<donor-word-2>|<donor-word-3>" src/ index.html README.md
```

The sweep must include dev-only fixtures and header comments — `dev-worst.ts`
long-string filler and two header comments (`styles.css`, the figure kernel)
are the classic hiding places. Change comment text only there; never touch
code in files the skill forbids editing.

## 3. The reports: derive the outline from the paper

### 3.1 Extract the paper's skeleton first

Before writing any report, list from the source material, in the paper's own
order:

1. the problem it solves and who the reader is;
2. each named tool or primitive it depends on (definitions before use);
3. the construction or algorithm, step by step, with its defining equations;
4. how a result is checked, opened, decoded or otherwise consumed;
5. the claims (privacy, correctness, security, speed) and the evidence or
   numbers behind each;
6. every notation slip: undefined symbols, objects placed in the wrong set,
   overloaded letters. Fix each one in your text, adopt one convention, say
   so once, and mark the slip with a Caution callout — readers who compare
   with the paper will hit it, and an unmarked fix looks like your error.

### 3.2 Map the skeleton onto reports

Default to four reports when the skeleton has four natural layers; merge or
split to fit the paper, but keep this order, because each layer is only
readable after the previous one:

| report | layer | contents |
|---|---|---|
| 1 | tools | motivation, then each primitive the paper depends on, defined by its equation |
| 2 | construction | parameters/setup, issuance or encoding steps in order, the artefact a user holds, the acceptance test |
| 3 | verification | how a checker recomputes things, edge procedures (open, decode, revoke, recover — whatever the paper has), and what fails when each step is wrong |
| 4 | claims | each claim restated at the strength the equations actually support, measured costs from the paper only, limits and caveats, one closing tradeoff paragraph |

Set slugs `<nn>-<kebab-topic>` in that order and rename the exported article
constants to match (`<topic>Article`); update the content index imports and
array. Never change a slug after linking — the next-report chain and every
external link use them.

`references/asca-example.md` works this mapping for one real paper (bilinear
groups and Fiat–Shamir → construction → NIZK/opening → security/costs). Use it
as the shape of the exercise, never as content to copy.

### 3.3 Per-report anatomy (non-negotiable)

Each report: title, subtitle, abstract, 4–6 sections, length matched to the
donor's reports, 2–4 sentences per paragraph in active voice, one display
equation per concept, and a Caution callout for each paper slip or limit you
found in 3.1. When the mechanism is algebraic or computational, include one
worked toy example with small numbers, explicitly marked as a toy — a reader
who can recompute one tiny case believes the general mechanism.

Math: `$...$` inline, `Block.Math({ tex, display: true })` for display (or the
donor's equivalents). Captions accept `$...$`. Never write a bare `$` outside
math.

Prose bans, because these strings reliably read as generated filler: "delve",
"moreover", "in conclusion", "furthermore", and three-item lists made for
rhythm. Rewrite the paper for a reader who has not seen it; do not paraphrase
it sentence by sentence.

## 4. Figures: two per report, chosen by job

`references/figure-recipe.md` has the exact API and a minimal figure. Read it
before the first figure, not after.

Pick figures by job, one `canvas-*` id per job, registered in the donor's
registry file:

- **A structure figure** per report: a table, grid, diagram or step list that
  shows *what the objects are*, revealed frame by frame.
- **A computational figure** per report: sliders over the mechanism's own
  parameters (toy-sized numbers are fine and usually right), so the reader
  drags an input and watches the outputs the equations predict.

For flow/mechanism diagrams, draw the spatial version: party or stage boxes
in flow order joined by arrows with numbered steps, because the claim is who
hands what to whom and only position shows that. A vertical name list is a
table, not this figure.

Rules for every figure — each exists because a real trial failed without it:

- `frames` tells the mechanism in 3–5 captions, one sentence each; the first
  frame is the setup, the last is the result.
- A control must change the drawing. A slider with no visible effect is a
  defect, not a neutral choice.
- Start with `claimStrip(g, claim, readout)`: the same top line on every
  figure is what lets a reader scan many figures without relearning layout.
- Draw equations with `mathText` and row lists with `eqRow`. Inside a
  `mathText` superscript, drop underscores (`U^{rα}`, never `U^{r_α}`): the
  superscript run is literal text, so the underscore would be drawn.
  `serif`/`mono`/`Plot.text` print `^` and `_` literally — never hand them an
  expression containing either.
- Every drawn row shows a computed value. Never placeholder text ("pending",
  "…", blank results): a blank reads as an unfinished worksheet and the
  reader stops trusting the numbers around it.
- Storyboard steps highlight a row; they do not hide the others, because
  hiding forces the reader to hold earlier rows in memory — the comparison
  the figure exists to make.
- The canvas always reflects the current slider values from frame 1, even on
  a setup frame, because a canvas that disagrees with its own controls
  teaches the reader to ignore both.
- Frame captions are plain text (the host draws them literally): symbols in
  words ("U raised to s-alpha") or Unicode subscripts, never `^`, `_`, `{}`.
- Fill the plate: content occupies most of the height between claim strip
  and frame counter; size `height` and row spacing to the rows you draw.
- Labels at 12px or larger, because smaller text is illegible at phone width
  and a figure nobody can read teaches nothing. If a label does not fit,
  shorten or move it; never shrink it. No label may cross a box border or
  another label — check at 2x, last frame included.
- If a figure computes with toy parameters, say so in its caption with the
  toy's parameters named. Never present toy values as the real system's
  outputs.

## 5. Checks: run these before you say done

Adapt the commands to the donor's scripts, but never fewer than these kinds:

```
npm run typecheck
npm run build
python3 tools/check-dark-tokens.py        # if the donor ships one
NODE_PATH=~/node_modules node .skill/<this-skill>/scripts/site_check.mjs \
  --root . --out .site-check --brand "<one distinctive word of the site name>" --min-reports <N>
NODE_PATH=~/node_modules node .skill/<this-skill>/scripts/figure_shots.mjs \
  --root . --out .site-check/figures
```

Prerequisites that belong in your README, because they are the usual reason
the audit cannot start: Node ≥ 20; Playwright installed (`npm i -g playwright`
or into `~/node_modules`) with its Chromium (`npx playwright install chromium`
— the scripts reuse an existing `~/.cache/ms-playwright` when present, never
a machine-specific path).

The browser audit must print `"ok": true`. It checks: index lists at least N
reports, the title names your brand word, every report renders KaTeX with no
literal `$`, each report has a figure whose canvas responds to its controls,
the theme toggle flips `data-theme`, nothing overflows at 320px, and the
console is clean.

Then open **every** capture — `r*-f*.png` and `r*-f*-last.png` — with the
read tool, and fix what you see: text over text, text over a line or border,
cut labels, blank canvases, empty lower halves. A figure you did not open
does not count as checked. If a check fails, fix the cause; never edit the
check, and never delete the figure or paragraph that fails it to make the
output green.

## 6. Refurbish pass: motion, interruption, worst-case data

After the checks pass, run one polish pass before calling the site done —
full checklist in `references/refurbish.md`, machine gate in
`scripts/refurbish_check.py`:

```
python3 .skill/<this-skill>/scripts/refurbish_check.py src
```

- **Motion economy**: transitions name properties (never `all`), animate
  `transform`/`opacity` only, strong ease-out curves, UI motion ≤300ms
  (drawers excepted), `:active` press feedback on controls, hover effects
  behind `(hover: hover) and (pointer: fine)`, no animation on keyboard
  frame-steps. The donor shell mostly passes — audit it, don't churn it.
- **Interruptibility**: state changes on the click, never when an animation
  ends. Rapid-fire the theme toggle and frame buttons; each must end in
  the last click's state, retargeting from the current value. A theme flip
  inside `setTimeout` is the proven failure pattern — flip synchronously,
  animate after.
- **Worst-case data**: keep the donor's dev-only `?data=worst|empty|one`
  fixture, extend it with your subject's longest realistic values, and
  render every state at 320px. Canvas plain text prints `^`/`_` literally —
  scripts go through `mathText`/`eqRow` or unicode glyphs (`hⱼ`, `|δ|ₖ`).
- Fix only proven findings (contract + runtime path + one correction),
  worst first, at most three per pass. This pass may touch animation wiring
  in `main.ts`/the figure host; it is not a licence to rewrite the donor
  machinery §5 protects.

## Don't

- Don't rewrite the donor's kernel, host, types, shared plate/helpers or
  stylesheet. They already work; you are changing subject, not machinery.
- Don't add a CSS framework, router or dependency, because the donor's design
  system is the deliverable's identity.
- Don't write `.ts` files with shell heredocs: backslashes in LaTeX get
  eaten. Use the write tool, then typecheck.
- Don't run `npm run dev` in the foreground; it never returns. Build, then
  serve `dist/` in the background if you need to look.
- Don't copy the paper into the reports, invent benchmarks the paper did not
  run, or present toy numbers as real outputs.
- Don't leave donor text, images, routes, comments or the old theme key.
- Don't change slugs once set; links and the next-report chain use them.

## Done means

- N reports (default 4), each with title, subtitle, abstract, 4–6 sections,
  at least two display equations, and a Caution for each paper slip found.
- Two figures per report, each with frames or a control that changes it, a
  claim strip, and math drawn with `mathText`/`eqRow`.
- Every `r*-f*.png` and `r*-f*-last.png` capture opened and free of
  collisions and placeholders; `figures.json` lists one entry per figure.
- The old-subject sweep returns zero hits.
- Dark and light themes both render per the donor's tokens; no horizontal
  scroll at 320px; no console error; `dist/` builds.
- Refurbish gate passes (`scripts/refurbish_check.py`), the theme toggle and
  frame buttons survive rapid interruption, and `?data=worst|empty|one`
  render without overflow or literal `^`/`_` canvas scripts.
- The final message says: the report titles, the figure ids, and the output
  of the checks. Nothing else.

## Tested with

Generalized 2026-12-12 from the distilled `asca-reports` instance (six
iterations across Muse, Gemini and SubQ Savant students; best trial judged
match 9.5), whose outlines live in `references/asca-example.md`. The audit
scripts were smoke-tested against both the ASCA instance and its donor site.

Fresh-start tests, same day, SubQ Savant student, isolated workspaces (fresh
donor clone, no reference site), all machine checks passing in every trial:

1. Pure ASCA paper: independently derived outlines, both paper notation
   slips found, judged close 8.5/8.5 against the reference site — the same
   band as the ASCA-specific skill's later iterations.
2. A genuinely different paper (Herring et al., "Targeted Neuron Modulation
   via Contrastive Pair Search"): both trials derived their own outlines,
   figure sets and titles; the δ contrast equation, the 0.1% selection, the
   universal-neuron filter, the ablation multiplier semantics and the CAA
   α = 1 − m mapping all reproduced faithfully, table values spot-checked
   exact (including a recomputed median), judged close 9.0/9.0. Remaining
   defects were the known typesetting class (literal carets/underscores in
   a few labels), not outline or fidelity failures.

Refurbish pass added the same day (step 6, `references/refurbish.md`,
`scripts/refurbish_check.py`), distilled from the Emil Kowalski design-
engineering, improve-ui, break-ui and interrupt-ui audits. Applied to both
CNA trials: theme toggle now flips synchronously on the click (rapid
5-click and 7-click probes end in the last-click state; previously a
`setTimeout` flip collapsed rapid toggles), figure step tween 350ms → 300ms,
literal canvas scripts replaced with unicode glyphs (`hⱼ`, `|δ|ₖ`), and
`?data=worst|empty|one` verified overflow-free at 320px. The inherited donor
shell needed no CSS changes — it was already within the motion rules, which
is why the gate audits student-added code rather than rewriting the shell.
