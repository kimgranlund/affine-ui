# spinner-fix: the result

Fixes a reviewer's findings on the parity-rest lane. Each proof below failed on the code before it, in the engines named.

## What changed, and the proof

1. **The ring.** `ui-spinner` drew a filled square with a round hole (the mask's last stop had no outer stop, so everything past the closest side stayed opaque), and the square turned. Now the mask stays a radial cut one track thick and the `::before` is also clipped by `clip-path: circle(closest-side)`. Picked because an outer transparent stop (`black A, black 100%, transparent 100%`) fixed Chromium and Firefox but WebKit still painted the corners (measured: a probe page, 3px inside the corner, red; a stop at `calc(100% - 0.01px)` worked but is an epsilon length); the clip is exact, takes no length, and clips the mask's own edge. Proof: `scripts/check.mjs`, the spinner's block, reads a screenshot (clip of the page, decoded through `createImageBitmap` and an `OffscreenCanvas`) of a 54px-text spinner at rest and at an eighth of a turn, in sizes lg, md and sm: the centre, 3px inside each corner of the ring's square, and 10px outside the box on each side and corner are ground; four points on the ring are painted. Red before the fix in Chromium, Firefox and WebKit (lg at rest and an eighth, md and sm at rest: corners painted; at an eighth, 10px above the box painted, 255 from the ground); green after in all three. The suite's `closest-side` string assertion in `kit/test/spinner.test.js` is replaced by "a radial mask" plus a pointer to the check, since a computed style cannot say what a mask paints.
2. **"Turns".** The check read `animation-name` only. Now it reads `getAnimations()`: one running animation on the `::before` whose keyframes rotate or matrix, and none under reduced motion. Red with the keyframes changed to `to { color: red }` (name still `ui-spinner-turn`, `rotates: false`) in three engines; the old line passed with the name alone. Restored.
3. **`number.manifest.ts`**: the avoid's `when` now reads "a phone number, a card number, an account number"; `kit/catalog.md` rebuilt.
4. **Alert dialog example.** `kit/test/recipe-dialog.test.js` has a second alert-dialog test that fetches `dialog.manifest.ts` as text, takes the "Alert dialog" example's markup, drops its `open`, mounts it and opens it with `openDialog`. Red when `autofocus` is moved to the Delete button in the manifest (focus on Delete: expected `[true,"alertdialog",true,false]`, got `[true,"alertdialog",false,true]`) in all three engines; restored. The older test (destructive first) stays: it proves something else.
5. **Author's own role.** Deleted: `spinner.js` and `element.js` only set `internals.role`, an attribute is never written, so no guard exists to remove and the assertion could not fail.
6. **`needs-name` and `aria-hidden`.** `scripts/validate.mjs`: an element with `aria-hidden="true"` passes `needs-name` for every component. Fixture rows in `check.mjs` (a `ui-input` with `aria-hidden="true"` passes; `aria-hidden="false"` still trips): the first was red before the change ("expected errors [], got [needs-name]"). The spinner manifest has a decorative example ("beside a text that says it"), and its rule, `a11y.name` and the demo's "Saving the draft" spinner are `aria-hidden="true"` with no label.
7. **Forced colours.** There is no precedent: nothing under `kit` or `tokens` mentions `forced-colors`. The ring has `@media (forced-colors: active) { ui-spinner::before { forced-color-adjust: none } }`, which keeps the kit's colours. Pick: a first try with system colours (`Highlight`, `GrayText`) was refused by the token-block rule (a look literal) and, as two new public properties, by the reach lines (no case can set forced colours), so it was dropped. The check emulates `forcedColors: 'active'` and reads painted pixels where the engine matches the media query (it printed no `note` line, so Chromium, Firefox and WebKit all did). Red before the rule in Chromium and Firefox (the ring not painted at all) and, in WebKit, only through the corners (the fix of 1 was not yet in).
8. **Sentences** in `docs/loops/parity-rest/result.md`: the stray `FULLCHECK`, the stale sentence and six rows of section 1 named by their gap.
9. **`avoid.instead` equal to its own tag** now fails (`scripts/check.mjs`, the schema line) with a fixture row. No manifest on the tree has one.

## What I saw

Screenshots at 14 and 22px text, three sizes, rest and an eighth of a turn, light and dark (`/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/spinner-shots/`, Chromium, 6x): three round rings of a track's thickness, the accent quarter at the block start (at rest a quarter centred on the top, at an eighth rotated to start at the right), the rest in the track colour; the hole is clear and nothing is drawn in the box's corners. The hole's inner edge is slightly stepped at 14px: a hard mask stop is not anti-aliased in Chromium. Not looked at in Firefox or WebKit by eye.

## Found, not fixed

- WebKit paints past a radial mask whose last two stops sit at the same position; the unprefixed form with a final hard stop is not enough there.
- The inner edge of the ring is not anti-aliased (hard stop); a soft edge needs a length.
- **Hidden spinners keep running.** A spinner under `visibility: hidden` or off screen still has a running animation (`getAnimations()` says `running`); no observer was built. The cost was not measured: unknown (a `transform` animation can run on the compositor, which I did not check).
- Under forced colours the ring uses the kit's own colours, not system colours; whether the arc and track stay apart there is not measured.

## Not done

- `docs/STATE.md`, `docs/decisions.md` and the register (the orchestrator's).
- The `avoid` holes' second half (a sentence copied from another pair).
