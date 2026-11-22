#!/bin/sh
# S4 review 1: two names with the same default, read by each other's declaration. Does any proof of the loop see it?
# Usage: swap.sh <worktree> <outdir> <path to matrix.mjs>. Edits button.css, builds, runs check, paint and the matrix probe (part B), restores.
set -u
cd "$1" || exit 2
perl -0pi -e 's/ui-button\[variant="primary"\] \{ background: var\(--_button-primary-bg\); border-color: var\(--_button-primary-border-color\);/ui-button[variant="primary"] { background: var(--_button-primary-border-color); border-color: var(--_button-primary-bg);/' kit/components/button/button.css
git diff --stat | tail -1
npm run build > /dev/null 2>&1
npm run check > "$2/swap-check.txt" 2>&1; echo "check: exit $?, $(grep -c '^pass' "$2/swap-check.txt") passes, $(grep -c '^FAIL' "$2/swap-check.txt") FAIL"
node docs/loops/token-blocks/paint.mjs button --pages > "$2/swap-paint.txt" 2>&1; echo "paint button --pages: exit $?, $(tail -1 "$2/swap-paint.txt")"
node "$3" . --engines=chromium --part=B > "$2/swap-matrix.txt" 2>&1; echo "matrix part B (chromium): exit $?"; grep -A3 "^FAIL  B chromium F14" "$2/swap-matrix.txt" | cut -c1-200
git checkout -- . && [ -z "$(git status --short)" ] && echo "tree restored" || echo "TREE NOT CLEAN"
