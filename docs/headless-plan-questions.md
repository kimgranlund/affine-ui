# Headless restructure: the planner's questions

Loop `loop/headless-kit`, plan 1 of 2, 2026-11-22. The planner returned 15 questions and 21 steps; no step is built. Each question has the planner's options and a recommendation. **The recommendations are the orchestrator's, not decisions.** This file is deleted when the loop finishes.

**Answered by the user on 2026-11-22, in a question dialog:** every bold option below is accepted, with one change: **Q5 is (C), named colours** (`black`, `white`, `gray`), not system colours. Q3a (16) and Q6a (`--<id>-<what>`) were asked directly and chosen as recommended.

**Changed by the user on 2026-11-22, after the review of S9:** Q11 stays (B), except that `--font-mono` is declared only in `fonts.css`, not in the token files, so a page that set its own `--font-mono` keeps it. `--font-display` stays a constant.

**Answered by the user on 2026-11-22, relayed from the session "Roadmap open questions":** S9, at the two-review cap: "Fix it, no review". `ui-field`'s `--field-label-width`: "New property instead", a declared property with the 4H default, and no exception in the check.

## Scope of two things already decided

**Q1. Is `await el.settled` built in this goal?** Recommended: **in, as the last step, and only naming today's moment.**
In costs one getter in `kit/core/element.js`, notes rewritten in six manifests (select, input, number, textarea, field, icon) and about 10 tests; the risk is that it lands on `ui-select`. Out loses nothing in this goal: the blocks goal would build it first.
If in:
- a. Where: **(i) a getter on `UIElement`**, so every component and a page's own elements have it · (ii) only on components with deferred work.
- b. Resolves to: **(i) `undefined`** · (ii) the element.
- c. Identity: (i) a new promise per read · **(ii) one promise per pending period**.
- d. Nothing pending: **(i) resolves after the next effect flush** (today's `settled()` in signals) · (ii) already resolved.
- e. Waits for: the effect flush always. **Also the select's observer delivery and end of parsing, and the text controls' label observer. Not the field's wait for an undefined control (it can be forever), not the icon's fetch (network).**
- f. Disconnected element: **(i) resolves at once** · (ii) when connected again.
- g. The select's known gaps: **(i) `settled` only names the moment, every gap stays** · (ii) also fix the in-document timing gaps · (iii) and the detached ones. (ii) and (iii) change behaviour.
- h. Tests: **(i) only new tests await it** · (ii) replace all 195 `soon()` uses.

**Q2. Is the dependency check built in this goal?** Recommended: **in.** About 30 lines in `scripts/check.mjs` and one static line; it catches little today (only core and components exist). Sub-question: **`demo/` and `jig/` count as pages, above shells, and may import anything** · or they are outside the layers.

## Lengths

**Q3. The `em` fallbacks.** A fallback is `k·F`; it equals its token at one font size only.
- a. Reference F: (i) 14, the system default: control height `30/14 em`, almost no ratio terminates · **(ii) 16, the browser's root size: control height `2.375em`, every ratio is k/16 and terminates; a page with no tokens at its default size is exactly the system at F = 16.** Your example `2.15em` is close to 30/14 = 2.1428…, so you may have meant 14.

  | token | line | at 14 | at 16 |
  |---|---|---|---|
  | `--control-height` | 4F − 26 | 30 = 30/14 em | 38 = 2.375em |
  | `--slot` | 2F − 8 | 20 = 20/14 em | 24 = 1.5em |
  | `--margin` | F − 9 | 5 = 5/14 em | 7 = 0.4375em |
  | `--inset` | F − 10 | 4 = 4/14 em | 6 = 0.375em |
  | `--control-radius` | F − 6 | 8 = 8/14 em | 10 = 0.625em |

- b. A ratio that does not terminate: **(i) `calc(30em / 14)`, exact** · (ii) digits, which is rounding.
- c. Elements with their own font size (`ui-button[size=sm]`, a field's label and help, group and card headings, the number's unit, mono textarea), where `em` is not the scope's F: **(i) write the fallback over the element's own size, as an exact `calc`** · (ii) a second registered `<length>` property set to `1em` at the component root.
- d. `--border` (1px): **keep `1px`**. `--nested-radius` (flat 3px): **`0.1875em` at 16** (it then scales; 3px as a literal fails the check).
- e. Tier tokens (`--surface-padding`, `--section-gap`, `--dialog-padding`, `--page-margin`) fall back at tier 1 only: **accept**.
- f. Rewording: "No length literals in a component, except a token's fallback in `em`, equal to the token at the reference F"; "Do not round" adds "a fallback is an exact ratio"; `check` gains an `em` rule: **accept**.

## Motion, colour, naming, manifests

**Q4. Motion.** The only literals today: `0.12s` twice in `switch.css` with no easing (so `ease`), and its reduced-motion rule. (`TYPEAHEAD = 500` ms in `select.js` is a key timeout and stays.)
- a. Names: **`--motion-duration: 0.12s`, `--motion-easing: ease`** · another pair.
- b. Reduced motion: **(i) stays in `switch.css`, so it works without tokens** · (ii) moves to the token file.
- c. `tokens/manifest.ts` lets a constant be "a time or an easing"; the jig leaves motion out as it does colour: **accept**.

**Q5. Colour fallbacks** for the 11 `--color-*` tokens and the focus ring.
- (A) the light-theme hex: looks like today, ignores dark mode, each value in two places.
- **(B) system colours (`Canvas`, `CanvasText`, `Field`, `GrayText`, `AccentColor`, …): follow the scheme and forced colours; "bad" needs one named literal; `AccentColor` support at the engine floor is to be looked up, `Highlight` if it is missing.**
- (C) named colours as in your example (`black`): light only.
- (D) `currentColor` and `transparent`: states lose their distinction.

**Q6. Naming and define files.**
- a. Prefix. `--<id>-` as in your example collides with tokens that stay (`--switch-width`, `--switch-thumb`, `--icon-sm/md/lg`, `--field-gap`): `--switch-width: var(--switch-width, …)` is a cycle. (i) `--ui-<id>-<what>` everywhere, no collision · **(ii) `--<id>-<what>` as in your example, and the few colliding properties get a different name in their component (the tokens keep theirs).**
- b. How many: **(i) one per CSS role on the root and each part (bg, fg, border, height, radius, padding, gap, font size), 5 to 12 a component** · (ii) one per token read · (iii) only colours and the root box. Properties a script sets (`--pn`, `--popup-*`, `--rows`) stay private: **accept**.
- c. Define file name: `<id>/define.js` · `<id>/ui-<id>.js` · **`<id>/<id>.define.js`** (beside `<id>.manifest.ts`).
- d. **(i) A define file registers only its own tag; a page imports both `ui-select` and `ui-option`** · (ii) option's and radio's define files also import select's and radio-group's, as importing does today.

**Q7. Manifest fields.**
- a. Own properties: **(i) a `properties: { name, default, note? }[]` field that `check` compares with the stylesheet** · (ii) no field, notes only.
- b. Motion tokens a component reads: **(i) in the existing `tokens` field** · (ii) a new `motion` field.

## Files and delivery

**Q8.** a. `reset.css` holds: **(i) only today's page-base rules (`:root` font, background, colour; `body` line height), with fallbacks, so nothing looks different** · (ii) plus a conventional reset, which changes the demo and jig. b. **At `tokens/reset.css`, a plain file, not a group.** c. `tokens/tokens.css`: (i) kept as one generated link · **(ii) dropped.**

**Q9. Component CSS once `kit/kit.css` is gone:** **(A) the page links each component's file, its base first; `check` verifies the test page and demo do** · (B) each file `@import`s its base, which applies shared files several times.

**Q10.** a. The jig: **(i) a jig-owned `jig/kit.js` importing the 15 define files it uses, bundled in memory by the build; nothing kit-level committed** · (ii) the entry generated from the tags in `jig.src.html` · (iii) the jig becomes a module script. b. The published demo: **(i) a built, committed single file `demo/dist/demo.html` with an "is current" line** · (ii) no build, by hand · (iii) a script, nothing committed. c. `kit/test/parse.html` needs the kit defined before parsing: **(i) a test-only bundle built in memory and served by `scripts/serve.mjs`** · (ii) a committed generated test file · (iii) `document.write` into a frame, which changes what the test means.

**Q11. `fonts.css`:** (A) the file only: one Google Fonts import, weights 400, 500, 600 · **(B) plus `--font-display` and `--font-mono` constants, used by the display and heading roles, kickers and the two mono controls; the faces show only on a page that loads `fonts.css`** · (C) defer. Does the demo load it? **No** (if yes, `check` must answer Google's hosts itself). Note: `--font-body` already starts with "Inter", so any page loading `fonts.css` changes its body face.

**Q12.** a. `kit/core/index.js` is a barrel too: **(i) it goes; the package's `"."` export becomes `"./core/*"`** · (ii) it stays as core's one entry. b. Shared code in `kit/components/` (`shared.js`, `toggle/`, `text/`, `icon/marks.js`): **(i) stays** · (ii) moves to `kit/core/` now.

**Q13. "Async is the standard", apart from `settled`:** **(A) no code change; one line in `kit/CLAUDE.md`: new deferred work is a promise that is awaited** · (B) also rewrite `icon.js`'s load as an async function.

**Q14.** Version: **0.28.0** · 1.0.0. Record: one D23 · **D23 for the headless kit and D24 for the fonts CDN**.

**Q15. Files outside the kit.** `.claude/agents/planner.md` and `.claude/skills/build-loop/SKILL.md` name paths that will be deleted, and `check` fails on a named path that does not exist: **the builder edits those lines in the step that removes the file.** `.claude/settings.json` denies edits to `kit/dist/**` and `tokens/tokens.css`; nothing fails if it waits: **left for you after the merge; the loop does not edit permission settings.**

## The steps, once answered

1. Split each class from its define file (S1), move tests and demo off the barrel (S2), give the jig and `parse.html` their own kit (S4, S5), then delete the barrels and the bundle (S6).
2. Split token files beside `tokens.css` (S3), the motion group (S7), `reset.css` and each file loading alone (S8), `fonts.css` (S9); pages link per-component and per-group CSS, `kit/kit.css` and `tokens/tokens.css` go (S10, S11).
3. A check for component properties (S12), the 18 components in four parallel groups (S13 to S16), then the check stops allowing a component without them (S17).
4. Async line (S18), `settled` (S19, if in), the dependency check (S20, if in), version and decision record (S21).
