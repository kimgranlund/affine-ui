# jig/

A live panel that tunes the system's constants against the real components, and hands back a change set. Its script is the block `<block-jig>` (`kit/blocks/jig/`); this folder is its page.

```
kit.js           SOURCE. The block's define file, which brings every ui-* tag the jig uses, and `registerIcons`.
jig.src.html     SOURCE. The head, palette, faces and panel CSS, and the body: `<block-jig>` with its regions `panel`, `stage`, `homes` and `themes`. Ten marks the build fills.
dist/jig.html    GENERATED single file, not in git (D63; npm run build): a green batch's copy is what gets published. Never edit.
```

The build (`scripts/build.mjs`) fills these, six rows for ten marks:

| Placeholder | With |
|---|---|
| `/*TOKENS:host*/` | The geometry groups from `tokens/`, scoped to `.host`. The dials write inline styles on `.host`, which override these. |
| `/*TOKENS:color*/` | `tokens/tokens.color.css`: the page's colours are the kit's roles (`--color-mid`, `--color-ink` …), so it follows the palette and the scheme. |
| `/*TOKENS:panel*/` | The same tokens scoped to `.jig, .tool`, so the panel is built from the system but the dials never move it. |
| `/*TOKENS:themes*/`, `/*THEMES*/[]` | Each theme of `tokens/themes/` that overrides something, twice, under the root and under `.host[data-affine-theme=…]` (the host copy beats the host's own constants), and the list the Theme picker offers, each with the attributes it sets (L-163) |
| `/*KIT*/`, `/*KITCSS*/` | `jig/kit.js` bundled in memory (`window.AffineUI`), and the stylesheets of the components and the block it imports |
| `__TOKENS_SHA__`, `__VERSION__`, `/*HOMES*/{}` | The hash of the host tokens and the package version (the block's `sha256` and `version`), and which file declares each constant (its `homes` part) |

So the jig has no token values and no component code of its own. If it looks wrong, the fix is almost always in `tokens/` or `kit/`.

## Consume

- Open `jig/dist/jig.html` (directly, or through `npm run serve`).
- Move a dial; **Change set… → Copy as prompt** gives a change set to apply.
- A dial the user set stays a change, with a row, a Reset and an export entry, even at the picked theme's own value (`from` equal to `to`, D103); it stays a change until its own Reset, Reset all, an import (which replaces the touched set) or an Undo back past the set. An import that switches theme is one Undo step, the history kept (D104).
- **Apply a change set to the repo:** check `base.version` against `package.json` first; if it differs, stop and say the base moved. `context.theme` says where it applies (D101).
  - **`affine`:** for each change whose `from` differs from its `to` (D105), `home` names the group stylesheet and the property. Follow "Change a constant" in `tokens/CLAUDE.md` (the stylesheet and the manifest default together), put the `note` in `docs/decisions.md`, and bump the version in `package.json`.
  - **Another theme:** `home` names that theme's file, `tokens/themes/<id>.theme.ts`. Set each constant in its `constants` (an elevation constant in `elevation`) from `from` to `to`, the `note` its reason; skip a change whose `from` equals its `to` (D105: the theme keeps its own value and reason); where the file holds none, the constant is at its default, which must be `from`.
    If the value there is not `from`, stop. A value that is the default removes the entry. Touch no group stylesheet or manifest.
    `themeFromChangeSet` in `scripts/theme.mjs` builds the result, the theme with the changes over it (write it with `themeSource`, `scripts/build/themes.mjs`); it checks neither `base.version` nor `from`, so check both first.

## Author

Edit `jig.src.html` for markup and panel CSS, `kit/blocks/jig/jig.js` for the script, then `npm run build && npm run check`. The build fills the marks after inlining the bundle, so `jig.js` never spells one. A new ui-* tag, in the markup or in markup `jig.js` or `jig.view.js` writes, goes in `kit/blocks/jig/jig.define.js` and the manifest's `uses`: `check` fails on one missing from either, and asks the built jig which tags are defined.

The script is the function `jig()` in `kit/blocks/jig/jig.js`, which `connected()` runs. The parts you will touch:

| Name | What it is |
|---|---|
| `GROUPS`, `CONSTANTS` | The panel's dials. A constant needs `path`, `prop` (the custom property), `label`, `min`, `max`, `step`. `tune: true` on a group folds it under Fine tuning. |
| `DERIVED` | The read-outs. |
| `lines(v)` | Every token as a line `{ a, b }` in F. Checks and the solver use these, not samples. |
| `CONTRACT`, `PROPOSED` | The rules. `CONTRACT` is what the system states about itself; `PROPOSED` is what the jig adds. |
| `Canvas` in `jig.view.js` | The canvas, built from `ui-*` components by `h()`; the jig writes no `innerHTML`. |

**Add a dial for a new constant:** add it to `CONSTANTS` with the `prop` it has in `tokens/`, add its effect to `lines(v)` if a token's line depends on it, and add a row to `DERIVED` if it has a read-out.

**Add a rule:** add it to `PROPOSED` (or `CONTRACT` if a token manifest states it). Compare lines at the two ends of the range; return a sentence that names the size and the two values when it fails.

The contract the page must keep (a checker depends on it):
- `data-jig="system"` on the panel, `data-jig-canvas` on the canvas, `data-jig-constant="<path>"` on each constant's control.
- `window.jig.changeSet()` is valid at all times and has no changes at load. While the block is out of the document `window.jig` is the last connected block's and answers from its state before removal.
- `window.jig.importSet(text)` returns refusal reasons, and applies nothing when it refuses.
- `data-jig-constant` sits on each constant's `ui-number` element: focusing it focuses its spinbutton, and its `value` is the number.

Still native or plain markup: the sidebar's nav rows and type specimens; the menu, tab and Solve Apply buttons; the `<output>` read-outs; `<label for>`; and two `<details>` ("Current change set", "Fine tuning"). The kit has `ui-menu` and `ui-disclosure` now, which the jig does not use yet, and no tabs.
