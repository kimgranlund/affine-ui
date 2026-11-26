# L-056: D69's open site and jig picks

Status: record.

Why: an audit on 2026-11-25 of `docs/loops/picks-review/result.md` ("To change", the user's verdicts of 2026-11-24, D69) against the code found seven changes not built; four are the site's and the jig's, here with the user's words. D71 holds the 0.34.0 bump until the changes of 2026-11-24 are all in. Not asked by the user in these words: the orchestrator's pick under the standing goal.

| Pick | As built | The user's words | Where the audit saw it |
|---|---|---|---|
| `site-width-frame` | Around a narrowed page the window shows the bench colour, and the page has a hairline edge | "The area around the page stays the page's own colour, with no edge" | `site/site.css` (`html[data-width] … background: var(--color-bench) !important`, a `body` outline) |
| `specimens-as-code` | The jig and trigger sheets show their example as code, not live | "Render them live in a frame" | `site/copy.mjs` `NOT_LIVE` for `jig` and `trigger`, `site/pages.mjs` |
| `jig-own-palette` | The jig keeps its own colours | "The jig uses the kit's palette" | `jig/jig.src.html` (hex colours written by hand, `--paper: #dfe1ea` …) |
| `unregistered-icon-blank` (partly) | With the online source off, an unregistered icon shows blank | "Load missing icons from the online source"; then "Load where allowed, check built pages" (D71) | `site/site.js` and `demo/icons.js` call `setIconSource(null)`; `check` fails a blank icon on the built pages |

Scope: `site`; `jig`; `kit/blocks/jig`, `kit/blocks/trigger` (only if a live frame needs them to accept something); `kit/components/icon` (only if loading where allowed needs it); `demo`; `scripts/site-check.mjs`, `scripts/check.mjs`, `scripts/lib.mjs`. A file outside it: stop and report a plan defect.

## What to build

1. **The narrowed page** keeps the page's own ground (paper) to the window's edges, with no edge line; the Width setting's walks still hold.
2. **Live in a frame.** The jig's and the trigger's sheets show a live specimen in an `iframe` (a document built from the block's example with its own stylesheets and define files, as the site carries them; `srcdoc` or a built file, your choice, said), sized to the sheet's columns; a frame's content is the block itself, operable. `NOT_LIVE` goes, or keeps only what still cannot be live, with its reason. The site's walks and `site-check.mjs` hold the frames (present, loaded, the block defined inside).
3. **The jig on the kit's palette**: `jig/jig.src.html`'s own colours become the kit's colour roles (`--color-paper`, `--color-ink`, `--color-line` …, from `tokens/tokens.color.css`), so the jig follows the palette and the scheme; no hex left for a role the kit has. Say any colour that has no role and what you did.
4. **Icons where allowed (D71).** Where a page may fetch (served locally, not inside the published artifact's frame), an unregistered icon loads from the online source; where it may not (the published single-file site and demo), registration stays the rule and `check` keeps failing a blank icon on the built pages. Decide how a page knows which (a setting the build writes, or a probe at run time), say it, and keep `check` off the network (it answers icon requests itself).
5. Each changed behaviour has a check line red first.

## Proof

- `npm run build`, `npm run check:static`, `npm run check` exit 0; quote the pass count and any `skip` or `stale`. (If WebKit fails at once with "the macOS session is locked", the screen was locked: say so.)
- Screenshots at 1280px, light and dark (Chromium): the narrowed page at Width 768, the jig's and the trigger's sheets with their frames, the jig page; read them.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit. Servers you start use neither port 3000 nor 8080. Write `result.md` beside this brief: what changed, picks not confirmed, what is now false in `docs/STATE.md`, what was not done.
