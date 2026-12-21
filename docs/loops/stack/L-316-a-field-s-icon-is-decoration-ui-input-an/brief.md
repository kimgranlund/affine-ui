# L-316: a field's icon is decoration

Asked: "do we have a system for ui-field where icons are used instead of field labels? check with nowind-main what they have done", then "Yes, queue it" and "build L-316" (2026-12-10).
Scope: `kit/components/input/`, `kit/components/field/`, `kit/components/number/`, `kit/components/combobox/`, `kit/components/date-picker/`, `kit/components/icon/`, `kit/test/input.test.js`, `kit/test/field.test.js`.

## What exists
`ui-field layout="hidden"` clips the label but keeps it, so it still names the control (`field.manifest.ts` ~15, ~25, ~60, ~75). A leading `ui-icon` inside `ui-input` is a square end cell inside the border (`input.manifest.ts` ~39, ~54). The validator's `field-needs-label` refuses a field with a control and no label. `ui-icon` already marks its own glyph `aria-hidden` (`icon.js` ~88). What a leading icon is to assistive tech is said nowhere, and no example shows the pair.

Nowind, for comparison (its session's answer): the icon is always `aria-hidden` decoration, a visible or `aria-label` name is required, and a lint proves a placeholder never names a field.

## Do
1. **Read first:** what `ui-icon` exposes to the accessibility tree today, the host and its glyph, with no `label` and with one (`icon.js`, `icon.manifest.ts`). Then, in every text control that accepts a leading icon (input, number, combo box, date picker; check which do), make sure a leading or trailing affix icon that the page has not named is hidden from the accessibility tree. An icon the page names (an `aria-label` or the icon's own label prop, if it has one) stays exposed. Do it where it belongs: in `ui-icon` if it already decides by its own label, else in the controls. Say which in `result.md`. Do not override a page's own `aria-hidden`.
2. **Manifests:** in `field.manifest.ts` (the hidden layout) and `input.manifest.ts` (the icon part), say: the label names the control, and a leading icon only shows what goes in, hidden from assistive tech. The other controls' icon parts say the same where they take an icon. Plain sentences, no new props.
3. **Example:** `field.manifest.ts` gains `<ui-field label="Work email" layout="hidden"><ui-input name="email" type="email" placeholder="Work email"><ui-icon name="envelope-simple"></ui-icon></ui-input></ui-field>`, titled so a model learns the pattern. The examples are validated and mounted by `check` in three engines. If the site's icon registry lacks `envelope-simple`, use an icon the site registers, or say what fails.
4. **Tests:** for input and field, the leading icon is out of the accessibility tree (by the conformance harness's reading, or by `aria-hidden` on the host). The control's name is the label's text, not the icon's. A named icon stays exposed. Each is red when the hiding is removed, in three engines.
5. If a validator rule is worth adding (an icon-only field with no label), say so in `result.md`. `field-needs-label` already refuses that case, so likely none is needed.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-316` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Scratch scripts: `l316-*`, every `cd` ending `|| exit 1`. Kill only your own processes, by PID.
- Test: `node scripts/stack.mjs test L-316 --only input,field,number,combobox,date-picker,icon,pages`. Write `result.md` here: what was exposed before and after, each mutation and its red line per engine, what did not run.
