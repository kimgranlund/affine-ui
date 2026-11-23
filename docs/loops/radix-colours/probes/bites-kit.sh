#!/bin/sh
# Break what the kit's colour test guards, one fault at a time. sh bites-kit.sh <worktree>
WT="$1"; HERE="$(cd "$(dirname "$0")" && pwd)"; cd "$WT" || exit 2
go() { npm run build >/dev/null 2>&1; node "$HERE/run-kit-tokens-tests.mjs" "$WT" 2>&1 | cut -c1-420; git checkout -- .; npm run build >/dev/null 2>&1; }
echo "== 0. unbroken"; node "$HERE/run-kit-tokens-tests.mjs" "$WT" 2>&1 | cut -c1-200
echo "== B. an alias redeclared in the data-theme=dark rule: a page's remap loses in dark"
sed -i '' 's/:root\[data-theme="dark"\] { color-scheme: dark; }/:root[data-theme="dark"] { color-scheme: dark; --accent-9: #0090ff; }/' tokens/color/color.css; go
echo "== C. --color-paper registered as a colour: a dark subtree keeps the root's paper"
printf '@property --color-paper { syntax: "<color>"; inherits: true; initial-value: white; }\n' >> tokens/color/color.css; go
echo "== C2. paper a plain alias of neutral-2 in both modes would fail (a); instead: on-accent not light-dark (white in both)"
sed -i '' 's/--color-on-accent: light-dark(#1c2024, white);/--color-on-accent: white;/' tokens/color/color.css; go
echo "== E. the focus ring reads accent 9"
sed -i '' 's/--focus-ring: 2px solid var(--accent-8);/--focus-ring: 2px solid var(--accent-9);/' tokens/color/color.css; go
echo "== tree after"; git status --short; echo "(end)"
