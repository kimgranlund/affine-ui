#!/bin/sh
# breaks: change one thing in the work tree's stylesheets, run paint, print what it reports, restore.
#   sh breaks.sh <worktree> sensitivity     breaks paint must report (one frame only, a pseudo-element, a state)
#   sh breaks.sh <worktree> gaps            real rendering changes in rules the census says no case matches, each with --pages,
#                                           after `node scripts/build.mjs` (the jig page is a generated file that inlines the stylesheets)
# Runs paint through uncapped.mjs (no 6-line cap) with UNCAP_SUMMARY, so the frames and cases that went red are listed.
# ENGINES=chromium,firefox,webkit by default for sensitivity, chromium for gaps (override with ENGINES=…).
W="$1"; MODE="$2"; HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$W" || exit 2
try() { # name, file, perl expression (-0), paint arguments
  name="$1"; file="$2"; expr="$3"; shift 3
  perl -0pi -e "$expr" "$file"
  n="$(git diff --numstat -- "$file")"
  if [ -z "$n" ]; then echo "==== $name: THE BREAK DID NOT APPLY to $file"; return; fi
  built=""; case " $* " in *" --pages "*) node scripts/build.mjs >/dev/null 2>&1; built=", rebuilt: $(git diff --numstat -- jig/dist/jig.html | cut -f1,2 | tr "\t" "/") lines of jig/dist/jig.html changed";; esac
  echo "==== $name   [$file: $n$built]   paint $*"
  UNCAP_SUMMARY=1 UNCAP_ENGINES="$ENG" node "$HERE/uncapped.mjs" "$W" "$@" > "$HERE/break-$name.txt" 2>&1
  echo "exit $?"
  grep -E "^(pass|FAIL)  " "$HERE/break-$name.txt" | grep -v "^pass  [a-z]* *[a-z-]*  (.*0 differences, 0 drivers failed)$" | grep -v "^pass  [a-z]*  \(demo\|jig\)  " 
  grep -E "^pass  [a-z]*  (demo|jig)  " "$HERE/break-$name.txt" | sed 's/^/   /'
  sed -n '/^---- summary/,/^uncapped:/p' "$HERE/break-$name.txt" | grep -v "^----\|^uncapped" | cut -c1-400
  git checkout -- .
}
if [ "$MODE" = sensitivity ]; then
  ENG="${ENGINES:-chromium,firefox,webkit}"
  try dark-only tokens/tokens.color.css 's/--color-track: #3a4855;/--color-track: #3a4856;/' switch
  try brand-only tokens/tokens.geometry.css 's/--tier-brand-text: 4px;/--tier-brand-text: 5px;/' switch
  try reduced-only kit/components/switch/switch.css 's/\n  \@media \(prefers-reduced-motion: reduce\)[^\n]*//' switch
  try bare-only kit/components/switch/switch.css 's/--switch-track-bg: var\(--color-track, lightgray\)/--switch-track-bg: var(--color-track, silver)/' switch
  try pseudo-before kit/components/switch/switch.css 's/border-radius: 50%; background: var\(--switch-thumb-bg\)/border-radius: 40%; background: var(--switch-thumb-bg)/' switch
  try pseudo-gone kit/components/radio/radio.css 's/(ui-radio > \[data-part="mark"\]::before \{ )content: "";/$1/' radio radio-group
  try placeholder kit/components/input/input.css 's/(ui-input:state\(empty\) > \[data-part="text"\]::before \{ color: )var\(--input-placeholder-fg\)/$1red/' input
  try option-selected kit/components/option/option.css 's/(ui-option:state\(selected\) \{ font-weight: )500/${1}600/' option select
  try option-active kit/components/option/option.css 's/(ui-option:state\(active\) \{ background: )var\(--option-active-bg\)/$1red/' option select
  try select-list kit/components/select/select.css 's/(ui-select > \[data-part="list"\] \{ position: fixed;)/$1 opacity: 0.9;/' select option
  try svg-fill kit/components/checkbox/checkbox.css 's/(ui-checkbox > \[data-part="mark"\] > svg \{[^}]*)fill: currentColor;/$1fill: red;/' checkbox
fi
if [ "$MODE" = gaps ]; then
  ENG="${ENGINES:-chromium}"
  try stack-row-with-gap kit/components/stack/stack.css 's/(  ui-stack\[row\] \{[^\n]*\n)((?:  ui-stack\[gap=[^\n]*\n)+)/$2$1/' stack --pages
  try input-affix-weight kit/components/input/input.css 's/(:is\(span, kbd\):not\(\[data-part\]\) \{ white-space: nowrap; font-weight: )500/${1}700/' input --pages
  try input-affix-padding kit/components/input/input.css 's/(span:not\(\[data-part\]\):has\(~ \[data-part="text"\]\) \{ padding-inline-start: )var\(--input-text-padding-inline\)/${1}0/' input --pages
  try input-kbd kit/components/input/input.css 's/(ui-input > kbd \{[^}]*)border: var\(--input-border-width\) solid var\(--input-kbd-border-color\)/$1border: 2px solid red/' input --pages
  try input-switch kit/components/input/input.css 's/(~ ui-switch \{ margin-inline-end: )var\(--input-switch-margin\)/${1}0/' input --pages
  try number-icon kit/components/number/number.css 's/(ui-number:has\(> ui-icon\) \{ padding-inline-start: )var\(--number-icon-padding-start\)/${1}0/; s/(ui-number > ui-icon \{ color: )var\(--number-icon-fg\)/$1red/' number --pages
  try button-sm-quiet kit/components/button/button.css 's/(  ui-button\[variant="quiet"\] \{[^\n]*\n)((?:[^\n]*\n)*?)(  ui-button\[size="sm"\] > ui-icon[^\n]*\n)/$2$3$1/' button --pages
fi
if [ "$MODE" = gaps2 ]; then
  ENG="${ENGINES:-chromium}"
  # every checkbox case is checked (the manifest example is), so the unchecked box is drawn by no case
  try checkbox-unchecked-glyph kit/components/checkbox/checkbox.css 's/(background: var\(--checkbox-mark-bg\); color: )transparent/${1}red/' checkbox --pages
  try checkbox-unchecked-fallback kit/components/checkbox/checkbox.css 's/--checkbox-mark-bg: var\(--color-paper, whitesmoke\)/--checkbox-mark-bg: var(--color-paper, red)/; s/--checkbox-mark-border-color: var\(--color-ink, black\)/--checkbox-mark-border-color: var(--color-ink, red)/' checkbox --pages
  # a fallback of a rule only the jig draws: the jig has the tokens, so the bare frame never sees it
  try input-kbd-fallback kit/components/input/input.css 's/--input-kbd-bg: var\(--color-bench, white\)/--input-kbd-bg: var(--color-bench, red)/; s/--input-kbd-height: var\(--nested-height, calc\(24em \/ 14\)\)/--input-kbd-height: var(--nested-height, calc(99em \/ 14))/' input --pages
  # the demo: a change inside "Recent builds" must not show, one outside it must
  try demo-recent-builds demo/index.html 's/<ui-button style="--button-bg: var\(--color-tint\)">/<ui-button style="--button-bg: red">/' tier --pages
  try demo-outside-recent demo/index.html 's/<ui-switch name="public">/<ui-switch name="public" style="opacity: 0.5">/' tier --pages
fi
if [ "$MODE" = sensitivity2 ]; then
  ENG="${ENGINES:-chromium,firefox,webkit}"
  try translate-checked kit/components/switch/switch.css 's/translate: var\(--switch-checked-shift\) 0/translate: 1px 0/' switch
  try outline-offset-focus kit/components/slider/slider.css 's/(ui-slider:focus-visible \{ outline: var\(--slider-focus-ring\); outline-offset: )2px/${1}1px/' slider
  try focus-within-ring kit/components/textarea/textarea.css 's/(ui-textarea:focus-within \{ outline: var\(--textarea-focus-ring\); outline-offset: )2px/${1}1px/' textarea
  try user-invalid-colour kit/components/select/select.css 's/(ui-select:state\(user-invalid\) \{ --select-border-color: )var\(--color-bad, brown\)/${1}red/' select
  try field-invalid kit/components/field/field.css 's/(ui-field:state\(invalid\) \{ --field-help-fg: )var\(--color-bad, brown\)/${1}red/' field
fi
git status --short
