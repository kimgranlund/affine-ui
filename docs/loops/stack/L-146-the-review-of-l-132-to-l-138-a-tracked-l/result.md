# L-146 result

Status: record.

Fix: `button.css` sets `text-indent: 0` on a defined md and sm button that holds one icon alone (`:state(icon-start):state(icon-end):has(> ui-icon:only-of-type)`), so a tracking no longer widens it or moves the glyph. Not changed: the pre-upgrade stand-in (`:not(:defined)`), where `:only-child` cannot tell an icon alone from an icon beside text; a change there moved the listed "tracked label and an icon" case.
Tests (`kit/test/button-theme-inputs.test.js`): icon-only md and sm under a tracking equal the untracked square, glyph centred; Editorial's built file gives capitals, 0.12em and an empty end of H - B. Red without the fix in three engines (both rows), green with it: 616 passes.
Notes: manifest end notes name the shares; editorial reason reworded; `docs/model.md` end shares and label inputs; `kit/CLAUDE.md` one line added, one merged to hold 60.
