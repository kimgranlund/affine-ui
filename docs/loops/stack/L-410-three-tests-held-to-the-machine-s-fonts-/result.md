# L-410: three tests held to the machine's fonts

Status: done (2026-12-14, cloud session, Linux, three engines).

The full check in this cloud VM ran 11,196 passes and 18 FAIL, six lines in each engine; `--only popover,block-composer` on untouched main (58606c88) failed the same 18. The VM has Inter installed system-wide (`/usr/share/fonts/opentype/inter`), and the tokens name `"Inter"` first in `--type-font-body`, so the kit renders in Inter here, where macOS and the L-397 Docker image fall back; DejaVu Sans is its fallback when Inter is hidden (a fontconfig that rejects it). Each test assumed a width the fonts decide:

- **The popover's rtl mirror.** "Anyone with the link can view." is about 1px wider under rtl in every engine and both fonts (199.2 to 200.25px in Inter): the full stop is a neutral that rtl puts in a run of its own, which loses the kerning before it. In Inter the popover's content sits just under a 30px step, so rtl took one more step (270 against 240). The fixture's text now ends in a letter (equal widths, measured in three engines, both fonts). The kit is right to size to its content; no kit change.
- **The reach line for `--popover-step`.** Its sentinel was 3px, which divides the 30px default, so content just under 240 rounded to 240 under both. 7px failed the same way (210 is a multiple of both); `-step` properties now take 13px.
- **The composer's label tests.** "whole at first" started at a fixed 36em, and "then wide" at the width measured for a shorter label; both now start at `wideEm`, which takes the markup it measures. `dropPoint` halved seven times whatever its range, leaving more than the eighth of a text size the bisection below it searches; it now halves to a sixteenth.

Proof: `--only popover,block-composer` exits 0 with Inter and with Inter hidden (DejaVu), three engines; each line was red before in this VM. Learned: a test that reads a width the text decides holds on one machine's fonts only; measure it on the page (as `wideEm` does) or pick text and sentinels away from a step.
