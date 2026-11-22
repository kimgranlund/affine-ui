#!/bin/zsh
# usage: run.sh <case|none> <watchdog seconds> [build]
S=/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/ed9e9b8a-a830-4539-a91d-fa2244e18036/scratchpad/lastrev-s6
W=/Users/kimba/Projects/affine-ui/.claude/worktrees/loop-no-native/.claude/worktrees/no-native-lastrev-s6
cd $W || exit 9
[[ "$(git rev-parse --show-toplevel)" == "$W" ]] || { echo "not the review worktree"; exit 9; }
[[ -n "$(git status --short)" ]] && { echo "tree not clean, refusing"; git status --short; exit 9; }
if [[ "$1" != none ]]; then node $S/edit.mjs $W $1 || { git checkout -- .; exit 9; }; fi
[[ "$3" == build ]] && npm run build 2>&1 | tail -1
echo "changed: $(git status --short | tr '\n' ' ')"
node $S/watchdog.mjs $W $2 $S/run-$1.txt
git checkout -- .
echo "status after restore: [$(git status --short)]"
$S/sum.sh $S/run-$1.txt
