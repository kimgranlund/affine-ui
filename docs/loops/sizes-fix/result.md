# sizes-fix: the result

Status: record. 0.32.0. The lane's own result; the run's log is `log.md`.

1. **Radio size by property.** `ui-radio` has a `sized` state (a size attribute, or any write to the `size` property, lg too); `radio.css` keys the group's rule on `:not(:state(sized))` where it keyed on `:not([size])`. Removing the attribute returns the radio to its group. Test in `radio-group.test.js`, red with the old selector in three engines.
2. **Jig glyphs** in `kit/blocks/jig/jig.js`: the twelve are Phosphor bold from `@phosphor-icons/core` 2.1.1 (`download-simple`, `magnifying-glass`, `sidebar-simple`, `x` and eight same-named).
3. **`PHOSPHOR` is now the default source as a function** (name to its `-bold.svg` URL), so `setIconSource(PHOSPHOR)` restores it; the manifest says so. Test asks for the URL; red when it is the folder string.
4. **Input and an md switch:** `ui-switch[size="md"]` gets half `--input-switch-margin` (sm: (F − 8)/2, md: (F − 8)/4, since the sm and md tracks are F and 1.5F − 4); no new property, because a case with an md switch in an input is refused by the validator and a property needs a case to pass reach. Even to the top, bottom and end at 10, 14 and 22; tested, red without the rule.
5. **Slider test** now asserts the row is H (30 at 14px) at every size; red with the sm row at 5px.
6. Sentences corrected: checkbox `--checkbox-md-mark-size`, radio `--radio-md-min-height`, `--range-thumb-md`, slider.js header, the checkbox test comment, the input's `children`; `mark-sizes/result.md` brought in line.

Found: a radio's size by property needs its own accessor (`get`/`set size`) because a write of the default value is otherwise a no-op in `_write`.
Checked: build, static, and `--only radio,radio-group,checkbox,switch,slider,input,icon,block-jig,pages` exit 0 (617 pass lines, 118 per engine); not the full check.
