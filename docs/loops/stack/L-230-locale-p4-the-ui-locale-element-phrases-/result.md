# L-230 result

Status: record.

Built P4 of `docs/loops/locale/plan.md`: `<ui-locale>`, phrases only (D127, D130).

## Built
- `kit/components/locale/`: class, define file, `display: contents` stylesheet with no token block, manifest (kind page, experimental, provides and consumes `LocaleContext`, one example, one example of nesting, two rules, two counter-examples). Registered after the a2ui section; its stylesheet linked in `kit/test/index.html` and the demo; its define import added to `demo/demo.js` (outside the brief's list, needed for the demo's define line).
- The element reads its first direct `script[data-part="phrases"]` of type `application/json`, provides it through `provideLocale` over any locale above, and follows edits, a late arrival and a removal by a MutationObserver (so `settled` covers it). A part that does not parse or has the wrong shape provides nothing.
- `scripts/validate.mjs`: rules `locale-phrases-json` and `locale-not-between` (a ui-locale directly in a kit element that is not layout-only, holding an element other than the script).
- `kit/test/locale.test.js` (in `suite.js`): geometry at 10, 14 and 22px, French names, nesting, edit/late/removed table, bad tables, plural from markup, reconnect. Green in Chromium, Firefox and WebKit through a scratch runner; red under two mutations (no observer, no provider) in all three.
- Demo: a Locale section and a "Locale" card in Recent builds; the oldest (Upload) card removed.

## Picks, not confirmed
- The part is found by `data-part="phrases"` alone; a script without it is ignored.
- Counter-example for `locale-not-between` uses a radio group (the plan's select needs its list part, so the fix was itself invalid).
- Rule fires for any non-layout-only kit parent; it ignores a ui-locale holding only the script.
- The manifest example puts `lang` on a wrapper, not on the `ui-locale`.

## Left, and found
- Not built: the plan's advice rule (a key no manifest lists, a placeholder with no param).
- Blocked on files outside the scope (the layer is red until they change): `scripts/check.mjs` `NOT_EXPRESSIBLE` (line ~2378) needs `locale-phrases-json` and `locale-not-between`; `scripts/lib.mjs` ~1055 refuses any page template holding `</script` ("a page holds </script and cannot be inlined"), which the component's sheet and live specimen now do. Until then `npm run build` fails and the check's browser part does not run.
- No preupgrade list entry was needed.
