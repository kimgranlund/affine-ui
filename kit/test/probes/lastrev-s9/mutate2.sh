#!/bin/zsh
S=/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/ed9e9b8a-a830-4539-a91d-fa2244e18036/scratchpad/lastrev-s9
WT=/Users/kimba/Projects/affine-ui/.claude/worktrees/loop-no-native/.claude/worktrees/no-native-lastrev-s9
cd $WT || exit 1
for m in M2 M4; do
  [ -n "$(git status --short)" ] && { echo "tree not clean before $m"; exit 1; }
  node $S/mut.mjs $m || exit 1
  npm run build > /dev/null 2>&1 || echo "build failed"
  (cd $S && node diff.mjs chromium > diff-$m.out 2>&1; node extra.mjs chromium > extra-$m.out 2>&1)
  npm run check > $S/check-$m.log 2>&1; echo "check exit $?" >> $S/check-$m.log
  git checkout -- .
  echo "$m restored: $(git status --short | wc -l | tr -d ' ') changed files"
done
