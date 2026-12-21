# L-321: a page's own field ground wins under the pointer, result

Committed as 0355966f.

- `scripts/check/tokens.mjs`: a block line's fallback may name the component's own listed public name (`var(--input-hover-bg, var(--input-bg, ...))`). Another component's public name, an unlisted name of its own and a name beside the var() (outside a fallback) are each refused by their own message. Five fixtures in a block of that file (the section's older fixtures are in `scripts/check/kit.mjs`, outside the scope, so the new ones sit here).
- Seven stylesheets and manifests: `--<id>-hover-bg` falls back to `--<id>-bg`, then the relief role and its fallbacks. The `--<id>-hover-bg` notes now say a page's own `--<id>-bg` is kept under the pointer unless the hover ground is set too.
- `kit/test/hover-press.test.js`: a page's own `--<id>-bg` alone, set inline, keeps its ground under the pointer on all seven, under Flat and Physical.
- Composer: no change. Its text area is stripped by `background: none` and reads no hover name of its own, so there is nothing to fall back.
- The edge (item 5): `--<id>-border-color` under Flat stayed transparent on hover as built here; D150 changed it in L-327: a page's own `--<id>-border-color` is kept under the pointer, then the material's hover edge.
