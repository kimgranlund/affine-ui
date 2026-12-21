# L-185: Richer examples for ui-splitter

Status: record.

Asked, in these words: "Create richer examples" (the splitter's site page). Only `kit/components/splitter/splitter.manifest.ts` changed; no prop, behaviour, CSS or script.

## Added

- **The example** (the three specimens at 10, 14 and 22px and the printed markup): a project list beside the project's page, `value="30" min="15" max="60"`, named "Projects".
- **Examples**, each at 14px:
  1. An editor over its console: vertical, `value="70" min="30" max="90"`, `height:14em`, code in a `pre` above build output.
  2. Nested: a file list (`value="25" min="15" max="40"`, `height:14em`) beside the editor and its console; the inner splitter is `height:100%` of its pane (196px at 14px text, measured in Chromium).
  3. A source beside its preview, `step="10" min="30" max="70"`: markdown source beside the rendered heading and sentence.
  4. A sidebar that starts closed: `value="0" min="0" max="40" step="5"`, its pane `overflow:clip`; Right Arrow opens it to 5 (driven in Chromium).
- The panes hold `ui-stack gap="field"` with `ui-text` (label, title, heading, caption, body) and `pre`; nothing focusable, so the handle stays the one Tab stop.
- The plain "Navigation | Content" markup stays as `plain`, for the keymap rows (rows 1, 2 and 7, which used the example, now name it) and the counter-example's fix.

## Picks, not confirmed

- No padding in the panes: the text sits half a gutter from the handle's line, the handle's own room.
- Inline styles in examples: `height` in em (as before), `margin:0;white-space:pre-wrap` on `pre`, `overflow:clip` on the closed pane (a clip makes no scroll container, so no Firefox Tab stop), `height:100%` on the nested splitter.
- "Starts closed" is a value of 0, not a collapse: Enter to collapse and restore is still not built (the manifest's behaviour says so).
- The old examples ("A narrower start and limits", "Stacked, with a height", "A coarser step") are replaced; their settings live on in the new ones.
- The demo is unchanged: `demo/CLAUDE.md` asks for a demo element only when a component is added, and the demo already holds a splitter.

## Seen

The page served from the source at 1280 and 400px in Chromium (the preview pane): every specimen and example drawn, code lines wrapping at 400px, nothing past its figure. A server started before the edit serves the old manifest until restarted (Node caches the imported `.ts`).

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **The splitter's examples (L-185, L-187, 2026-12-06, the user's "Create richer examples", built in a side session).** The splitter's manifest examples are real use cases; L-187 gives the source example's caption its limits. Picks in each `result.md`.
