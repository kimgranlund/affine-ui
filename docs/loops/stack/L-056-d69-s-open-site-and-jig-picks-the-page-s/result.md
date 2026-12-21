# L-056: D69's open site and jig picks, result

Status: record.

Four of D69's "To change" picks, built in the main checkout, uncommitted. Each changed behaviour has a check line that failed first: the old behaviour was put back in one mutated tree, `node scripts/check.mjs --only site,pages` ran, and every new line was FAIL in Chromium and Firefox. In WebKit that run ended early, at the demo and jig part, on a `page.click` timeout. The tree was then restored and rebuilt.

## What changed

1. **The narrowed page (`site-width-frame`).** `site/site.css` no longer paints the window around a narrowed root with the bench, and no longer draws an outline on the body. The canvas takes the root's paper from `reset.css`, so the page's own ground runs to the window's edges with no edge line.
   - Check: the Width wiring line (`scripts/site-check.mjs`, "the Width setting") also reads the root's ground against a paper probe, and fails on an outline or a side border on the root or the body, at each width, both when picked and after a reload.
2. **Live in a frame (`specimens-as-code`).** `NOT_LIVE` in `site/copy.mjs` is replaced by `FRAMED`, which names `jig` and `trigger`, each with its reason. Their sheets now have a Specimens part: one specimen the whole line wide (`data-wide`), captioned "Live, in a frame", holding `iframe[data-frame=<id>]`, then the example's markup. The frame is `frameHtml` in `site/pages.mjs`.
   - Each frame document is held once in the file, under `[data-frame-doc=<id>]`, and is a `srcdoc`.
     - The trigger's is built by `siteFrames()` in `scripts/lib.mjs`: its example as the body; the three token files, `reset.css` and the stylesheets of every element its define file brings; and that define file bundled. It fills `<!--FRAMES-->` in `site/index.html`.
     - The jig's is the built jig that Tune already carries (`__JIG__`, its iframe now also marked `data-frame-doc="jig"`), so the file does not carry it twice.
   - On each route, `site/site.js` `frames()` gives each frame its document. It writes the site's `data-theme` into the frame when it loads and whenever it changes.
   - The frame is `--shell-measure` tall (44F), with the edge, radius and paper of Tune's frame (`site/site.css`).
   - Check, static: each FRAMED page has exactly its frames, each titled (`pageProblems`, against `expected()`'s new `frames`), and each frame document is in the file once, with nothing linked.
   - Check, browser ("the blocks in a frame", three engines): on each sheet the frame is the specimen's width and the specimen the line's; the block is defined and on the frame's body; the frame has the site's theme and follows a change of it. It is operable: the framed jig has `window.jig` with an empty change set, and the framed trigger moves to `bottom` with Space held and ArrowLeft.
3. **The jig on the kit's palette (`jig-own-palette`).** `jig/jig.src.html` has a new mark, `/*TOKENS:color*/`, which `jigHtml()` fills with `tokens/tokens.color.css`. It is kept outside the host tokens, so `__TOKENS_SHA__` and every change set's base are unchanged.
   - Every `var(--paper)`, `--ink`, `--muted`, `--line`, `--edge`, `--accent`, `--on-accent`, `--tint` and `--critical` reads the `--color-*` role. `--track-off` reads `--color-track`.
   - Gone: the hand palette (light, dark media and `[data-theme=dark]`), the remap `:root { --color-paper: var(--paper) … }` and the jig's own `--focus-ring`. The kit's ring now applies. The unread `--track-on`, `--thumb` and `--box-*` are gone too.
   - `jig/CLAUDE.md`'s marks table has the new row.
   - Check, static: `jig/jig.src.html` writes no colour of its own: a hex, a colour function, or a named colour beside a colour property, with comments stripped and fixtures. It must also hold `/*TOKENS:color*/`.
   - Check, browser: the jig's ground and text are the source file's paper and ink in light and dark, in three engines.
4. **Icons where allowed (`unregistered-icon-blank`, D71).** The mechanism is a setting the build writes.
   - `ICONS_REGISTERED`, `<meta name="affine-icons" content="registered">`, is put first in the head by `siteHtml({ registered: true })` and `demoHtml({ registered: true })`. Only `outputs()` passes that option, so only the files the build writes, which are the ones published from a green batch, carry it.
   - `site/site.js` and `demo/icons.js` turn the online source off only under that line.
   - The pages the dev server makes from the source lack the line, so they load a missing icon from the online source: the site at `/` (`siteHtml()` with no option), the live built demo (`demoHtml()`), and `demo/index.html` and `demo/shell.html`. `scripts/serve.mjs` is unchanged.
   - `check` stays off the network, since its route answers every CDN request. It still fails a blank icon on the built site and demo.
   - Check, static: the built site has the line and the dev site does not.
   - Check, browser:
     - An unregistered `acorn` is asked for and drawn on the live demo, and stays blank and unasked on `demo/dist/demo.html`.
     - The same holds on the built site, and on the same file served without the line.
     - The two `serve:` lines compare GET `/` and the live built demo with the build's file less that one line.

## Files

`site/site.css`, `site/site.js`, `site/pages.mjs`, `site/copy.mjs`, `site/index.html`, `site/CLAUDE.md`, `jig/jig.src.html`, `jig/CLAUDE.md`, `demo/icons.js`, `demo/CLAUDE.md`, `scripts/lib.mjs`, `scripts/check.mjs`, `scripts/site-check.mjs`. Nothing under `kit/` changed.

## Screenshots (Chromium, 1280px, light and dark; `shots/`)

- **Width 768:** the narrowed page sits on the paper to the window's edges, with no edge line and no visible boundary.
- **The trigger's sheet:** the frame spans the body's ten columns, and the handle sits in the frame's bottom-right corner. In dark, the frame and its ground are dark.
- **The jig's sheet:** the frame shows the built jig, its panel and the Control tab. In light it is the kit's slate palette.
- **The jig page:** in dark it is the sand palette with blue accents.
- **Seen and not changed:** in light the jig's accent text ("Viewing 14px text", the read-out lines) and its schematic's dimension lines are sky 9, Radix's bright sky, and read faint on the paper. This is the kit's own accent, already in `docs/STATE.md` as seen on ticks and knobs. Reading `--accent-11` for text, as the site's links do, would fix it; that is not built and is the user's to decide.

## Picks, not confirmed

- The frame's height is `--shell-measure` (44F, 616px at 14px text); the jig scrolls inside it.
- The caption is "Live, in a frame".
- The trigger's frame shows the first example, which has no panel, so the handle opens nothing; it moves and is dragged.
- Each frame takes the site's theme but not its text size.
- Colours with no role:
  - `--bench-light` (the sample app's content area) now reads `--color-bench`. That equals the old value in light; in dark it no longer differs from the sidebar.
  - `--band` (the margins overlay) is `color-mix(in oklch, var(--color-accent) 30%, transparent)` where it was purple.
  - The jig menu's `box-shadow` (a black rgb) is removed: an edge, a gap and the ground only, as the user decided for the trigger's panel.
- The jig's `:focus-visible` rule keeps its 2px offset and now draws in `--color-accent`.
- The setting's name and form: `<meta name="affine-icons" content="registered">`.

## Now false in docs/STATE.md

- Both sentences on "live specimens on every block and shell sheet but `block-jig` and `block-trigger`", with "(`NOT_LIVE` in `site/copy.mjs` gives each its reason)". Both blocks are now live in frames, and `NOT_LIVE` is now `FRAMED`. "The site has no floating trigger" stays true.
- "Settings has Width … the root narrows, centred on the bench ground": it is now the paper, with no edge.
- "the demo, its shell page, the site and the jig register the icons they draw and load none", and "A page that relies on the kit's default source (D21) shows blank icons when published that way": the dev pages now load a missing icon. Only the built site and demo draw registered icons alone, and the jig still loads none.
- "the jig keeps its own copy of the role classes" stands. A Known gaps line on the jig's palette, if any, is gone.

## Found

- Two sentences outside this layer's scope are now false, and were not edited:
  - `scripts/serve.mjs`'s comment that `/` is "what `npm run build` would write": it is that, less the registered-icons line.
  - `scripts/CLAUDE.md`, which names none of the new lines (the frames, the jig's colours, icons where allowed).
- The jig colour line has a hole: a named colour inside a shorthand passes it, for example `border: 1px solid gray`. The source holds none today, by a grep.
- The shell page (`demo/shell.html`) now fetches a missing icon too. Its icon line still fails, through its clause for icons requested from the network.
- The page-level frames comparison was also seen red: with `frameHtml` returning nothing, the site parts line failed with "frames [], expected [\"jig\"]".

## Not done

- `npm run check` (2026-11-25), exit 1:
  - 4,887 passes: Chromium 2,247 and Firefox 2,246.
  - One FAIL: "webkit: the screen is unlocked, so its test mouse lands where it is sent". The macOS session was locked, so **WebKit was not run**, and nothing here is verified in WebKit.
  - No skip.
  - `stale` for the site, the demo, the jig (all three rebuilt, not yet republished) and the Runs board.
  - In an earlier partial run, Firefox's heavy-fixture line failed once: 0 component rows counted. It passed in the full run and in the run before, so it was not reproduced.
  - The frames line has never passed in WebKit. In the first partial run it failed there, as in the other engines, on the harness's frame lookup, since fixed; WebKit has not run since. The other new lines passed in WebKit in that first run.
- `npm run check:static` on the final tree: 391 passes, 0 FAIL, 0 skip, exit 0, with the four `stale` lines above.
- The frames' content was read in Chromium screenshots only.
- No touch, drag or screen reader was tried inside a frame.

## Added by the orchestrator

- In light the jig drew text and dimension lines in `--color-accent` (sky 9, a fill), faint on paper (the builder's finding). `jig/jig.src.html` lines 177, 200, 204, 243, 254 (text) and 265, 267 (strokes) now read `--accent-11`; read on the dev server: `.viewing` and `.sheet .dim` compute to oklch(0.4961 0.0762 217.8) in light.
