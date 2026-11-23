#!/bin/sh
# Break what the new static lines guard, one at a time, and print the FAIL lines. sh bites-static.sh <worktree>
WT="$1"; cd "$WT" || exit 2
run() { npm run check:static 2>&1 | grep -E '^\s*FAIL|^FAIL|all checks passed|failed' | cut -c1-420; echo "  exit ${PIPESTATUS:-?}"; }
restore() { git checkout -- . ; }
echo "== 1. the dark half of --neutral-3 (no role reads it) wrong in color.css and the manifest, built"
sed -i '' 's/--neutral-3: light-dark(#f0f0f3, #222221)/--neutral-3: light-dark(#f0f0f3, #222222)/' tokens/color/color.css
sed -i '' 's/"light-dark(#f0f0f3, #222221)"/"light-dark(#f0f0f3, #222222)"/' tokens/color/color.manifest.ts
npm run build >/dev/null 2>&1; run; restore
echo "== 1b. the light half of --color-bad wrong in both, built"
sed -i '' 's/light-dark(#ce2c31, #ff9592)/light-dark(#ce2c32, #ff9592)/' tokens/color/color.css tokens/color/color.manifest.ts
npm run build >/dev/null 2>&1; run; restore
echo "== 2. ^3.0.0 in package.json"
sed -i '' 's/"@radix-ui\/colors": "3.0.0"/"@radix-ui\/colors": "^3.0.0"/' package.json; run; restore
echo "== 3. a manifest default only (--accent-9)"
sed -i '' 's/"light-dark(#7ce2fe, #0090ff)"/"light-dark(#7ce2fe, #0090fe)"/' tokens/color/color.manifest.ts; run; restore
echo "== 3b. a role's manifest default only (--color-edge to neutral-8)"
sed -i '' 's/name: "--color-edge", default: "var(--neutral-7)"/name: "--color-edge", default: "var(--neutral-8)"/' tokens/color/color.manifest.ts; run; restore
echo "== 4. the installed package says another version"
cp node_modules/@radix-ui/colors/package.json /tmp/radix-pkg.bak.$$
sed -i '' 's/"version": "3.0.0"/"version": "3.0.1"/' node_modules/@radix-ui/colors/package.json; run
cp /tmp/radix-pkg.bak.$$ node_modules/@radix-ui/colors/package.json; rm /tmp/radix-pkg.bak.$$
echo "== 4b. the installed package holds another value (slate-5)"
cp node_modules/@radix-ui/colors/slate.css /tmp/radix-slate.bak.$$
sed -i '' '1,/}/s/--slate-5: #e0e1e6/--slate-5: #e0e1e7/' node_modules/@radix-ui/colors/slate.css; run
cp /tmp/radix-slate.bak.$$ node_modules/@radix-ui/colors/slate.css; rm /tmp/radix-slate.bak.$$
echo "== 5. the package missing from this tree's node_modules"
mv node_modules/@radix-ui node_modules/@radix-ui.aside; run; node -e "import('node:module').then(m=>{try{console.log('  resolves to', m.createRequire(process.cwd()+'/scripts/check.mjs').resolve('@radix-ui/colors/package.json'))}catch(e){console.log('  does not resolve')}})"
mv node_modules/@radix-ui.aside node_modules/@radix-ui
echo "== 6. an alias redeclared inside the data-theme=dark rule (a remap would then lose in dark), built"
sed -i '' 's/:root\[data-theme="dark"\] { color-scheme: dark; }/:root[data-theme="dark"] { color-scheme: dark; --accent-9: #0090ff; }/' tokens/color/color.css
npm run build >/dev/null 2>&1; run; restore
echo "== 7. a component's focus-ring fallback is the old one (button.css and its manifest)"
sed -i '' 's/var(--focus-ring, 2px solid deepskyblue)/var(--focus-ring, 2px solid teal)/' kit/components/button/button.css kit/components/button/button.manifest.ts
npm run build >/dev/null 2>&1; run; restore
echo "== 7b. a component's colour fallback is the old one (switch track lightgray, css and manifest)"
sed -i '' 's/var(--color-track, gainsboro)/var(--color-track, lightgray)/' kit/components/switch/switch.css kit/components/switch/switch.manifest.ts
npm run build >/dev/null 2>&1; run; restore
echo "== 8. the rule names another version"
sed -i '' 's/`@radix-ui\/colors` 3.0.0,/`@radix-ui\/colors` 3.0.1,/' tokens/color/color.manifest.ts; run; restore
npm run build >/dev/null 2>&1
echo "== tree after"; git status --short; echo "(end)"
