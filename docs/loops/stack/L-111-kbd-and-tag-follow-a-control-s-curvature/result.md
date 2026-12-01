# L-111 result

Status: maintained.

kbd and tag take the badge's curvature (D89, L-104's change): `--pattern-<id>-radius` defaults to `min(var(--control-radius, calc(10em / 14)), var(--_pattern-<id>-height) / 2)`; the fallback is the control radius at 16px over the 14px label size, as the badge's. Manifests swap `--nested-radius` for `--control-radius` and give the property a note (the user's word, 2026-11-30). Tests assert min(control radius, height / 2).

Files: kit/patterns/{kbd,tag}/*.css and *.manifest.ts, kit/test/pattern-{kbd,tag}.test.js.
Found: the headless line's result is in the check output (see the report).
