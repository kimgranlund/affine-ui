#!/bin/sh
# Usage: runbatch.sh <worktree> <batch>: mutate, run the change tests, restore. Prints every line that is not a pass.
here="$(cd "$(dirname "$0")" && pwd)"
cd "$1" || exit 2
node "$here/mutate.mjs" "$1" "$2" || { git checkout -- .; exit 1; }
node scripts/check.mjs --only change > "$here/batch-$2.out" 2>&1
echo "exit $?"
git checkout -- .
grep -E "^(FAIL|skip)" "$here/batch-$2.out" | grep -v "is current" | cut -c1-420
echo "change passes: $(grep -c '^pass  .*change:' "$here/batch-$2.out")"
git status --short
grep -A1 "^FAIL  chromium" "$here/batch-$2.out" | grep -v "^FAIL\|^--" | cut -c1-330
