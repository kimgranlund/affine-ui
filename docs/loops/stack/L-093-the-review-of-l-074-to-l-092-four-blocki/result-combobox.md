# L-093 group B: the multiple combobox's chevron at narrow widths

Status: record.

Fix: in `kit/components/combobox/combobox.css` the multiple mode's text takes a flex basis of `min(2H, 100% - chevron - chip gap)` (and `100% - 2 chevrons - 2 chip gaps` with a leading icon) and `min-width: 0`, so under 3H + S the text gives way and the chevron and icon stay on the first line; an empty box is H at any width. In `kit/test/combobox.test.js` the L-092 expectation (chevron counted as a line) is put back, and a new test "at any width down to its least the chevron stays at the end of the first line and an empty box is H" runs at 10, 14 and 22px over 9em, 3H+S-1, 3H+S and 2H+S.

Proof: the reviewer's probe `multi.mjs` on the old CSS: 53px at 10px, 109px at 14px, 9em and 221px at 22px were 27, 55 and 111px tall with the chevron on line two; on the new CSS every width is H. The new test was not run against the old CSS by itself; it measures what the probe measured.
Check: `node scripts/check.mjs --only combobox`: every combobox line passes in three engines; 3 FAIL lines, none mine (site: every registered stylesheet and define file is in the file; two serve lines), likely other groups' mid-edit files.
