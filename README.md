# make-report-site

Point an agent at two things: an existing Distill-style report site, and a new
paper. Get back the same website, about the paper — deep on the mathematics,
with interactive canvas figures and dark/light themes.

This is an agent skill (a `SKILL.md` plus two audit scripts), written for the
OpenCode and Antigravity harnesses. It was generalized from a distilled
instance — an ASCA group-signature site cloned from a collective-robot site,
built over six judged trial iterations — so the method, the figure contract
and the failure catalogue are the tested part; the worked example is in
[`references/asca-example.md`](references/asca-example.md).

## What you need

- An agent harness that reads skills (OpenCode or Antigravity), with a model
  you trust for long-form writing.
- Node ≥ 20.
- A **donor site**: a working report site with typed content blocks and canvas
  figures that builds to `dist/`. Any site built on that pattern works — the
  skill discovers the donor's equivalents rather than assuming filenames.
- The **source material** in a `paper/` folder next to the donor clone:
  Markdown preferred (equations in PDFs do not survive extraction — plan to
  re-derive them from the surrounding text).
- For the browser audit: Playwright with Chromium
  (`npm i -g playwright && npx playwright install chromium`, or a
  `~/node_modules` install). The scripts reuse an existing
  `~/.cache/ms-playwright` when present.

## Setup: prepare the starting state

The skill works in a workspace containing both inputs, for example:

```
my-new-site/
  donor-site/        # clone of the existing report site, npm ci done
  paper/
    paper.md         # the new paper (or your summary of it)
    slides.pdf       # optional supplement
```

Then copy or clone the donor as your working site and run the skill there.
The skill does the rest: rebrands by discovery, derives the report outline
from the paper's own skeleton (tools → construction → verification → claims),
writes each report to the donor's length and voice, builds two interactive
figures per report, and finishes only when the typecheck, build, token check
and headless-browser audit all pass — with every figure visually inspected.

## Install

```
# OpenCode / Antigravity (either works):
git clone https://github.com/hwngtr/make-report-site
ln -s "$PWD/make-report-site" ~/.agents/skills/make-report-site
# or: ln -s "$PWD/make-report-site" ~/.config/opencode/skills/make-report-site
```

Then ask, in the workspace prepared above:

> Make the same website, but about the paper in `paper/`, and dive deep into
> the math behind it.

## What it produces

- N reports (default four) in the donor's design system: KaTeX math, Caution
  callouts for every slip found in the paper, a worked toy example where the
  mechanism is computable and disclosed as a toy.
- Two interactive figures per report — a structure figure and a computational
  one with sliders over the mechanism's own parameters.
- Dark/light themes from the donor's tokens, no overflow at 320px, clean
  console — all machine-checked, not asserted.

## Honest limits

- The process, figure contract and check scripts are trial-tested. The
  generalized outline method has been smoke-tested against two real sites but
  not yet run end-to-end on a second paper; treat your first run as its trial
  and keep the checks on.
- The donor must follow the typed-content + canvas-figure pattern. A site on
  a generic framework (Next.js, Astro, …) needs its equivalents mapped first;
  step 1 of the skill tells the agent how.
- Deploy routes are yours to own: the skill never reuses the donor's domain.

## Layout

```
SKILL.md                       the method (read → rebrand → reports → figures → checks)
references/figure-recipe.md    the FigureSpec contract with a minimal working figure
references/asca-example.md     the worked example the method was distilled from
scripts/site_check.mjs         headless-browser acceptance audit (--brand, --min-reports)
scripts/figure_shots.mjs       per-figure 2× captures, first and last storyboard frame
```

MIT licensed.
