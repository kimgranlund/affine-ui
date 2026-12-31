# jig/

A live panel that tunes the system's constants against the real components, and hands back a change set. Its script is the block `<block-jig>` (`kit/blocks/jig/`); this folder is its page.

```
kit.js           SOURCE. The block's define file, which brings every ui-* tag the jig uses, and `registerIcons`.
count.js         SOURCE. On the public site, counts that a change set was copied, if the visitor told the site yes (D262); silent in a frame and anywhere else.
jig.src.html     SOURCE. The head, palette, faces and panel CSS, and the body: `<block-jig>` with its regions `panel`, `stage`, `homes` and `themes`. Eleven marks the build fills.
drawing.css      SOURCE. The paint of the dimensioned drawing, which the site's Geometry part shares.
dist/jig.html    GENERATED single file, not in git (D63; npm run build): a green batch's copy is what gets published. Never edit.
```

The build (`scripts/build.mjs`) fills these, seven rows for eleven marks:

| Placeholder | With |
|---|---|
| `/*TOKENS:host*/` | The geometry groups from `tokens/`, scoped to `.host`. The dials write inline styles on `.host`, which override these. |
| `/*TOKENS:color*/` | `tokens/tokens.color.css`: the page's colours are the kit's roles (`--color-mid`, `--color-ink` …), so it follows the palette and the scheme. |
| `/*TOKENS:panel*/` | The same tokens scoped to `.jig, .tool`, so the panel is built from the system but the dials never move it. |
| `/*TOKENS:themes*/`, `/*THEMES*/[]` | Each theme of `tokens/themes/` that overrides something, twice, under the root and under `.host[data-affine-theme=…]` (the host copy beats the host's own constants), and the list the Theme picker offers, each with the attributes it sets (L-163) |
| `/*DRAWING*/` | `drawing.css`: the paint of the drawing `buttonDrawing` makes (`kit/blocks/jig/jig.view.js`) |
| `/*KIT*/`, `/*KITCSS*/` | `jig/kit.js` bundled in memory (`window.AffineUI`), and the stylesheets of the components and the block it imports |
| `__TOKENS_SHA__`, `__VERSION__`, `/*HOMES*/{}` | The hash of the host tokens and the package version (the block's `sha256` and `version`), and which file declares each constant (its `homes` part) |

So the jig has no token values and no component code of its own. If it looks wrong, the fix is almost always in `tokens/` or `kit/`.
