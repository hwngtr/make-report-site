#!/usr/bin/env python3
"""Refurbish gate for a built report site: the mechanical half of
references/refurbish.md. Run from the workspace root:

    python3 .skill/<this-skill>/scripts/refurbish_check.py [SRC_DIR]

Checks (each is a proven defect class, not a taste preference):
  1. CSS: no `transition: all`, no `scale(0)` entrances, no bare `ease-in`,
     no UI transition/animation over 300ms (drawer selectors containing
     `rfl-` are the documented exception, up to 500ms).
  2. Theme toggle: state must change on the click. A `setTimeout(... flip)`
     in src/main.ts fails — a second click inside the delay computes its
     target from the not-yet-flipped DOM and the two clicks collapse to one.
  3. Canvas plain text: a quoted string containing `^` that is not drawn by
     mathText/eqRow (or a `math: true` stage label) will print the caret
     literally. Plain-text stage `detail:` strings with `_x` scripts print
     the underscore; use unicode subscripts (hⱼ) or mathText. Code
     identifiers in mono (down_proj) are exempt — they are names, not math.

Exit 1 with one FAIL line per hit; exit 0 prints a single ok line.
"""
import re
import sys
from pathlib import Path

src = Path(sys.argv[1] if len(sys.argv) > 1 else "src")
fails: list[str] = []

# 1. CSS audit -------------------------------------------------------------
selector = ""
for css in sorted(src.rglob("*.css")):
    for lineno, line in enumerate(css.read_text().splitlines(), 1):
        stripped = line.strip()
        if stripped.endswith("{"):
            selector = stripped
        where = f"{css}:{lineno}"
        if re.search(r"transition:\s*all\b", line):
            fails.append(f"{where}: transition: all — name the properties")
        if re.search(r"scale\(0\)", line):
            fails.append(f"{where}: scale(0) entrance — start at scale(0.95) + opacity")
        if re.search(r"ease-in(?![-\w])", line) and "cubic-bezier" not in line:
            fails.append(f"{where}: bare ease-in feels sluggish — use a strong ease-out")
        if "rfl-" not in selector and "drawer" not in selector.lower():
            for m in re.finditer(r"(?:transition|animation)[^;]*?(\d+)ms", line):
                if int(m.group(1)) > 300:
                    fails.append(
                        f"{where}: {m.group(1)}ms on `{selector}` — UI motion stays under 300ms "
                        "(drawers/sheets/toasts exempt)"
                    )

# 2. Theme toggle must flip on the click -----------------------------------
main_ts = src / "main.ts"
if main_ts.exists():
    for lineno, line in enumerate(main_ts.read_text().splitlines(), 1):
        if re.search(r"setTimeout\([^)]*flip", line):
            fails.append(
                f"{main_ts}:{lineno}: theme flips inside setTimeout — flip synchronously "
                "on the click, animate after; rapid clicks must end in the last-click state"
            )

# 3. Canvas plain-text scripts ---------------------------------------------
IDENTIFIERS = {"down_proj", "W_down", "up_proj"}
figures = src / "figures"
if figures.is_dir():
    for ts in sorted(figures.glob("*.ts")):
        if ts.name in ("plate.ts", "cna-kit.ts", "host.ts", "kernel.d.ts"):
            continue  # the typesetter/host own the exception paths
        in_math_lines = False
        for lineno, line in enumerate(ts.read_text().splitlines(), 1):
            if "mathLines" in line and "[" in line:
                in_math_lines = True
            if line.lstrip().startswith("//"):
                continue
            for sm in re.finditer(r"'([^']*)'|`([^`]*)`", line):
                text = sm.group(1) if sm.group(1) is not None else sm.group(2)
                if "^" in text and "mathText" not in line and "eqRow" not in line \
                        and "math: true" not in line and not in_math_lines:
                    fails.append(
                        f"{ts}:{lineno}: ^ in plain canvas text {text!r} — drawers print it "
                        "literally; use mathText or unicode scripts (x², δⱼˡ)"
                    )
                dm = re.search(r"detail:\s*'([^']*)'", line)
                if dm and re.search(r"_[a-z]", dm.group(1)) \
                        and not any(i in dm.group(1) for i in IDENTIFIERS):
                    fails.append(
                        f"{ts}:{lineno}: _ script in plain stage detail {dm.group(1)!r} — "
                        "prints literally; use unicode subscripts (hⱼ)"
                    )
                break  # one literal per line is enough signal
            if in_math_lines and line.strip() == "]":
                in_math_lines = False

if fails:
    print("refurbish_check: FAIL")
    for f in fails:
        print(" ", f)
    sys.exit(1)
print("refurbish_check: ok (easing, durations, state-on-click, canvas scripts)")
