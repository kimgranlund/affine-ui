#!/bin/sh
# Usage: run.sh <worktree> <label> <mutation>…
# Mutates the working tree (mutate.mjs beside this file), runs the full check, writes run-<label>.txt beside this file, restores the tree.
here=$(cd "$(dirname "$0")" && pwd); tree=$1; label=$2; shift 2
cd "$tree" || exit 2
[ -z "$(git status --short)" ] || { echo "tree not clean"; exit 2; }
node "$here/mutate.mjs" "$tree" "$@" || { git checkout -- .; exit 2; }
git diff --stat | tail -1
start=$(date +%s)
node scripts/check.mjs > "$here/run-$label.txt" 2>&1; code=$?
echo "exit $code after $(( $(date +%s) - start ))s" >> "$here/run-$label.txt"
git checkout -- .
[ -z "$(git status --short)" ] && echo "restored, tree clean" || echo "TREE NOT CLEAN"
tail -1 "$here/run-$label.txt"
