#!/bin/sh
# S4 review 1: the new suite test, the reach lines (now that button has a block) and the static line, each made to fail by a break in button.css.
# Usage: browser-breaks.sh <worktree> <outdir>. Each run edits the work tree, runs the full `npm run check`, keeps the output, and restores with git checkout.
set -u
cd "$1" || exit 2
OUT="$2"
CSS=kit/components/button/button.css
run() { # name
  git diff --stat | tail -1
  npm run check > "$OUT/break-$1.txt" 2>&1; echo "EXIT=$?" >> "$OUT/break-$1.txt"
  git checkout -- . && [ -z "$(git status --short)" ] || echo "TREE NOT CLEAN after $1"
  echo "== $1: $(grep -c '^FAIL' "$OUT/break-$1.txt") FAIL lines, $(tail -1 "$OUT/break-$1.txt")"
  grep -A1 "^FAIL" "$OUT/break-$1.txt" | cut -c1-700
}
# X: a primary and a pressed button read the base ground again (what the old redefinition leaked), and no rule reads the font weight.
perl -0pi -e 's/background: var\(--_button-primary-bg\)/background: var(--_button-bg)/; s/background: var\(--_button-pressed-bg\)/background: var(--_button-bg)/; s/font-weight: var\(--_button-font-weight\); //' $CSS
run X
# Y: one block line reads no public name, and one public name is declared on the tag after the block (the older form).
perl -0pi -e 's/--_button-primary-bg: var\(--button-primary-bg, var\(--color-accent, teal\)\);/--_button-primary-bg: var(--color-accent, teal);/; s/  ui-button\[hidden\], /  ui-button { --button-fg: var(--color-ink, black); }\n  ui-button[hidden], /' $CSS
run Y
