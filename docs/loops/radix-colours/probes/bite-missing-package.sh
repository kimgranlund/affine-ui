#!/bin/sh
# The package line when no folder above the tree holds @radix-ui/colors: a copy of the commit outside the checkout, with only esbuild and playwright linked.
# sh bite-missing-package.sh <worktree> <commit>
WT="$1"; C="${2:-HEAD}"; HERE="$(cd "$(dirname "$0")" && pwd)"
rm -rf "$HERE/isolated"; mkdir -p "$HERE/isolated/node_modules"; git -C "$WT" archive "$C" | tar -x -C "$HERE/isolated"
for p in esbuild @esbuild playwright playwright-core; do ln -s "$WT/node_modules/$p" "$HERE/isolated/node_modules/$p"; done
cd "$HERE/isolated" && node scripts/check.mjs --static 2>&1 | grep -E 'FAIL|passed|failed' -A1; cd "$HERE"; rm -rf "$HERE/isolated"
