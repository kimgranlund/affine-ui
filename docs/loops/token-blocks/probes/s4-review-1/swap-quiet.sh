#!/bin/sh
# S4 review 1: as swap.sh, for a pair no suite test names: a quiet button's ground reads --_button-quiet-border-color and its border --_button-quiet-bg.
# Usage: swap-quiet.sh <worktree> <outdir> <path to matrix.mjs>
set -u
cd "$1" || exit 2
perl -0pi -e 's/ui-button\[variant="quiet"\] \{ background: var\(--_button-quiet-bg\); border-color: var\(--_button-quiet-border-color\); \}/ui-button[variant="quiet"] { background: var(--_button-quiet-border-color); border-color: var(--_button-quiet-bg); }/' kit/components/button/button.css
git diff --stat | tail -1
npm run build > /dev/null 2>&1
npm run check > "$2/swap-quiet-check.txt" 2>&1; echo "check: exit $?, $(grep -c '^pass' "$2/swap-quiet-check.txt") passes, $(grep -c '^FAIL' "$2/swap-quiet-check.txt") FAIL, $(grep -c '^skip' "$2/swap-quiet-check.txt") skip"
node docs/loops/token-blocks/paint.mjs button --pages > "$2/swap-quiet-paint.txt" 2>&1; echo "paint button --pages: exit $?, $(tail -1 "$2/swap-quiet-paint.txt")"
node "$3" . --engines=chromium --part=B > "$2/swap-quiet-matrix.txt" 2>&1; echo "matrix part B (chromium): exit $?"; grep -A2 "^FAIL  B chromium F14" "$2/swap-quiet-matrix.txt" | cut -c1-200
git checkout -- . && [ -z "$(git status --short)" ] && echo "tree restored" || echo "TREE NOT CLEAN"
