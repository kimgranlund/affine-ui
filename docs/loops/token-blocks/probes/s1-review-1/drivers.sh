#!/bin/sh
# drivers: empty each state driver of kit/test/cases.js in turn and see whether paint reports a driver FAIL.
#   sh drivers.sh <worktree>            (edits <worktree>/kit/test/cases.js, restores it with git checkout after each)
# Only the first match is replaced: the drivers object comes before the claims object, which has the same keys.
# Chromium, frame F14 only (through uncapped.mjs). A driver whose emptying prints no "drivers failed" count above 0 has a claim that cannot fail.
W="$1"; HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$W" || exit 2
for d in pressed user-invalid invalid open active selected focus-visible; do
  D="$d" perl -0pi -e 'my $d = $ENV{D}; s/^  (?:\x27\Q$d\E\x27|\Q$d\E): .*$/  \x27$d\x27: async () => {},/m' kit/test/cases.js
  echo "==== driver '$d' emptied: $(git diff --numstat -- kit/test/cases.js)"
  UNCAP_ENGINES="${ENGINES:-chromium}" UNCAP_FRAMES=F14 node "$HERE/uncapped.mjs" "$W" > "$HERE/driver-$d.txt" 2>&1
  echo "exit $?"
  grep -E "^FAIL" "$HERE/driver-$d.txt" || echo "(no FAIL line)"
  grep -E "driver:" "$HERE/driver-$d.txt" | sed 's/ (base).*//; s/ (work tree).*//; s/^ *driver: F14 //' | sort | uniq -c | head -40
  git checkout -- kit/test/cases.js
done
git status --short
