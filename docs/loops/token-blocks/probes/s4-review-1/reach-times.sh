#!/bin/sh
# S4 review 1: the reach part's time per engine and per component. The check collects `ms` and prints none of it, so this prints it from a
# patched work tree (one console.log after each component), then restores with git checkout. Usage: reach-times.sh <worktree> <outfile>
set -u
cd "$1" || exit 2
perl -0pi -e 's/        reachOf\.push\(\{ c, block, res \}\);/        console.log(`time  \${name} reach \${c.tag}: \${res.cases} cases, waits \${Math.round(res.ms?.waits)} ms, inline \${Math.round(res.ms?.inline)} ms, wrapper \${Math.round(res.ms?.wrap)} ms`);\n        reachOf.push({ c, block, res });/' scripts/check.mjs
git diff --stat | tail -1
npm run check > "$2" 2>&1; echo "EXIT=$?" >> "$2"
git checkout -- . && [ -z "$(git status --short)" ] || echo "TREE NOT CLEAN"
grep -c "^pass" "$2"; grep "^FAIL\|^skip\|^EXIT" "$2"
for e in chromium firefox webkit; do
  grep "^time  $e reach" "$2" | awk -v e=$e '{ w=$7; i=$10; r=$13; t=w+i+r; sum+=t; if (t>max) { max=t; line=$0 } } END { printf "%s: reach part %.1f s in all; slowest: %s (%.1f s; waits + 2 x inline = %.1f s)\n", e, sum/1000, line, max/1000, 0 }'
done
grep "^time  .* reach ui-button\|^time  .* reach ui-select\|^time  .* reach ui-option" "$2"
