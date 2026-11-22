#!/bin/sh
# S4 review 1: the static line `kit/button: the token block …` must go red for each break. Usage: static-breaks.sh <worktree>
# Each break edits the work tree, runs `npm run check:static`, prints the FAIL lines, and restores with git checkout.
set -u
cd "$1" || exit 2
CSS=kit/components/button/button.css
MAN=kit/components/button/button.manifest.ts
run() { # label
  echo "== $1"
  git diff --stat | tail -1
  npm run check:static 2>&1 | grep -A2 "^FAIL" | cut -c1-420
  echo "   exit: $(npm run check:static >/dev/null 2>&1; echo $?)"
  git checkout -- . && [ -z "$(git status --short)" ] || echo "   TREE NOT CLEAN"
}
# 1. the plan's break: a public name declared in a styling rule (rule c)
perl -0pi -e 's/ui-button\[variant="quiet"\] \{ background/ui-button[variant="quiet"] { --button-bg: red; background/' $CSS; run "--button-bg declared in a styling rule"
# 2. a manifest default changed (rule j)
perl -0pi -e 's/\{ name: "--button-disabled-opacity", default: "0.45"/{ name: "--button-disabled-opacity", default: "0.5"/' $MAN; run "manifest default of --button-disabled-opacity is 0.5"
# 3. a manifest name dropped (rule j)
perl -0pi -e 's/    \{ name: "--button-focus-offset", default: "2px" \},\n//' $MAN; run "manifest lacks --button-focus-offset"
# 4. two manifest names swapped (rule j, order)
perl -0pi -e 's/(    \{ name: "--button-font-weight", default: "500" \},\n)(    \{ name: "--button-line-height", default: "1" \},\n)/$2$1/' $MAN; run "manifest order: line-height before font-weight"
# 5. a look literal back in a styling rule (rule h)
perl -0pi -e 's/opacity: var\(--_button-disabled-opacity\)/opacity: 0.45/' $CSS; run "opacity: 0.45 in the disabled rule"
# 6. a styling rule reads a token (rule e)
perl -0pi -e 's/outline-offset: var\(--_button-focus-offset\)/outline-offset: var(--border, 1px)/' $CSS; run "a styling rule reads --border"
# 7. a styling rule reads the public name (rule e)
perl -0pi -e 's/background: var\(--_button-bg\); color/background: var(--button-bg, white); color/' $CSS; run "a styling rule reads --button-bg"
# 8. the block is not first
perl -0pi -e 's/  \/\* tokens \*\/\n/  ui-button[hidden] { display: none !important; }\n  \/\* tokens \*\/\n/' $CSS; run "a rule before the marker"
# 9. a block line reads no public name
perl -0pi -e 's/--_button-primary-bg: var\(--button-primary-bg, var\(--color-accent, teal\)\);/--_button-primary-bg: var(--color-accent, teal);/' $CSS; run "a block line without its public name"
# 10. a private name declared outside the block (the old pattern, privately)
perl -0pi -e 's/ui-button\[variant="quiet"\] \{ background/ui-button[variant="quiet"] { --_button-bg: transparent; background/' $CSS; run "a private name redefined in a variant rule"
# 11. a block token no styling rule reads
perl -0pi -e 's/font-weight: var\(--_button-font-weight\); //' $CSS; run "no rule reads --_button-font-weight (dead token)"
