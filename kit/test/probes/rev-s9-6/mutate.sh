#!/bin/zsh
S=/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/ed9e9b8a-a830-4539-a91d-fa2244e18036/scratchpad/rev-s9-6
WT=/Users/kimba/Projects/affine-ui/.claude/worktrees/loop-no-native/.claude/worktrees/no-native-rev-s9-6
cd $WT || exit 1
[ "$(git rev-parse --show-toplevel)" = "$WT" ] || { echo "not the review worktree"; exit 1; }
for m in "$@"; do
  echo "=== $m"
  [ -n "$(git status --short)" ] && { echo "tree not clean before $m"; git status --short; exit 1; }
  if [ "$m" != BASE ]; then node $S/mut6.mjs $m || exit 1; fi
  npm run build > /dev/null 2>&1 || echo "build failed"
  git status --short
  node $S/run.mjs
  git checkout -- .
  echo "restored: $(git status --short | wc -l | tr -d ' ') changed files"
done
