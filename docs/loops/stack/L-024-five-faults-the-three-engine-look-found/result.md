# L-024: result

Status: record.

Five faults from the three-engine look of 2026-11-24, each reproduced first in the engines named (Playwright, a server of this layer's own on port 18924). Four are fixed at the cause, each with a line that failed first; one is WebKit's own behaviour and is left.

## 1. `ui-date-picker`: a ring on the box while focus is in the calendar (Firefox)

- **Reproduced.** Focus the text, press Down: focus on a day of the calendar. Firefox: the box matches `:focus-within` and draws the 2px ring; Chromium and WebKit match no `:focus-within` there and draw none. Firefox also matches the native `:user-invalid` on the element. The kit styles `:state(user-invalid)`, which none of the three matched. After the fix, Firefox's box reads the same outline (none), border, box-shadow (none) and background as Chromium's and WebKit's, so that match draws nothing and is left.
- **Which is right, from the manifest.** `--date-picker-focus-ring`: "Drawn by the box while the text has focus; the text part draws none." Focus in the calendar is not the text's, so no ring on the box: Chromium and WebKit were right. The day that has focus draws its own ring.
- **Cause.** `date-picker.css` drew the ring on `ui-date-picker:focus-within`. The calendar is a child of the picker in the DOM, in the top layer, and the engines disagree on whether focus inside it counts for `:focus-within`.
- **Fix.** `ui-date-picker:has(> [data-part="text"]:focus)`, which is what the manifest says. The manifest is unchanged.
- **Proof.** `kit/test/date-picker.test.js`, "the box draws the focus ring while the text has focus, and none while focus is in the calendar, in every engine". Before the fix it failed in Firefox and passed in Chromium and WebKit. After the fix it passes in all three.

## 2. Dialog and drawer patterns: a ring after a mouse click (WebKit). Left: WebKit's own behaviour

- **Reproduced.** Click "Delete the file" or "Filters" on the demo. Focus goes to the first control in the dialog ("Cancel", "Passed"). WebKit matches `:focus-visible` there and draws the kit's ring; Chromium and Firefox do not.
- **Cause.** The kit's rule is `:focus-visible` (`button.css`, the toggle's), not `:focus` or `:state(active)`. `openDialog` only calls `showModal()`, and the browser moves the focus.
- **The control.** A plain `<dialog>` holding a native `<button>`, opened by `showModal()` from a native button's click. WebKit matches `:focus-visible` on that native button and draws its own `auto` ring; Chromium and Firefox do not. So the ring comes from WebKit's `:focus-visible` heuristic for focus that `showModal()` moves after a click. The kit should not fight it: hiding the ring in WebKit alone would also hide it from a keyboard user there.
- **Not changed.** No test was added, since nothing was changed. The probe is `p2.mjs` in the session's scratchpad.

## 3. The site: the browser's own ring on the focused h1

- **Reproduced.** `site.js` focuses the page's `h1` (`tabindex="-1"`) after a navigation. The old rule, `:focus:not(:focus-visible) { outline: none }`, left any `:focus-visible` match to the browser's default ring:
  - Chromium after Enter on a tab: `auto 1px`.
  - WebKit after a click and after Enter: `auto 3px`.
  - Firefox after neither: none.
- **Pick: no ring**, in every engine and after a click or a key. The heading is a place for a screen reader to start, not a control. In the kit, the other target focused by script with `tabindex="-1"` is the carousel's slides part, and it is `outline: none` in every state (`carousel.css`). The kit draws its focus-ring token only on tab stops (the tab panel, the grid's cells, controls). The rule is now `main#page h1[tabindex="-1"]:focus { outline: none; }` in `site/site.css`.
- **Proof.** A new `scripts/site-check.mjs` wiring line, "after a navigation by a click or by Enter the page's h1 has focus and draws no focus ring". It navigates by a click and by Enter on two tabs each. Before the fix it failed in Chromium and WebKit and passed in Firefox. After the fix it passes in all three.

## 4. The demo: the Structures grid's links had the browser's link colour

- **Cause: the demo's selector scope, not the grid components.** The demo's only link rule was `.builds a, #hc-ada`, so it reached "Recent builds" and the hover card's link and nothing else. The grid's links in `#structures` fell to the UA's colour: `rgb(0, 0, 238)` in light, and `rgb(158, 158, 255)` or `rgb(0, 202, 219)` in dark.
- **Fix.** `main > section a[href]` in `demo/index.html`. The header's links are excluded: they are `block-nav-menu`'s and read ink by its own property.
- **Proof.** The demo's colour-scheme line in `scripts/check.mjs` now also reads each link against accent 11 of the source file (sky 11 in light, blue 11 in dark) in all four scheme rows.
  - The red run read `main a[href]` and failed in all three engines on "main", "loop/grid" and "loop/tree" with the UA's colours.
  - It also failed on the header's nav links, which read ink by `block-nav-menu`'s own property. Those are not a fault, so the rule and the line were narrowed afterwards to `main > section a[href]`.
  - After the fix the narrowed line passes in all three engines.

## 5. The demo: the command palette's trigger spans its section

- **Cause.** `block-command` is `display: contents`, so its trigger `ui-button` is a flex item of `main > section`'s column, which stretches it: 840px at 1280.
- **Fix.** `#command > block-command > [data-part="trigger"] { align-self: flex-start; }` in `demo/index.html`. This is the block's listed part, and no length is involved.
- **Proof.** A new demo line in `scripts/check.mjs`: "the demo's command palette trigger is as wide as its content". It compares the trigger's width with its width at `max-content`, within 0.5px. Before the fix it failed in all three engines (840 against 114.86). After the fix it passes.

## Recorded, not fixed

On the demo, a line that holds inline `code` is a few px taller in Firefox and WebKit than in Chromium. This was reported by the look and not measured again here.

## Picks (not confirmed by the user)

- The date picker's ring follows the text's `:focus`, by the manifest's sentence.
- No ring at all on the site's focused h1, in every engine, also from the keyboard.
- The demo's link rule covers every link in its sections; the nav menu keeps its own.
- WebKit's ring after a click into a dialog is left as the browser's.
- The demo's link rule is unlayered. A kit pattern with links placed in a section later (a breadcrumb, say) would take accent 11 and weight 500 from it, and the new check line would require accent 11 there too. Today only the builds' links, `#hc-ada` and the grid's links match.

## Screenshots

Taken in Chromium, Firefox and WebKit at 1280px into the session scratchpad's `L-024/` folder, which a reboot clears (Q20), and read:

Of the 18, 14 were read:

- The date picker open, in all three engines: no ring on the box, the day ringed.
- The site h1 after Enter (all three) and after a click (Chromium and WebKit): no ring.
- The Structures links: light in Chromium and WebKit, dark in Firefox. Each shows the accent colour, underlined.
- The command trigger, in all three: as wide as its label.

Not opened: Firefox's h1 after a click, Chromium's and WebKit's dark links, and Firefox's light links. Some shots followed the machine's dark preference.

## Not verified

- Screen readers. The h1 still takes focus; its announcement was not listened to.
- Real Safari: WebKit here is Playwright's.
- Whether Firefox's `:focus-within` match into a top-layer descendant is a bug of one engine or the others'. No spec reading was done.

## Check

The commands, in order, after the last source edit:

1. `npm run build`: exit 0.
2. `node scripts/check.mjs --static`: exit 0, "all checks passed".
3. `npm run check`, through the machine's gate lock: exit 0, "all checks passed".

| | Passes | FAIL | skip |
|---|---|---|---|
| Static | 398 | 0 | 0 |
| Full: chromium | 2099 | | |
| Full: firefox | 2098 | | |
| Full: webkit | 2098 | | |
| Full: total | 6694 | 0 | 0 |

Both runs print two `stale` lines: the site (publish `7b185e7183c3cf5b`) and the demo (publish `f159eda4ccb440d5`).
