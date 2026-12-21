# L-407: the kit README's guide, held by the check

Status: done.

- `guideFiles(readme)` in `scripts/check/examples.mjs` takes the four blocks of `packages/kit/README.md`'s "Write your own component": each fenced block named by its first comment line (`x-chips.js`, `x-chips.define.js`, `x-chips.css`) and the html block that writes `<x-chips>` as the page.
- In each engine the page is served with the built packages as `node_modules/@affine-ui/<name>/` (its own import map, as the README writes it) at 14px text, and driven: x-chips defined, a toolbar (its internals' role) on `m`, a chip 30px tall; a press on `l` picks it (one `change`, `aria-pressed` moved), ArrowLeft moves focus to `m`; no error and no failed request.
- A copy whose press proposes the value it already holds is driven beside it and must fail the press (red as built: value stayed `m`, no change). The first run was red in three engines on the role read (the role is on the element's internals, not an attribute), which the drive now reads.
- The README itself is unchanged; the fence stays `mjs` (the `js` snippet rule still flags method definitions).
