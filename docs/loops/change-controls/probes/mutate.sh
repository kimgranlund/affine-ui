#!/bin/sh
# Usage: mutate.sh <worktree> <out-dir>. Breaks one guarded line at a time, runs the beforechange rows, restores with git checkout.
W="$1"; O="$2"; cd "$W" || exit 2
run() { # name file perl-expression
  name="$1"; file="$2"; expr="$3"
  perl -0pi -e "$expr" "$file"
  if git diff --quiet -- "$file"; then echo "$name: MUTATION DID NOT APPLY" >> "$O/mutations.txt"; return; fi
  node scripts/check.mjs --only beforechange > "$O/mut-$name.out" 2>&1; code=$?
  echo "$name: exit $code, FAIL lines $(grep -c '^FAIL' "$O/mut-$name.out")" >> "$O/mutations.txt"
  grep '^FAIL' "$O/mut-$name.out" | grep -v "is current" | head -4 | cut -c1-330 >> "$O/mutations.txt"
  git checkout -- .
}
: > "$O/mutations.txt"
T=kit/components/text/text.js; SL=kit/components/slider/slider.js; SE=kit/components/select/select.js; N=kit/components/number/number.js; R=kit/components/radio-group/radio-group.js
run M1-no-sync-after-refusal $T 's/if \(!done\) \{\n\s+this\.#sync\(\);/if (!done) {/'
run M2-composition-cancelable $T 's/cancelable: !\(event\.isComposing \|\| this\.#composing\)/cancelable: true/'
run M3-restore-cancelable $SL 's/, cancelable: false \}\);/ });/'
run M4-refused-step-proposes $N 's/if \(!this\.emit\(\x27step\x27, \{ direction, value \}\)\) return false;/this.emit(\x27step\x27, { direction, value });/'
run M5-unsnapped $SL 's/const next = String\(this\.#snap\(number\)\);/const next = String(number);/'
run M6-no-refused-guard $T 's/if \(this\.#refused\) \{ this\.#sync\(\); return; \}//'
run M7-refusal-leaves-list-open $SE 's/(this\.#open\.value = false; \} \}\);)\n\s+this\.#open\.value = false;/$1/'
run M8-click-pick-no-event $SE 's/this\.#pick\(option, this\.#clicking\(\)\)/this.#pick(option)/'
run M9-arrow-no-focus $R 's/next\.focus\(\);\n//'
run M10-setValue-keeps-breaks $T 's/(const next = this\.#multiline \? text\.replace\(\/\\r\\n\|\\r\/g, \x27\\n\x27\) : )text\.replace\(\/\[\\r\\n\]\+\/g, \x27\x27\);/$1text;/'
run M11-text-refusal-marks-field $T 's/if \(!done\) \{/if (!done) { this.touch();/'
run M12-slider-release-change-always $SL 's/if \(moved\) this\.announce\(\x27change\x27\);/this.announce(\x27change\x27);/'
git status --short >> "$O/mutations.txt"
echo DONE >> "$O/mutations.txt"
