# jig/

A live panel that tunes the system's constants against the real components, and hands back a change set.

```
kit.js           SOURCE. The define file of each ui-* tag the jig uses, and `registerIcons`. Add one here when the markup gains a tag; `check` fails on a missing one.
jig.src.html     SOURCE. Markup, styles and script, with seven marks the build fills.
dist/jig.html    GENERATED single file: this is what gets published. Never edit.
```

The build (`scripts/build.mjs`) fills these, four rows for seven marks:

| Placeholder | With |
|---|---|
| `/*TOKENS:host*/` | The geometry groups from `tokens/`, scoped to `.host`. The dials write inline styles on `.host`, which override these. |
| `/*TOKENS:panel*/` | The same tokens scoped to `.jig, .tool`, so the panel is built from the system but the dials never move it. |
| `/*KIT*/`, `/*KITCSS*/` | `jig/kit.js` bundled in memory (`window.AffineUI`), and the stylesheets of the components it imports |
| `__TOKENS_SHA__`, `__VERSION__`, `/*HOMES*/{}` | The hash of the host tokens, the package version, and which file declares each constant |

So the jig has no token values and no component code of its own. If it looks wrong, the fix is almost always in `tokens/` or `kit/`.

## Consume

- Open `jig/dist/jig.html` (directly, or through `npm run serve`).
- Move a dial; **Change set… → Copy as prompt** gives a change set to apply.
- **Apply a change set to the repo:** for each change, `home` names the stylesheet and the property. Check `base.version` against `package.json` first; if it differs, stop and say the base moved. Then follow "Change a constant" in `tokens/CLAUDE.md`, put the `note` in `docs/decisions.md`, and bump the version in `package.json`.

## Author

Edit `jig.src.html`, then `npm run build && npm run check`.

The script is one IIFE. The parts you will touch:

| Name | What it is |
|---|---|
| `GROUPS`, `CONSTANTS` | The panel's dials. A constant needs `path`, `prop` (the custom property), `label`, `min`, `max`, `step`. `tune: true` on a group folds it under Fine tuning. |
| `DERIVED` | The read-outs. |
| `lines(v)` | Every token as a line `{ a, b }` in F. Checks and the solver use these, not samples. |
| `CONTRACT`, `PROPOSED` | The rules. `CONTRACT` is what the system states about itself; `PROPOSED` is what the jig adds. |
| `host.innerHTML = …` | The canvas, built from `ui-*` components. |

**Add a dial for a new constant:** add it to `CONSTANTS` with the `prop` it has in `tokens/`, add its effect to `lines(v)` if a token's line depends on it, and add a row to `DERIVED` if it has a read-out.

**Add a rule:** add it to `PROPOSED` (or `CONTRACT` if a token manifest states it). Compare lines at the two ends of the range; return a sentence that names the size and the two values when it fails.

The contract the page must keep (a checker depends on it):
- `data-jig="system"` on the panel, `data-jig-canvas` on the canvas, `data-jig-constant="<path>"` on each constant's control.
- `window.jig.changeSet()` is valid at all times and has no changes at load.
- `window.jig.importSet(text)` returns refusal reasons, and applies nothing when it refuses.
- `data-jig-constant` sits on each constant's `ui-number` element: focusing it focuses its spinbutton, and its `value` is the number.

Still native or plain markup: the sidebar's nav rows and type specimens; the menu, tab, "View N pixel text" and Solve Apply buttons; the `<output>` read-outs; `<label for>`; and two `<details>` ("Current change set", "Fine tuning"). The kit has no component for them yet.
